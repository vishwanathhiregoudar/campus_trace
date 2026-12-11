# CampusTrace — Campus Lost and Found Management System

CampusTrace is a university-themed web application built with React, Vite, Tailwind CSS, React Router, Lucide icons, and Supabase (PostgreSQL, Authentication, Storage, and Row Level Security).

## Features

- **Authentication & Role-Based Access**: Student registration, login, logout, and protected routes for students and administrators (`/admin`).
- **Lost & Found Reporting**: Dedicated reporting workflows (`/report-lost`, `/report-found`) with private item photo uploads (`item-photos` Storage bucket).
- **Database-Backed Search & Filtering**: PostgreSQL-backed search and filtering by item name/keywords, report type, category, campus location, status, and sort order (`/browse`).
- **Possible-Match Algorithm**: Compares opposite report types (`lost` vs. `found`) using category, keyword overlap, campus location, and date proximity (`src/utils/matchItems.js`).
- **Ownership Claims & Proof Photos**: Students submit ownership/recovery claims with optional proof photographs stored in the private `claim-proofs` bucket (`/items/:id`).
- **Student Profile**: Editable student details plus personal Lost Reports, Found Reports, and Submitted Claims history (`/profile`).
- **Admin Portal**: Claim approval/rejection (automatically updating item status to `claimed` and rejecting competing pending claims), flagged report moderation (`reports_flags`), report verification/deletion, and student role/suspension management.

## Tech Stack

- React 19, Vite 6, JavaScript
- Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router v7
- Lucide React (`lucide-react`)
- Supabase (`@supabase/supabase-js`)

## Local Installation

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your Supabase project credentials (found under **Supabase Dashboard -> Project Settings -> API**):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 3. Apply Supabase SQL Migrations

Run the migrations in order via the **Supabase SQL Editor** or Supabase CLI (`supabase db push`):

1. `supabase/migrations/202612110001_initial_schema.sql`
2. `supabase/migrations/202612110002_rls_and_storage.sql`
3. `supabase/migrations/202612110003_claim_proof_photos_and_fixes.sql`

These create the `profiles`, `user_roles`, `categories`, `items`, `claims`, and `reports_flags` tables, triggers, indexes, Row Level Security policies, and private `item-photos` / `claim-proofs` Storage buckets.

### 4. Promote an Administrator Account

New registrations default to the `student` role (`handle_new_user` trigger). Students cannot self-promote. After registering an account, promote an admin in the **Supabase SQL Editor**:

```sql
UPDATE public.user_roles
SET role = 'admin', updated_at = now()
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'admin@university.edu'
);
```

### 5. Run Development Server & Tests

```bash
npm run dev
npm test
npm run build
```

## Deploying to Vercel

CampusTrace includes `vercel.json` configured with an SPA rewrite so all React Router paths resolve to `index.html`.

1. Push the repository to GitHub (`.gitignore` excludes `node_modules/`, `dist/`, and `.env`).
2. In **Vercel Dashboard**, click **Add New -> Project** and import your GitHub repository.
3. Keep the detected **Vite** framework preset:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Click **Deploy**.
6. In **Supabase Dashboard -> Authentication -> URL Configuration**, add your production Vercel URL (`https://your-app.vercel.app`) to **Site URL** and **Redirect URLs**.
