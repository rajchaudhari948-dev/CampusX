export function formatSupabaseError(
  error: { code?: string; message: string },
  tableName?: string,
): Error {
  const isMissingTable =
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    error.message.includes('Could not find the table')

  if (isMissingTable) {
    const label = tableName ? `public.${tableName}` : 'required database tables'
    return new Error(
      `Supabase schema missing (${label}). Run supabase/setup_all.sql in your Supabase SQL Editor to initialize tables and RLS policies.`,
    )
  }

  return new Error(error.message)
}
