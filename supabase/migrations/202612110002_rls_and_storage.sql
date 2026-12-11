-- ============================================================================
-- CampusTrace Row Level Security (RLS), Integrity Triggers, and Storage
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Security Helper Functions (SECURITY DEFINER to avoid recursive RLS)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin(uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = uid
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_suspended(uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = uid
      AND is_suspended = true
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.is_suspended(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_suspended(uuid) TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. Integrity Triggers (prevent privilege escalation & enforce workflows)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_profile_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) THEN
    IF NEW.id IS DISTINCT FROM OLD.id
      OR NEW.email IS DISTINCT FROM OLD.email
      OR NEW.student_id IS DISTINCT FROM OLD.student_id
      OR NEW.is_suspended IS DISTINCT FROM OLD.is_suspended
      OR NEW.suspended_reason IS DISTINCT FROM OLD.suspended_reason
      OR NEW.suspended_at IS DISTINCT FROM OLD.suspended_at
    THEN
      RAISE EXCEPTION 'Students cannot modify restricted account or suspension fields.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_fields();

CREATE OR REPLACE FUNCTION public.populate_and_guard_item()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT full_name INTO NEW.reporter_name
    FROM public.profiles
    WHERE id = NEW.reporter_id;

    NEW.reporter_name := COALESCE(NEW.reporter_name, 'Campus Member');

    IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) THEN
      NEW.verified_by_admin := false;
      NEW.status := 'open';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) THEN
      IF NEW.reporter_id IS DISTINCT FROM OLD.reporter_id
        OR NEW.reporter_name IS DISTINCT FROM OLD.reporter_name
        OR NEW.verified_by_admin IS DISTINCT FROM OLD.verified_by_admin
      THEN
        RAISE EXCEPTION 'Only administrators can change reporter ownership or verification status.';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_populate_and_guard_item ON public.items;
CREATE TRIGGER trg_populate_and_guard_item
  BEFORE INSERT OR UPDATE ON public.items
  FOR EACH ROW
  EXECUTE FUNCTION public.populate_and_guard_item();

CREATE OR REPLACE FUNCTION public.handle_claim_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status <> 'approved' THEN
    UPDATE public.items
    SET status = 'claimed',
        updated_at = now()
    WHERE id = NEW.item_id;

    UPDATE public.claims
    SET status = 'rejected',
        admin_note = 'Another ownership claim for this item was verified and approved.',
        reviewed_by = NEW.reviewed_by,
        reviewed_at = COALESCE(NEW.reviewed_at, now()),
        updated_at = now()
    WHERE item_id = NEW.item_id
      AND id <> NEW.id
      AND status = 'pending';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_handle_claim_status_change ON public.claims;
CREATE TRIGGER trg_handle_claim_status_change
  AFTER UPDATE OF status ON public.claims
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_claim_status_change();

-- ----------------------------------------------------------------------------
-- 3. Enable RLS on All Application Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports_flags ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 4. RLS Policies: profiles
--    Students can only read/update their own profile (no access to others' private info).
--    Admins can view and suspend/reactivate any profile.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = id OR public.is_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 5. RLS Policies: user_roles
--    Students can read only their own role and CANNOT insert/update/delete roles.
--    Only admins can manage roles.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "user_roles_select_own_or_admin" ON public.user_roles;
CREATE POLICY "user_roles_select_own_or_admin"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "user_roles_admin_insert" ON public.user_roles;
CREATE POLICY "user_roles_admin_insert"
  ON public.user_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "user_roles_admin_update" ON public.user_roles;
CREATE POLICY "user_roles_admin_update"
  ON public.user_roles
  FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "user_roles_admin_delete" ON public.user_roles;
CREATE POLICY "user_roles_admin_delete"
  ON public.user_roles
  FOR DELETE
  TO authenticated
  USING (public.is_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 6. RLS Policies: categories
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "categories_select_authenticated" ON public.categories;
CREATE POLICY "categories_select_authenticated"
  ON public.categories
  FOR SELECT
  TO authenticated
  USING (is_active = true OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "categories_admin_manage" ON public.categories;
CREATE POLICY "categories_admin_manage"
  ON public.categories
  FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 7. RLS Policies: items
--    Suspended users CANNOT submit new reports (or edit existing ones).
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "items_select_authenticated" ON public.items;
CREATE POLICY "items_select_authenticated"
  ON public.items
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "items_insert_own_active" ON public.items;
CREATE POLICY "items_insert_own_active"
  ON public.items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = reporter_id
    AND NOT public.is_suspended(auth.uid())
  );

DROP POLICY IF EXISTS "items_update_own_or_admin" ON public.items;
CREATE POLICY "items_update_own_or_admin"
  ON public.items
  FOR UPDATE
  TO authenticated
  USING (
    (auth.uid() = reporter_id AND NOT public.is_suspended(auth.uid()))
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    (auth.uid() = reporter_id AND NOT public.is_suspended(auth.uid()))
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "items_delete_own_or_admin" ON public.items;
CREATE POLICY "items_delete_own_or_admin"
  ON public.items
  FOR DELETE
  TO authenticated
  USING (auth.uid() = reporter_id OR public.is_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 8. RLS Policies: claims
--    Claimants see only their own claims; admins see all claims.
--    Only admins can approve/reject (UPDATE) claims.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "claims_select_own_or_admin" ON public.claims;
CREATE POLICY "claims_select_own_or_admin"
  ON public.claims
  FOR SELECT
  TO authenticated
  USING (auth.uid() = claimant_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "claims_insert_active_student" ON public.claims;
CREATE POLICY "claims_insert_active_student"
  ON public.claims
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = claimant_id
    AND NOT public.is_suspended(auth.uid())
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND admin_note IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.items i
      WHERE i.id = item_id
        AND i.status = 'open'
        AND i.reporter_id <> auth.uid()
    )
  );

DROP POLICY IF EXISTS "claims_update_admin_only" ON public.claims;
CREATE POLICY "claims_update_admin_only"
  ON public.claims
  FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "claims_delete_own_pending_or_admin" ON public.claims;
CREATE POLICY "claims_delete_own_pending_or_admin"
  ON public.claims
  FOR DELETE
  TO authenticated
  USING (
    (auth.uid() = claimant_id AND status = 'pending')
    OR public.is_admin(auth.uid())
  );

-- ----------------------------------------------------------------------------
-- 9. RLS Policies: reports_flags
--    Active students can flag items; only admins can view all flags & manage them.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "reports_flags_select_own_or_admin" ON public.reports_flags;
CREATE POLICY "reports_flags_select_own_or_admin"
  ON public.reports_flags
  FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "reports_flags_insert_active_user" ON public.reports_flags;
CREATE POLICY "reports_flags_insert_active_user"
  ON public.reports_flags
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = reporter_id
    AND NOT public.is_suspended(auth.uid())
    AND status = 'open'
    AND resolved_by IS NULL
    AND resolution_note IS NULL
  );

DROP POLICY IF EXISTS "reports_flags_update_admin_only" ON public.reports_flags;
CREATE POLICY "reports_flags_update_admin_only"
  ON public.reports_flags
  FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "reports_flags_delete_admin_only" ON public.reports_flags;
CREATE POLICY "reports_flags_delete_admin_only"
  ON public.reports_flags
  FOR DELETE
  TO authenticated
  USING (public.is_admin(auth.uid()));

-- ----------------------------------------------------------------------------
-- 10. Private Storage Bucket & RLS Policies for Item Photographs
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'item-photos',
  'item-photos',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "item_photos_select_authenticated" ON storage.objects;
CREATE POLICY "item_photos_select_authenticated"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'item-photos');

DROP POLICY IF EXISTS "item_photos_insert_own_active" ON storage.objects;
CREATE POLICY "item_photos_insert_own_active"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'item-photos'
    AND NOT public.is_suspended(auth.uid())
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "item_photos_delete_own_or_admin" ON storage.objects;
CREATE POLICY "item_photos_delete_own_or_admin"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'item-photos'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin(auth.uid())
    )
  );
