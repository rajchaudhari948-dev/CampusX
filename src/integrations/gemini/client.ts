import { env } from '@/integrations/env'
import { getSupabaseClient } from '@/integrations/supabase'
import type { AssistantQueryRequest, AssistantQueryResponse } from '@/types'

export type AiHealthStatus = 'checking' | 'ready' | 'not_deployed' | 'unconfigured' | 'unavailable'

export interface AiHealthCheckResult {
  status: Exclude<AiHealthStatus, 'checking'>
  message: string
}

export interface GeminiActionPayload {
  action: 'chat' | 'classify_complaint' | 'admin_insights'
  prompt?: string
  contextScope?: AssistantQueryRequest['contextScope']
  complaintId?: string
}

export async function checkAiEndpointHealth(
  signal?: AbortSignal,
): Promise<AiHealthCheckResult> {
  if (env.aiProxyUrl) {
    try {
      const response = await fetch(env.aiProxyUrl, {
        method: 'OPTIONS',
        signal,
      })
      if (response.status === 404) {
        return {
          status: 'not_deployed',
          message: `Configured AI proxy (${env.aiProxyUrl}) returned HTTP 404.`,
        }
      }
      if (response.ok || response.status === 405) {
        return {
          status: 'ready',
          message: 'External AI proxy endpoint is reachable.',
        }
      }
      return {
        status: 'unavailable',
        message: `AI proxy health check returned HTTP ${response.status}.`,
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        throw err
      }
      return {
        status: 'unavailable',
        message: 'Unable to reach configured VITE_AI_PROXY_URL endpoint.',
      }
    }
  }

  if (env.isSupabaseConfigured) {
    try {
      const edgeUrl = `${env.supabaseUrl.replace(/\/$/, '')}/functions/v1/gemini-assistant`
      const response = await fetch(edgeUrl, {
        method: 'OPTIONS',
        headers: { apikey: env.supabaseAnonKey },
        signal,
      })
      if (response.status === 404) {
        return {
          status: 'not_deployed',
          message:
            'Supabase Edge Function "gemini-assistant" returned HTTP 404 (not deployed). Deploy supabase/functions/gemini-assistant or set VITE_AI_PROXY_URL.',
        }
      }
      if (response.ok) {
        return {
          status: 'ready',
          message: 'Supabase Edge Function "gemini-assistant" is deployed and reachable.',
        }
      }
      return {
        status: 'unavailable',
        message: `Edge Function health check returned HTTP ${response.status}.`,
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        throw err
      }
      return {
        status: 'unavailable',
        message: 'Unable to reach Supabase Edge Function "gemini-assistant".',
      }
    }
  }

  return {
    status: 'unconfigured',
    message:
      'AI assistant is not configured. Set VITE_AI_PROXY_URL or configure Supabase and deploy "gemini-assistant".',
  }
}

/**
 * Invokes any Gemini Edge Function action securely with Supabase JWT authentication.
 */
export async function invokeGeminiAction<TResponse>(
  payload: GeminiActionPayload,
  signal?: AbortSignal,
): Promise<TResponse> {
  if (env.aiProxyUrl) {
    const supabase = getSupabaseClient()
    const session = supabase ? (await supabase.auth.getSession()).data.session : null

    const response = await fetch(env.aiProxyUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
      },
      body: JSON.stringify(payload),
      signal,
    })

    if (response.status === 404) {
      throw new Error(
        'AI proxy returned HTTP 404. Verify VITE_AI_PROXY_URL points to a live AI handler.',
      )
    }

    if (!response.ok) {
      let detail = `AI proxy returned HTTP ${response.status}`
      try {
        const errJson = (await response.json()) as { error?: string }
        if (errJson?.error) detail = errJson.error
      } catch {
        // Keep status message
      }
      throw new Error(detail)
    }

    return (await response.json()) as TResponse
  }

  const supabase = getSupabaseClient()
  if (supabase) {
    const { data, error } = await supabase.functions.invoke<TResponse>('gemini-assistant', {
      body: payload,
    })

    if (error) {
      let detail = error.message
      const ctx = (error as { context?: Response }).context
      if (ctx) {
        if (ctx.status === 404) {
          throw new Error(
            'AI service unavailable (HTTP 404): Supabase Edge Function "gemini-assistant" is not deployed yet. Deploy the function with GEMINI_API_KEY or configure VITE_AI_PROXY_URL.',
          )
        }
        if (typeof ctx.json === 'function') {
          try {
            const parsed = (await ctx.json()) as { error?: string }
            if (parsed?.error) detail = parsed.error
          } catch {
            // Fall back to default error message
          }
        }
      }
      if (detail.includes('Failed to send a request to the Edge Function')) {
        throw new Error(
          'AI Edge Function unreachable: ensure "gemini-assistant" is deployed and CORS allows this origin.',
        )
      }
      throw new Error(detail)
    }

    if (!data) {
      throw new Error('Empty response from gemini-assistant function')
    }

    return data
  }

  throw new Error(
    'AI backend is not configured. Set VITE_AI_PROXY_URL or deploy Supabase Edge Function "gemini-assistant".',
  )
}

export async function invokeGeminiProxy(
  request: AssistantQueryRequest,
  signal?: AbortSignal,
): Promise<AssistantQueryResponse> {
  return invokeGeminiAction<AssistantQueryResponse>(
    {
      action: 'chat',
      prompt: request.prompt,
      contextScope: request.contextScope,
    },
    signal,
  )
}
