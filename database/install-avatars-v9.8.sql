-- À exécuter manuellement après avoir installé les avatars V3.3.
-- Le chemin historique avatar.webp reste une clé stable ; Content-Type reflète les octets.
-- Aucune modification des politiques RLS, des propriétaires ou du caractère public.
BEGIN;
DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id='fayda-avatars' AND public IS TRUE AND file_size_limit=524288 AND allowed_mime_types IN (ARRAY['image/webp'],ARRAY['image/webp','image/jpeg'])) THEN
  RAISE EXCEPTION 'Vérifier la configuration du bucket fayda-avatars V3.3 avant migration';
 END IF;
END $$;
UPDATE storage.buckets SET allowed_mime_types=ARRAY['image/webp','image/jpeg'] WHERE id='fayda-avatars';
COMMIT;
