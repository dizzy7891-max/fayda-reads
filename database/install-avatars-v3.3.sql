-- Installation manuelle facultative : photos publiques des auteurs.
-- Exécuter uniquement après les modules V2.1 à V3.2. Aucun changement auth/administrateurs/corpus.
BEGIN;
INSERT INTO storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
VALUES ('fayda-avatars','fayda-avatars',true,524288,ARRAY['image/webp'])
ON CONFLICT (id) DO NOTHING;
DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id='fayda-avatars' AND public IS TRUE AND file_size_limit=524288 AND allowed_mime_types=ARRAY['image/webp']) THEN
  RAISE EXCEPTION 'Bucket fayda-avatars préexistant avec configuration différente. Vérifier manuellement.';
 END IF;
END $$;
DROP POLICY IF EXISTS fayda_avatar_select_self ON storage.objects;
DROP POLICY IF EXISTS fayda_avatar_insert_self ON storage.objects;
DROP POLICY IF EXISTS fayda_avatar_update_self ON storage.objects;
DROP POLICY IF EXISTS fayda_avatar_delete_self ON storage.objects;
CREATE POLICY fayda_avatar_select_self ON storage.objects FOR SELECT TO authenticated
USING (bucket_id='fayda-avatars' AND (SELECT public.fayda_signed_in()) AND name=(SELECT auth.uid())::text||'/avatar.webp');
CREATE POLICY fayda_avatar_insert_self ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='fayda-avatars' AND (SELECT public.fayda_signed_in()) AND name=(SELECT auth.uid())::text||'/avatar.webp');
CREATE POLICY fayda_avatar_update_self ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id='fayda-avatars' AND (SELECT public.fayda_signed_in()) AND name=(SELECT auth.uid())::text||'/avatar.webp')
WITH CHECK (bucket_id='fayda-avatars' AND (SELECT public.fayda_signed_in()) AND name=(SELECT auth.uid())::text||'/avatar.webp');
CREATE POLICY fayda_avatar_delete_self ON storage.objects FOR DELETE TO authenticated
USING (bucket_id='fayda-avatars' AND (SELECT public.fayda_signed_in()) AND name=(SELECT auth.uid())::text||'/avatar.webp');
-- Defense in depth: refuse cross-account writes in this bucket even if existing permissive
-- storage policies are broad. Do not affect other buckets.
DROP POLICY IF EXISTS fayda_avatar_restrict_select ON storage.objects;
CREATE POLICY fayda_avatar_restrict_select ON storage.objects AS RESTRICTIVE FOR SELECT TO public
USING (bucket_id<>'fayda-avatars' OR (COALESCE((SELECT auth.jwt())->>'role','')='authenticated' AND COALESCE((SELECT auth.jwt())->>'is_anonymous','false')='false' AND name=(SELECT auth.uid())::text||'/avatar.webp'));
DROP POLICY IF EXISTS fayda_avatar_restrict_insert ON storage.objects;
DROP POLICY IF EXISTS fayda_avatar_restrict_update ON storage.objects;
DROP POLICY IF EXISTS fayda_avatar_restrict_delete ON storage.objects;
CREATE POLICY fayda_avatar_restrict_insert ON storage.objects AS RESTRICTIVE FOR INSERT TO public
WITH CHECK (bucket_id<>'fayda-avatars' OR (COALESCE((SELECT auth.jwt())->>'role','')='authenticated' AND COALESCE((SELECT auth.jwt())->>'is_anonymous','false')='false' AND name=(SELECT auth.uid())::text||'/avatar.webp'));
CREATE POLICY fayda_avatar_restrict_update ON storage.objects AS RESTRICTIVE FOR UPDATE TO public
USING (bucket_id<>'fayda-avatars' OR (COALESCE((SELECT auth.jwt())->>'role','')='authenticated' AND COALESCE((SELECT auth.jwt())->>'is_anonymous','false')='false' AND name=(SELECT auth.uid())::text||'/avatar.webp'))
WITH CHECK (bucket_id<>'fayda-avatars' OR (COALESCE((SELECT auth.jwt())->>'role','')='authenticated' AND COALESCE((SELECT auth.jwt())->>'is_anonymous','false')='false' AND name=(SELECT auth.uid())::text||'/avatar.webp'));
CREATE POLICY fayda_avatar_restrict_delete ON storage.objects AS RESTRICTIVE FOR DELETE TO public
USING (bucket_id<>'fayda-avatars' OR (COALESCE((SELECT auth.jwt())->>'role','')='authenticated' AND COALESCE((SELECT auth.jwt())->>'is_anonymous','false')='false' AND name=(SELECT auth.uid())::text||'/avatar.webp'));
COMMIT;
