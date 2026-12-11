-- ============================================================================
-- CampusTrace Migration 003: Claim Proof Photographs & Private Storage Bucket
-- ============================================================================

ALTER TABLE public.claims
  ADD COLUMN IF NOT EXISTS proof_photo_path text;

-- Private storage bucket for claimant ownership proof photos
-- Only the claimant who uploaded the file and Campus Admins can access these files.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'claim-proofs',
  'claim-proofs',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "claim_proofs_select_owner_or_admin" ON storage.objects;
CREATE POLICY "claim_proofs_select_owner_or_admin"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'claim-proofs'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin(auth.uid())
    )
  );

DROP POLICY IF EXISTS "claim_proofs_insert_own_active" ON storage.objects;
CREATE POLICY "claim_proofs_insert_own_active"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'claim-proofs'
    AND NOT public.is_suspended(auth.uid())
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "claim_proofs_delete_own_or_admin" ON storage.objects;
CREATE POLICY "claim_proofs_delete_own_or_admin"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'claim-proofs'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin(auth.uid())
    )
  );
