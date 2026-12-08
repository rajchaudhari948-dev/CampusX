# CAMPUSX Supabase Setup

1. Open your Supabase project (`https://supabase.com/dashboard/project/hmnqckepdjpkduujaypn`).
2. Open **SQL Editor -> New query** and execute:
   - `supabase/setup_all.sql` (Phases 2 + 3: `profiles`, `complaints`, `opportunities`, `campus_locations`, `complaint-evidence` private bucket, triggers, and RLS)
   - `supabase/migrations/003_phase4_ai_brain.sql` (Phase 4: `complaint_ai_analyses` table, indexes, and RLS policies)
3. Local client credentials are stored in `.env.local` (git-ignored). Never commit `.env.local` or put `SUPABASE_SERVICE_ROLE_KEY` / `GEMINI_API_KEY` into any `VITE_*` variable.
4. Under **Authentication -> URL Configuration**, add these to **Redirect URLs**:
   - `http://localhost:5173/login`
   - `http://localhost:5173/reset-password`
5. To grant administrator access to a registered user, run in the Supabase SQL Editor:
   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'admin@university.edu';
   ```
6. To activate Phase 4 **AI Campus Brain** (`supabase/functions/gemini-assistant/index.ts`), deploy the Edge Function and set server secrets:
   ```bash
   npx supabase login
   npx supabase link --project-ref hmnqckepdjpkduujaypn
   npx supabase secrets set GEMINI_API_KEY=your_gemini_api_key
   npx supabase secrets set ALLOWED_ORIGINS=http://localhost:5173,https://your-production-domain.com
   npx supabase functions deploy gemini-assistant
   ```
