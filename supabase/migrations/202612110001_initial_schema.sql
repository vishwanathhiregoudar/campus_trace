-- ============================================================================
-- CampusTrace Initial PostgreSQL Schema
-- Tables: profiles, user_roles, categories, items, claims, reports_flags
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Helper Trigger Function: updated_at
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. profiles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email text NOT NULL UNIQUE,
  student_id text NOT NULL UNIQUE,
  department text NOT NULL DEFAULT 'General Studies',
  phone text,
  is_suspended boolean NOT NULL DEFAULT false,
  suspended_reason text,
  suspended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_student_id ON public.profiles (student_id);
CREATE INDEX IF NOT EXISTS idx_profiles_is_suspended ON public.profiles (is_suspended);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. user_roles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles (user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles (role);

CREATE TRIGGER trg_user_roles_updated_at
  BEFORE UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_categories_active_sort
  ON public.categories (is_active, sort_order);

INSERT INTO public.categories (name, slug, description, sort_order)
VALUES
  ('Electronics', 'electronics', 'Laptops, phones, earbuds, chargers, and calculators', 1),
  ('ID Cards & Wallets', 'id-cards-wallets', 'Student IDs, wallets, bank cards, and transit passes', 2),
  ('Keys & Access Fobs', 'keys-access-fobs', 'Dorm keys, vehicle keys, and RFID access fobs', 3),
  ('Books & Notebooks', 'books-notebooks', 'Textbooks, lab manuals, and lecture notebooks', 4),
  ('Bags & Backpacks', 'bags-backpacks', 'Backpacks, totes, laptop sleeves, and gym bags', 5),
  ('Clothing & Accessories', 'clothing-accessories', 'Jackets, eyeglasses, watches, and hats', 6),
  ('Water Bottles & Gear', 'water-bottles-gear', 'Insulated flasks, sports gear, and umbrellas', 7),
  ('Other', 'other', 'Miscellaneous campus belongings', 8)
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. items
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reporter_name text NOT NULL,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  type text NOT NULL CHECK (type IN ('lost', 'found')),
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  description text NOT NULL CHECK (char_length(trim(description)) >= 10),
  location text NOT NULL CHECK (char_length(trim(location)) >= 2),
  specific_spot text,
  date_occurred date NOT NULL,
  custody_info text,
  contact_preference text NOT NULL DEFAULT 'CampusTrace Claim Portal',
  photo_path text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'claimed', 'resolved')),
  verified_by_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_items_reporter_id ON public.items (reporter_id);
CREATE INDEX IF NOT EXISTS idx_items_category_id ON public.items (category_id);
CREATE INDEX IF NOT EXISTS idx_items_type_status ON public.items (type, status);
CREATE INDEX IF NOT EXISTS idx_items_location ON public.items (location);
CREATE INDEX IF NOT EXISTS idx_items_created_at_desc ON public.items (created_at DESC);

CREATE TRIGGER trg_items_updated_at
  BEFORE UPDATE ON public.items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. claims
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  claimant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  proof_description text NOT NULL CHECK (char_length(trim(proof_description)) >= 15),
  contact_phone text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note text,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_claims_one_pending_per_user_item
  ON public.claims (item_id, claimant_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_claims_item_id ON public.claims (item_id);
CREATE INDEX IF NOT EXISTS idx_claims_claimant_id ON public.claims (claimant_id);
CREATE INDEX IF NOT EXISTS idx_claims_status ON public.claims (status);
CREATE INDEX IF NOT EXISTS idx_claims_created_at_desc ON public.claims (created_at DESC);

CREATE TRIGGER trg_claims_updated_at
  BEFORE UPDATE ON public.claims
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. reports_flags
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reports_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (
    reason IN ('spam', 'inappropriate', 'duplicate', 'false_information', 'other')
  ),
  details text,
  status text NOT NULL DEFAULT 'open' CHECK (
    status IN ('open', 'reviewing', 'resolved', 'dismissed')
  ),
  resolution_note text,
  resolved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_reports_flags_unique_open
  ON public.reports_flags (item_id, reporter_id)
  WHERE status IN ('open', 'reviewing');

CREATE INDEX IF NOT EXISTS idx_reports_flags_item_id ON public.reports_flags (item_id);
CREATE INDEX IF NOT EXISTS idx_reports_flags_reporter_id ON public.reports_flags (reporter_id);
CREATE INDEX IF NOT EXISTS idx_reports_flags_status ON public.reports_flags (status);
CREATE INDEX IF NOT EXISTS idx_reports_flags_created_at_desc ON public.reports_flags (created_at DESC);

CREATE TRIGGER trg_reports_flags_updated_at
  BEFORE UPDATE ON public.reports_flags
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. Auth Signup Trigger (always assigns 'student' role; never trusts metadata)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
  v_student_id text;
  v_department text;
  v_phone text;
BEGIN
  v_full_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
    split_part(COALESCE(NEW.email, 'Student'), '@', 1)
  );
  v_student_id := COALESCE(
    NULLIF(upper(trim(NEW.raw_user_meta_data->>'student_id')), ''),
    'STU-' || upper(left(NEW.id::text, 8))
  );
  v_department := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'department'), ''),
    'General Studies'
  );
  v_phone := NULLIF(trim(NEW.raw_user_meta_data->>'phone'), '');

  INSERT INTO public.profiles (id, full_name, email, student_id, department, phone)
  VALUES (NEW.id, v_full_name, NEW.email, v_student_id, v_department, v_phone)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
