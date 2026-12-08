export type AssistantRole = 'user' | 'assistant'

export interface AssistantMessage {
  id: string
  role: AssistantRole
  content: string
  createdAt: string
  citations?: string[]
  groundedSources?: string[]
}

export interface AssistantQueryRequest {
  prompt: string
  contextScope?: 'general' | 'academics' | 'complaints' | 'campus_navigation'
}

export interface AssistantQueryResponse {
  reply: string
  citations: string[]
  groundedSources?: string[]
  model?: string
}
