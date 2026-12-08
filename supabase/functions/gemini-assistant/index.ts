import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite'
const MAX_BODY_BYTES = 65_536
const MAX_PROMPT_LENGTH = 2_000
const GEMINI_TIMEOUT_MS = 25_000
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_REQUESTS = 20

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
]

const rateWindowMap = new Map<string, number[]>()

type ActionType = 'chat' | 'classify_complaint' | 'admin_insights'
type ContextScope = 'general' | 'academics' | 'complaints' | 'campus_navigation'
type Severity = 'Critical' | 'High' | 'Medium' | 'Low'
type Urgency = 'Immediate' | '24 Hours' | '72 Hours' | 'Routine'
type ComplaintCategory =
  | 'infrastructure'
  | 'hostel'
  | 'academics'
  | 'it_network'
  | 'safety'
  | 'other'

interface EdgeRequestBody {
  action?: ActionType
  prompt?: string
  contextScope?: ContextScope
  complaintId?: string
}

function getAllowedOrigins(): string[] {
  const raw = Deno.env.get('ALLOWED_ORIGINS')
  if (!raw || !raw.trim()) return DEFAULT_ALLOWED_ORIGINS
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function buildCorsHeaders(req: Request): { headers: Record<string, string>; originAllowed: boolean } {
  const origin = req.headers.get('Origin')
  const allowed = getAllowedOrigins()

  if (!origin) {
    return {
      originAllowed: true,
      headers: {
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
      },
    }
  }

  const isAllowed = allowed.includes(origin)
  return {
    originAllowed: isAllowed,
    headers: {
      ...(isAllowed ? { 'Access-Control-Allow-Origin': origin } : {}),
      Vary: 'Origin',
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    },
  }
}

function jsonResponse(
  body: unknown,
  status: number,
  corsHeaders: Record<string, string>,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      ...extraHeaders,
      'Content-Type': 'application/json',
    },
  })
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return ''
  let cleaned = ''
  for (let i = 0; i < raw.length && cleaned.length < maxLen; i += 1) {
    const code = raw.charCodeAt(i)
    const isUnsafeControl = (code < 32 && code !== 9 && code !== 10) || code === 127
    cleaned += isUnsafeControl ? ' ' : raw[i]
  }
  return cleaned.trim()
}

function checkRateLimit(userId: string): boolean {
  const now = Date.now()
  const history = rateWindowMap.get(userId) ?? []
  const recent = history.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS)
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateWindowMap.set(userId, recent)
    return false
  }
  recent.push(now)
  rateWindowMap.set(userId, recent)
  return true
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3),
  )
}

function computeCandidateOverlap(
  target: { title: string; description: string; category: string; location_label: string | null },
  candidate: { title: string; description: string; category: string; location_label: string | null },
): number {
  let score = 0
  if (target.category === candidate.category) score += 0.3
  const locA = (target.location_label ?? '').trim().toLowerCase()
  const locB = (candidate.location_label ?? '').trim().toLowerCase()
  if (locA && locB && (locA === locB || locA.includes(locB) || locB.includes(locA))) {
    score += 0.35
  }
  const tokensA = tokenize(`${target.title} ${target.description}`)
  const tokensB = tokenize(`${candidate.title} ${candidate.description}`)
  if (tokensA.size > 0 && tokensB.size > 0) {
    let intersection = 0
    for (const t of tokensA) {
      if (tokensB.has(t)) intersection += 1
    }
    const union = tokensA.size + tokensB.size - intersection
    if (union > 0) {
      score += 0.35 * (intersection / union)
    }
  }
  return Math.round(score * 100) / 100
}

function sanitizeSecret(raw: string | undefined): string {
  if (!raw) return ''
  const trimmed = raw.trim()
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim()
  }
  return trimmed
}

function redactSecrets(text: string): string {
  return text.replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED_KEY]')
}

function stripMarkdownJsonFences(raw: string): string {
  const trimmed = raw.trim()
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  return fenced ? fenced[1].trim() : trimmed
}

async function callGemini(
  apiKey: string,
  model: string,
  params: {
    systemInstruction: string
    userPrompt: string
    jsonMode?: boolean
    temperature?: number
    maxOutputTokens?: number
  },
): Promise<string> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: params.systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: params.userPrompt }],
            },
          ],
          generationConfig: {
            temperature: params.temperature ?? 0.3,
            maxOutputTokens: params.maxOutputTokens ?? 1500,
            ...(params.jsonMode ? { responseMimeType: 'application/json' } : {}),
          },
        }),
      },
    )
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      console.error('[gemini-assistant] Gemini API request timed out', {
        model,
        timeoutMs: GEMINI_TIMEOUT_MS,
      })
      throw new Error('TIMEOUT_ERROR: Gemini API request timed out.')
    }
    const msg = redactSecrets(err instanceof Error ? err.message : String(err))
    console.error('[gemini-assistant] Network error calling Gemini API', { model, message: msg })
    throw new Error(`UPSTREAM_ERROR: Network failure reaching Gemini API (${msg}).`)
  } finally {
    clearTimeout(timeoutId)
  }

  if (!response.ok) {
    const rawErrBody = await response.text().catch(() => '')
    let apiStatus = ''
    let apiMessage = ''
    try {
      const parsedErr = JSON.parse(rawErrBody) as {
        error?: { code?: number; message?: string; status?: string }
      }
      apiStatus = parsedErr.error?.status ?? ''
      apiMessage = parsedErr.error?.message ?? ''
    } catch {
      apiMessage = rawErrBody.slice(0, 300)
    }
    const safeMsg = redactSecrets(apiMessage || apiStatus || `HTTP ${response.status}`)
    console.error('[gemini-assistant] Gemini API non-OK response', {
      model,
      httpStatus: response.status,
      apiStatus,
      message: safeMsg,
    })

    if (response.status === 429) {
      throw new Error(`RATE_LIMITED: ${safeMsg}`)
    }
    if (
      (response.status === 400 || response.status === 401 || response.status === 403) &&
      (apiStatus === 'API_KEY_INVALID' || safeMsg.toLowerCase().includes('api key'))
    ) {
      throw new Error(`API_KEY_ERROR: ${safeMsg}`)
    }
    if (response.status === 404) {
      throw new Error(`MODEL_NOT_FOUND: ${safeMsg}`)
    }
    throw new Error(`UPSTREAM_ERROR: Gemini API HTTP ${response.status} (${safeMsg}).`)
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> }
      finishReason?: string
    }>
    promptFeedback?: { blockReason?: string }
  }

  const candidate = payload.candidates?.[0]
  const text = candidate?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim()

  if (!text) {
    console.error('[gemini-assistant] Gemini returned empty candidate content', {
      model,
      finishReason: candidate?.finishReason ?? null,
      blockReason: payload.promptFeedback?.blockReason ?? null,
    })
    throw new Error(
      `EMPTY_RESPONSE: Gemini returned empty content (finishReason=${candidate?.finishReason ?? 'unknown'}).`,
    )
  }
  return text
}

const VALID_SEVERITIES = new Set<Severity>(['Critical', 'High', 'Medium', 'Low'])
const VALID_URGENCIES = new Set<Urgency>(['Immediate', '24 Hours', '72 Hours', 'Routine'])
const VALID_CATEGORIES = new Set<ComplaintCategory>([
  'infrastructure',
  'hostel',
  'academics',
  'it_network',
  'safety',
  'other',
])

Deno.serve(async (req: Request) => {
  const { headers: corsHeaders, originAllowed } = buildCorsHeaders(req)

  if (req.method === 'OPTIONS') {
    if (!originAllowed) {
      return jsonResponse({ error: 'Origin not allowed' }, 403, corsHeaders)
    }
    return new Response('ok', { headers: corsHeaders })
  }

  if (!originAllowed) {
    return jsonResponse({ error: 'Origin not allowed' }, 403, corsHeaders)
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders)
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const geminiApiKey = sanitizeSecret(Deno.env.get('GEMINI_API_KEY'))
    const geminiModel = sanitizeSecret(Deno.env.get('GEMINI_MODEL')) || DEFAULT_GEMINI_MODEL

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('[gemini-assistant] Missing SUPABASE_URL or SUPABASE_ANON_KEY in Deno.env')
      return jsonResponse({ error: 'Supabase environment configuration incomplete.' }, 500, corsHeaders)
    }
    if (!geminiApiKey) {
      console.error('[gemini-assistant] GEMINI_API_KEY secret missing or empty in Deno.env')
      return jsonResponse(
        {
          error:
            'GEMINI_API_KEY secret is not configured on this Edge Function. Set it with `supabase secrets set GEMINI_API_KEY=...`.',
        },
        503,
        corsHeaders,
      )
    }

    const authHeader = req.headers.get('Authorization')
    const jwt = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
    if (!jwt) {
      return jsonResponse({ error: 'Authentication required' }, 401, corsHeaders)
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
    })

    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser(jwt)

    if (authError || !user) {
      console.warn('[gemini-assistant] Auth validation failed', {
        message: authError?.message ?? 'No user returned',
      })
      return jsonResponse({ error: 'Invalid or expired session' }, 401, corsHeaders)
    }

    if (!checkRateLimit(user.id)) {
      return jsonResponse(
        { error: 'Rate limit exceeded. Please wait before sending more AI requests.' },
        429,
        corsHeaders,
        { 'Retry-After': '60' },
      )
    }

    const rawBody = await req.text()
    if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Request payload too large' }, 413, corsHeaders)
    }

    let body: EdgeRequestBody
    try {
      body = JSON.parse(rawBody) as EdgeRequestBody
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body' }, 400, corsHeaders)
    }

    const action: ActionType = body.action ?? 'chat'
    if (!['chat', 'classify_complaint', 'admin_insights'].includes(action)) {
      return jsonResponse({ error: 'Unsupported AI action' }, 400, corsHeaders)
    }

    // Verify caller profile & database role via RLS
    const { data: profileRow, error: profileErr } = await userClient
      .from('profiles')
      .select('id, role')
      .eq('id', user.id)
      .maybeSingle()

    if (profileErr || !profileRow) {
      return jsonResponse(
        { error: 'Caller profile record missing in public.profiles' },
        403,
        corsHeaders,
      )
    }

    const isAdmin = profileRow.role === 'admin'
    const adminClient = supabaseServiceRoleKey
      ? createClient(supabaseUrl, supabaseServiceRoleKey)
      : null

    // -------------------------------------------------------------------------
    // ACTION 1: Student Grounded AI Assistant
    // -------------------------------------------------------------------------
    if (action === 'chat') {
      const prompt = sanitizeText(body.prompt, MAX_PROMPT_LENGTH)
      if (!prompt) {
        return jsonResponse({ error: 'Prompt must be a non-empty string' }, 400, corsHeaders)
      }

      const scope: ContextScope =
        body.contextScope &&
        ['general', 'academics', 'complaints', 'campus_navigation'].includes(body.contextScope)
          ? body.contextScope
          : 'general'

      // Ground response strictly on live RLS-permitted Supabase records
      const [locRes, oppRes, compRes] = await Promise.all([
        userClient
          .from('campus_locations')
          .select('code, name, category, open_hours, accessibility_notes')
          .limit(15),
        userClient
          .from('opportunities')
          .select('title, organization, category, deadline, location')
          .eq('is_published', true)
          .order('deadline', { ascending: true })
          .limit(10),
        userClient
          .from('complaints')
          .select('title, category, status, priority, location_label, created_at')
          .eq('student_id', user.id)
          .order('created_at', { ascending: false })
          .limit(5),
      ])

      if (locRes.error) {
        console.warn('[gemini-assistant] campus_locations query failed', { message: locRes.error.message })
      }
      if (oppRes.error) {
        console.warn('[gemini-assistant] opportunities query failed', { message: oppRes.error.message })
      }
      if (compRes.error) {
        console.warn('[gemini-assistant] complaints query failed', { message: compRes.error.message })
      }

      const locations = locRes.data ?? []
      const opportunities = oppRes.data ?? []
      const userComplaints = compRes.data ?? []

      const groundedSources: string[] = []
      if (locations.length > 0) groundedSources.push(`DB:CAMPUS_LOCATIONS(${locations.length})`)
      if (opportunities.length > 0) groundedSources.push(`DB:OPPORTUNITIES(${opportunities.length})`)
      if (userComplaints.length > 0)
        groundedSources.push(`DB:USER_COMPLAINTS(${userComplaints.length})`)
      if (groundedSources.length === 0) groundedSources.push('DB:NO_PUBLISHED_RECORDS')

      const systemInstruction = [
        'You are the CAMPUSX Smart Campus Assistant.',
        'Ground your answers ONLY in the live CampusX database snapshot and documented CampusX platform workflows (/student/complaints, /student/map, /student/opportunities, /student/profile).',
        'STRICT HONESTY RULE: Never invent campus buildings, hours, events, deadlines, phone numbers, or complaint statuses.',
        'If specific campus information is absent from the database snapshot, explicitly say it is not currently published in CampusX.',
        `Active context scope: ${scope}.`,
      ].join(' ')

      const userPrompt = [
        'LIVE CAMPUSX DATABASE SNAPSHOT (JSON):',
        JSON.stringify({
          campus_locations: locations,
          published_opportunities: opportunities,
          caller_recent_complaints: userComplaints,
        }),
        '',
        `STUDENT QUESTION: ${prompt}`,
      ].join('\n')

      const reply = await callGemini(geminiApiKey, geminiModel, {
        systemInstruction,
        userPrompt,
        temperature: 0.3,
        maxOutputTokens: 1500,
      })

      return jsonResponse(
        {
          reply,
          citations: [`SCOPE:${scope.toUpperCase()}`, `MODEL:${geminiModel}`],
          groundedSources,
          model: geminiModel,
        },
        200,
        corsHeaders,
      )
    }

    // -------------------------------------------------------------------------
    // ACTION 2: AI Complaint Classification + Duplicate Detection
    // -------------------------------------------------------------------------
    if (action === 'classify_complaint') {
      const complaintId = sanitizeText(body.complaintId, 64)
      if (!complaintId) {
        return jsonResponse({ error: 'complaintId is required' }, 400, corsHeaders)
      }

      const { data: complaint, error: compError } = await userClient
        .from('complaints')
        .select('id, title, description, category, priority, status, location_label, student_id, created_at')
        .eq('id', complaintId)
        .maybeSingle()

      if (compError) {
        return jsonResponse({ error: 'Unable to load target complaint' }, 400, corsHeaders)
      }
      if (!complaint) {
        return jsonResponse({ error: 'Complaint not found or access denied' }, 404, corsHeaders)
      }
      if (complaint.student_id !== user.id && !isAdmin) {
        return jsonResponse({ error: 'Forbidden' }, 403, corsHeaders)
      }

      // Fetch recent 30-day candidate complaints without exposing student PII
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      const candidateClient = adminClient ?? userClient
      const { data: candidatesRaw } = await candidateClient
        .from('complaints')
        .select('id, title, description, category, location_label, created_at')
        .neq('id', complaint.id)
        .gte('created_at', thirtyDaysAgo)
        .order('created_at', { ascending: false })
        .limit(35)

      const rankedCandidates = (candidatesRaw ?? [])
        .map((cand) => ({
          ...cand,
          heuristicScore: computeCandidateOverlap(complaint, cand),
        }))
        .filter((cand) => cand.heuristicScore >= 0.25)
        .sort((a, b) => b.heuristicScore - a.heuristicScore)
        .slice(0, 8)

      const systemInstruction = [
        'You are the CAMPUSX AI Complaint Triage Engine.',
        'Analyze the submitted campus complaint and potential duplicate candidates.',
        'Respond strictly with valid JSON matching this schema:',
        '{',
        '  "suggestedCategory": "infrastructure" | "hostel" | "academics" | "it_network" | "safety" | "other",',
        '  "severity": "Critical" | "High" | "Medium" | "Low",',
        '  "urgency": "Immediate" | "24 Hours" | "72 Hours" | "Routine",',
        '  "recommendedDepartment": string,',
        '  "suggestedAction": string,',
        '  "rationale": string,',
        '  "duplicateMatches": [{ "complaintId": string, "similarityScore": number (0 to 1), "reason": string }]',
        '}',
        'Only include entries in duplicateMatches from the provided candidate list if they genuinely refer to the same physical issue, outage, or incident.',
      ].join('\n')

      const userPrompt = JSON.stringify({
        targetComplaint: {
          id: complaint.id,
          title: sanitizeText(complaint.title, 200),
          description: sanitizeText(complaint.description, 1500),
          studentSelectedCategory: complaint.category,
          location: sanitizeText(complaint.location_label, 150),
          createdAt: complaint.created_at,
        },
        recentCandidates: rankedCandidates.map((c) => ({
          complaintId: c.id,
          title: sanitizeText(c.title, 200),
          description: sanitizeText(c.description, 400),
          category: c.category,
          locationLabel: sanitizeText(c.location_label, 150),
          createdAt: c.created_at,
        })),
      })

      const rawJsonText = await callGemini(geminiApiKey, geminiModel, {
        systemInstruction,
        userPrompt,
        jsonMode: true,
        temperature: 0.15,
        maxOutputTokens: 1600,
      })

      let parsed: {
        suggestedCategory?: string
        severity?: string
        urgency?: string
        recommendedDepartment?: string
        suggestedAction?: string
        rationale?: string
        duplicateMatches?: Array<{
          complaintId?: string
          similarityScore?: number
          reason?: string
        }>
      }

      try {
        parsed = JSON.parse(stripMarkdownJsonFences(rawJsonText))
      } catch (parseErr) {
        console.error('[gemini-assistant] Failed to parse triage JSON', {
          error: parseErr instanceof Error ? parseErr.message : String(parseErr),
          preview: rawJsonText.slice(0, 200),
        })
        throw new Error('INVALID_AI_JSON: Gemini returned malformed triage JSON.')
      }

      const suggestedCategory: ComplaintCategory = VALID_CATEGORIES.has(
        parsed.suggestedCategory as ComplaintCategory,
      )
        ? (parsed.suggestedCategory as ComplaintCategory)
        : (complaint.category as ComplaintCategory)

      const severity: Severity = VALID_SEVERITIES.has(parsed.severity as Severity)
        ? (parsed.severity as Severity)
        : 'Medium'

      const urgency: Urgency = VALID_URGENCIES.has(parsed.urgency as Urgency)
        ? (parsed.urgency as Urgency)
        : '72 Hours'

      const recommendedDepartment =
        sanitizeText(parsed.recommendedDepartment, 120) || 'Campus Operations'
      const suggestedAction =
        sanitizeText(parsed.suggestedAction, 400) ||
        'Review complaint details and assign to the relevant department.'
      const rationale =
        sanitizeText(parsed.rationale, 400) ||
        'Classified based on submitted description, category, and location.'

      const candidateMap = new Map(rankedCandidates.map((c) => [c.id, c]))
      const potentialDuplicates = (parsed.duplicateMatches ?? [])
        .map((match) => {
          const cand = match.complaintId ? candidateMap.get(match.complaintId) : undefined
          if (!cand) return null
          const rawScore = Number(match.similarityScore ?? cand.heuristicScore)
          const clampedScore = Math.max(0, Math.min(1, Number.isFinite(rawScore) ? rawScore : 0.5))
          if (clampedScore < 0.45) return null
          return {
            complaintId: cand.id,
            title: cand.title,
            category: cand.category,
            locationLabel: cand.location_label ?? undefined,
            similarityScore: Math.round(clampedScore * 100) / 100,
            reason:
              sanitizeText(match.reason, 220) ||
              'Similar category, location, and problem description.',
            createdAt: cand.created_at,
          }
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)

      const analyzedAt = new Date().toISOString()

      // Persist structured analysis if complaint_ai_analyses table exists
      let persisted = false
      const writer = adminClient ?? (isAdmin ? userClient : null)
      if (writer) {
        const { error: upsertErr } = await writer.from('complaint_ai_analyses').upsert(
          {
            complaint_id: complaint.id,
            analysis_status: 'completed',
            suggested_category: suggestedCategory,
            severity,
            urgency,
            recommended_department: recommendedDepartment,
            suggested_action: suggestedAction,
            rationale,
            potential_duplicates: potentialDuplicates,
            model: geminiModel,
            error_message: null,
            analyzed_at: analyzedAt,
            updated_at: analyzedAt,
          },
          { onConflict: 'complaint_id' },
        )
        if (!upsertErr) persisted = true
        else {
          console.warn('[gemini-assistant] Failed to persist complaint_ai_analyses', {
            message: upsertErr.message,
          })
        }
      }

      return jsonResponse(
        {
          analysis: {
            complaintId: complaint.id,
            analysisStatus: 'completed',
            suggestedCategory,
            severity,
            urgency,
            recommendedDepartment,
            suggestedAction,
            rationale,
            potentialDuplicates,
            adminReviewStatus: 'pending_review',
            model: geminiModel,
            analyzedAt,
          },
          persisted,
        },
        200,
        corsHeaders,
      )
    }

    // -------------------------------------------------------------------------
    // ACTION 3: Admin-Only AI Insights Synthesis
    // -------------------------------------------------------------------------
    if (!isAdmin) {
      return jsonResponse(
        { error: 'Forbidden: administrator privileges required for AI insights.' },
        403,
        corsHeaders,
      )
    }

    const { data: complaintsData, error: aggError } = await userClient
      .from('complaints')
      .select('id, title, category, priority, status, location_label, assigned_department, created_at')
      .order('created_at', { ascending: false })
      .limit(100)

    if (aggError) {
      return jsonResponse({ error: 'Unable to read complaint telemetry' }, 400, corsHeaders)
    }

    const records = complaintsData ?? []
    if (records.length === 0) {
      return jsonResponse(
        { error: 'No complaints exist in the database to synthesize AI insights.' },
        400,
        corsHeaders,
      )
    }

    const systemInstruction = [
      'You are the CAMPUSX Executive Campus Operations Analyst.',
      'Synthesize patterns ONLY from the provided live complaint records (never invent tickets or numbers).',
      'Return strictly valid JSON:',
      '{',
      '  "executiveSummary": string,',
      '  "topProblemThemes": string[],',
      '  "repeatedInfrastructureAlerts": string[],',
      '  "recommendedActions": [{ "priority": "Critical"|"High"|"Medium"|"Low", "department": string, "action": string, "expectedImpact": string }]',
      '}',
    ].join('\n')

    const rawInsightsText = await callGemini(geminiApiKey, geminiModel, {
      systemInstruction,
      userPrompt: JSON.stringify({
        totalSampled: records.length,
        complaints: records.map((r) => ({
          title: sanitizeText(r.title, 150),
          category: r.category,
          priority: r.priority,
          status: r.status,
          location: sanitizeText(r.location_label, 100),
          department: sanitizeText(r.assigned_department, 80) || 'Unassigned',
          createdAt: r.created_at,
        })),
      }),
      jsonMode: true,
      temperature: 0.25,
      maxOutputTokens: 1800,
    })

    let parsedInsights: {
      executiveSummary?: string
      topProblemThemes?: string[]
      repeatedInfrastructureAlerts?: string[]
      recommendedActions?: Array<{
        priority?: string
        department?: string
        action?: string
        expectedImpact?: string
      }>
    }

    try {
      parsedInsights = JSON.parse(stripMarkdownJsonFences(rawInsightsText))
    } catch (parseErr) {
      console.error('[gemini-assistant] Failed to parse admin insights JSON', {
        error: parseErr instanceof Error ? parseErr.message : String(parseErr),
        preview: rawInsightsText.slice(0, 200),
      })
      throw new Error('INVALID_AI_JSON: Gemini returned malformed insights JSON.')
    }

    return jsonResponse(
      {
        executiveSummary: sanitizeText(parsedInsights.executiveSummary, 800),
        topProblemThemes: (parsedInsights.topProblemThemes ?? [])
          .map((t) => sanitizeText(t, 200))
          .filter(Boolean)
          .slice(0, 6),
        repeatedInfrastructureAlerts: (parsedInsights.repeatedInfrastructureAlerts ?? [])
          .map((t) => sanitizeText(t, 200))
          .filter(Boolean)
          .slice(0, 6),
        recommendedActions: (parsedInsights.recommendedActions ?? [])
          .map((a) => ({
            priority: VALID_SEVERITIES.has(a.priority as Severity)
              ? (a.priority as Severity)
              : 'Medium',
            department: sanitizeText(a.department, 100) || 'Campus Operations',
            action: sanitizeText(a.action, 300),
            expectedImpact: sanitizeText(a.expectedImpact, 220),
          }))
          .filter((a) => Boolean(a.action))
          .slice(0, 6),
        model: geminiModel,
        generatedAt: new Date().toISOString(),
      },
      200,
      corsHeaders,
    )
  } catch (err) {
    const rawMsg = redactSecrets(err instanceof Error ? err.message : 'Unexpected server error')
    console.error('[gemini-assistant] Unhandled request error', { message: rawMsg })

    if (rawMsg.startsWith('RATE_LIMITED:')) {
      return jsonResponse({ error: rawMsg.replace('RATE_LIMITED:', '').trim() }, 429, corsHeaders)
    }
    if (rawMsg.startsWith('API_KEY_ERROR:')) {
      return jsonResponse(
        {
          error:
            'Gemini API key was rejected or lacks permission. Verify the GEMINI_API_KEY secret in Supabase.',
        },
        502,
        corsHeaders,
      )
    }
    if (rawMsg.startsWith('MODEL_NOT_FOUND:')) {
      return jsonResponse(
        { error: rawMsg.replace('MODEL_NOT_FOUND:', '').trim() || 'Configured Gemini model was not found.' },
        502,
        corsHeaders,
      )
    }
    if (rawMsg.startsWith('TIMEOUT_ERROR:')) {
      return jsonResponse(
        { error: 'AI service timed out waiting for Gemini. Please retry.' },
        504,
        corsHeaders,
      )
    }
    if (rawMsg.startsWith('UPSTREAM_ERROR:') || rawMsg.startsWith('EMPTY_RESPONSE:')) {
      return jsonResponse(
        { error: rawMsg.replace(/^(UPSTREAM_ERROR|EMPTY_RESPONSE):/, '').trim() },
        502,
        corsHeaders,
      )
    }
    if (rawMsg.startsWith('INVALID_AI_JSON:')) {
      return jsonResponse(
        { error: 'AI returned an invalid structured payload. Please retry.' },
        502,
        corsHeaders,
      )
    }
    return jsonResponse({ error: 'Internal AI gateway error' }, 500, corsHeaders)
  }
})
