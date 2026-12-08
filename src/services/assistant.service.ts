import { invokeGeminiProxy } from '@/integrations/gemini'
import type { AssistantQueryRequest, AssistantQueryResponse } from '@/types'

export const assistantService = {
  async askAssistant(
    request: AssistantQueryRequest,
    signal?: AbortSignal,
  ): Promise<AssistantQueryResponse> {
    const prompt = request.prompt.trim()
    if (!prompt) {
      throw new Error('Prompt cannot be empty.')
    }

    return invokeGeminiProxy({ ...request, prompt }, signal)
  },
}
