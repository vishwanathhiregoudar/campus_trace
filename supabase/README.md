# CampusTrace Supabase Backend Setup

## 1. Environment Variables

Copy `.env.example` to `.env` in the project root (`CampusTrace/.env`) and add your Supabase project credentials from **Supabase Dashboard -> Project Settings -> API**:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

## 2. Database Migrations & Storage Bucket

Apply the SQL migrations in order via the Supabase SQL Editor or Supabase CLI (`supabase db push`):

1. `supabase/migrations/202612110001_initial_schema.sql`
2. `supabase/migrations/202612110002_rls_and_storage.sql`
3. `supabase/migrations/202612110003_claim_proof_photos_and_fixes.sql`

These migrations create:
- Tables: `profiles`, `user_roles`, `categories`, `items`, `claims`, `reports_flags`
- Foreign keys, check constraints, unique partial indexes, and query indexes
- Signup trigger (`handle_new_user`) that provisions `profiles` and assigns the `'student'` role
- Row Level Security policies and protective triggers
- Private Storage buckets `item-photos` and `claim-proofs` (5 MB max, JPEG/PNG/WEBP) with authenticated signed-URL access

## 3. Creating an Administrator Account

Students cannot self-promote to administrators. After registering an account in the app (or creating a user in Supabase Auth), promote that user in the Supabase SQL Editor:

```sql
UPDATE public.user_roles
SET role = 'admin', updated_at = now()
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'admin@university.edu'
);
```
