/**
 * Validates external application URLs so only HTTPS URLs are accepted.
 * Rejects javascript:, data:, http:, and malformed URLs to prevent XSS/open-redirect issues.
 */
export function parseSafeHttpsUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:') {
      return null
    }
    return parsed.toString()
  } catch {
    return null
  }
}

export function isSafeHttpsUrl(rawUrl: string | null | undefined): boolean {
  return parseSafeHttpsUrl(rawUrl) !== null
}
