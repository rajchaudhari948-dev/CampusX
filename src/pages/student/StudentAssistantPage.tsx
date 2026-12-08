import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Bot, Database, Send, Sparkles } from 'lucide-react'
import { Badge, Button, Card, EmptyState, LoadingState, SectionHeader } from '@/components/ui'
import {
  checkAiEndpointHealth,
  type AiHealthCheckResult,
  type AiHealthStatus,
} from '@/integrations/gemini'
import { assistantService } from '@/services'
import type { AssistantMessage, AssistantQueryRequest } from '@/types'

const SUGGESTED_QUESTIONS: Array<{
  label: string
  scope: AssistantQueryRequest['contextScope']
}> = [
  {
    label: 'Which campus facilities and libraries are currently listed, and what are their hours?',
    scope: 'campus_navigation',
  },
  {
    label: 'How do I submit a new campus complaint with image evidence and track its status?',
    scope: 'complaints',
  },
  {
    label: 'What upcoming hackathons, workshops, or internships are currently published?',
    scope: 'general',
  },
  {
    label: 'What is the status of my recent submitted complaints?',
    scope: 'complaints',
  },
  {
    label: 'Which campus buildings have step-free accessibility routes listed?',
    scope: 'campus_navigation',
  },
  {
    label: 'How do student academic procedures and profile updates work in CampusX?',
    scope: 'academics',
  },
]

const HEALTH_BADGE_MAP: Record<
  AiHealthStatus,
  { label: string; variant: 'lime' | 'outline' | 'neutral' }
> = {
  checking: { label: 'CHECKING AI ENDPOINT...', variant: 'neutral' },
  ready: { label: 'AI READY · DB GROUNDED', variant: 'lime' },
  not_deployed: { label: 'EDGE FN 404 // NOT DEPLOYED', variant: 'outline' },
  unavailable: { label: 'AI UNAVAILABLE', variant: 'outline' },
  unconfigured: { label: 'AI UNCONFIGURED', variant: 'outline' },
}

export default function StudentAssistantPage() {
  const [messages, setMessages] = useState<AssistantMessage[]>([])
  const [prompt, setPrompt] = useState('')
  const [contextScope, setContextScope] =
    useState<AssistantQueryRequest['contextScope']>('general')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [healthStatus, setHealthStatus] = useState<AiHealthStatus>('checking')
  const [healthMessage, setHealthMessage] = useState<string>('')
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    void checkAiEndpointHealth(controller.signal)
      .then((res: AiHealthCheckResult) => {
        if (!controller.signal.aborted) {
          setHealthStatus(res.status)
          setHealthMessage(res.message)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setHealthStatus('unavailable')
          setHealthMessage('Unable to verify AI endpoint health.')
        }
      })

    return () => {
      controller.abort()
      abortRef.current?.abort()
    }
  }, [])

  const submitPrompt = async (
    rawPrompt: string,
    scopeOverride?: AssistantQueryRequest['contextScope'],
  ) => {
    const trimmed = rawPrompt.trim()
    if (!trimmed || loading) return

    setError(null)
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    const activeScope = scopeOverride ?? contextScope
    const userMsg: AssistantMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, userMsg])
    setPrompt('')
    setLoading(true)

    try {
      const response = await assistantService.askAssistant(
        { prompt: trimmed, contextScope: activeScope },
        controller.signal,
      )

      const assistantMsg: AssistantMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: response.reply,
        citations: response.citations,
        groundedSources: response.groundedSources,
        createdAt: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, assistantMsg])
    } catch (err) {
      if ((err as Error).name === 'AbortError') return
      setError(err instanceof Error ? err.message : 'Assistant request failed.')
    } finally {
      setLoading(false)
    }
  }

  const handleAsk = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await submitPrompt(prompt)
  }

  const badge = HEALTH_BADGE_MAP[healthStatus]
  const isAiReady = healthStatus === 'ready'

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="02 // AI CAMPUS ASSISTANT"
        title="Campus AI Assistant"
        description="Database-grounded Gemini assistant for campus facilities, complaint workflows, navigation, events, and procedures."
        action={<Badge variant={badge.variant}>{badge.label}</Badge>}
      />

      {healthStatus !== 'checking' && !isAiReady ? (
        <div
          role="status"
          className="space-y-2 border-2 border-charcoal bg-ivory p-4 text-xs text-charcoal"
        >
          <p className="font-mono font-bold uppercase tracking-wider text-forest">
            AI BACKEND SETUP REQUIRED
          </p>
          <p className="leading-relaxed">{healthMessage}</p>
          <p className="font-mono text-[11px] text-charcoal/80">
            Setup: deploy <code>supabase/functions/gemini-assistant/index.ts</code> with{' '}
            <code>GEMINI_API_KEY</code> set as a Supabase Edge Function secret, or set{' '}
            <code>VITE_AI_PROXY_URL</code> in <code>.env.local</code>.
          </p>
        </div>
      ) : null}

      <div className="space-y-2.5">
        <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-forest">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Suggested Campus Questions</span>
        </p>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q.label}
              type="button"
              disabled={loading || !isAiReady}
              onClick={() => {
                setContextScope(q.scope)
                void submitPrompt(q.label, q.scope)
              }}
              className="cursor-pointer border border-charcoal bg-white/80 px-3.5 py-2.5 text-left text-xs text-charcoal transition-colors hover:bg-forest hover:text-ivory disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="block font-mono text-[10px] uppercase tracking-wider opacity-70">
                {q.scope?.replace('_', ' ')}
              </span>
              <span className="mt-0.5 block font-medium">{q.label}</span>
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div role="alert" className="border border-charcoal bg-lime/50 p-4 text-sm text-charcoal">
          {error}
        </div>
      ) : null}

      <div className="space-y-4">
        {messages.length === 0 && !loading ? (
          <EmptyState
            icon={Bot}
            code={isAiReady ? 'GEMINI_GROUNDED_READY' : 'AI_ENDPOINT_PENDING'}
            title={isAiReady ? 'Start an assistant conversation' : 'Waiting for AI backend endpoint'}
            description={
              isAiReady
                ? 'Answers are grounded directly on your CampusX database records (locations, published events, and your submitted tickets) and never invent campus facts.'
                : 'Live Gemini replies are disabled until the server-side AI proxy or Edge Function is deployed. CAMPUSX never generates fake AI responses.'
            }
          />
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => (
              <Card
                key={msg.id}
                tone={msg.role === 'user' ? 'ivory' : 'white'}
                className={msg.role === 'assistant' ? 'border-l-4 border-l-forest' : ''}
              >
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-charcoal/65">
                  <span>{msg.role === 'user' ? 'YOU' : 'CAMPUSX AI'}</span>
                  <span>{new Date(msg.createdAt).toLocaleTimeString()}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-charcoal">
                  {msg.content}
                </p>

                {(msg.groundedSources && msg.groundedSources.length > 0) ||
                (msg.citations && msg.citations.length > 0) ? (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-soft-grey pt-2">
                    {msg.groundedSources?.map((src) => (
                      <Badge key={src} variant="lime">
                        <Database className="h-3 w-3" aria-hidden="true" />
                        <span>{src}</span>
                      </Badge>
                    ))}
                    {msg.citations?.map((cite) => (
                      <Badge key={cite} variant="neutral">
                        {cite}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </Card>
            ))}
          </div>
        )}

        {loading ? <LoadingState label="Querying grounded Gemini Edge Function..." /> : null}
      </div>

      <Card tone="white">
        <form onSubmit={handleAsk} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label
              htmlFor="assistant-scope"
              className="font-mono text-xs uppercase tracking-wider text-charcoal"
            >
              Context Scope
            </label>
            <select
              id="assistant-scope"
              value={contextScope}
              onChange={(e) =>
                setContextScope(e.target.value as AssistantQueryRequest['contextScope'])
              }
              className="border border-charcoal bg-ivory px-3 py-1.5 text-xs text-charcoal"
            >
              <option value="general">General Campus</option>
              <option value="academics">Academics</option>
              <option value="complaints">Grievance Triage</option>
              <option value="campus_navigation">Navigation</option>
            </select>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={!isAiReady}
              placeholder={
                isAiReady
                  ? 'Ask about facilities, complaint tracking, navigation, or events...'
                  : 'Deploy Gemini Edge Function or configure VITE_AI_PROXY_URL to enable chat...'
              }
              className="flex-1 border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white disabled:opacity-60"
            />
            <Button
              type="submit"
              variant="accent"
              size="md"
              disabled={loading || !isAiReady || !prompt.trim()}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Send</span>
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
