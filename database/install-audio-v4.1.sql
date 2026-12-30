-- V4.1 — médiathèque sonore. Exécuter manuellement après RC2.1 (V2.4 requis).
-- Transaction additive. Aucun changement des œuvres, des comptes ou des buckets existants.
BEGIN;
CREATE TABLE IF NOT EXISTS public.fayda_audio (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
 title_ar text NOT NULL DEFAULT '' CHECK(char_length(title_ar)<=180),
 reciter text NOT NULL CHECK(char_length(trim(reciter)) BETWEEN 1 AND 150),
 category text NOT NULL CHECK(category IN ('Zikr','Qasida','Invocation','Conférence','Autre')),
 description text NOT NULL DEFAULT '' CHECK(char_length(description)<=1500),
 cover_style text NOT NULL DEFAULT 'forest' CHECK(cover_style IN ('forest','sand','ink','olive')),
 cover_url text NOT NULL DEFAULT '' CHECK(char_length(cover_url)<=2000 AND (cover_url='' OR cover_url ~ '^https://[^[:space:]]+$')),
 heritage_id uuid,
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),
 rights_confirmed boolean NOT NULL DEFAULT false,
 download_allowed boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.fayda_audio ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fayda_audio FROM public,anon,authenticated;
GRANT SELECT ON public.fayda_audio TO anon,authenticated;
GRANT INSERT(id,title,title_ar,reciter,category,description,cover_style,cover_url,heritage_id,rights_confirmed,download_allowed) ON public.fayda_audio TO authenticated;
GRANT UPDATE(title,title_ar,reciter,category,description,cover_style,cover_url,heritage_id,rights_confirmed,download_allowed,status,updated_at) ON public.fayda_audio TO authenticated;
GRANT DELETE ON public.fayda_audio TO authenticated;
CREATE INDEX IF NOT EXISTS fayda_audio_status_date ON public.fayda_audio(status,created_at DESC);
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('fayda-audio-v41','fayda-audio-v41',false,26214400,ARRAY['audio/mpeg'])
ON CONFLICT(id) DO NOTHING;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='fayda-audio-v41' AND public IS FALSE AND file_size_limit=26214400 AND allowed_mime_types=ARRAY['audio/mpeg']) THEN
  RAISE EXCEPTION 'Le bucket fayda-audio-v41 existe avec une configuration incompatible.';
 END IF;
END $$;
DROP POLICY IF EXISTS fayda_audio_public_read ON public.fayda_audio;
CREATE POLICY fayda_audio_public_read ON public.fayda_audio FOR SELECT TO anon,authenticated USING(status='published' AND rights_confirmed);
DROP POLICY IF EXISTS fayda_audio_admin_read ON public.fayda_audio;
CREATE POLICY fayda_audio_admin_read ON public.fayda_audio FOR SELECT TO authenticated USING((SELECT public.fayda_is_admin()));
DROP POLICY IF EXISTS fayda_audio_admin_insert ON public.fayda_audio;
CREATE POLICY fayda_audio_admin_insert ON public.fayda_audio FOR INSERT TO authenticated
 WITH CHECK((SELECT public.fayda_is_admin()) AND status='draft');
DROP POLICY IF EXISTS fayda_audio_admin_update ON public.fayda_audio;
CREATE POLICY fayda_audio_admin_update ON public.fayda_audio FOR UPDATE TO authenticated
 USING((SELECT public.fayda_is_admin()))
 WITH CHECK((SELECT public.fayda_is_admin()) AND (status='draft' OR rights_confirmed));
DROP POLICY IF EXISTS fayda_audio_admin_delete ON public.fayda_audio;
CREATE POLICY fayda_audio_admin_delete ON public.fayda_audio FOR DELETE TO authenticated
 USING((SELECT public.fayda_is_admin()) AND status='draft');
-- Verify storage in a separate trigger statement, never via mutually recursive RLS policies.
CREATE OR REPLACE FUNCTION public.fayda_audio_check_file() RETURNS trigger
 LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
 IF TG_OP='DELETE' THEN
  IF EXISTS(SELECT 1 FROM storage.objects o WHERE o.bucket_id='fayda-audio-v41' AND o.name=OLD.id::text||'.mp3') THEN
   RAISE EXCEPTION 'Retirer le MP3 avant de supprimer la fiche';
  END IF;
  RETURN OLD;
 END IF;
 IF NEW.status='published' AND NOT EXISTS(SELECT 1 FROM storage.objects o WHERE o.bucket_id='fayda-audio-v41' AND o.name=NEW.id::text||'.mp3') THEN
  RAISE EXCEPTION 'MP3 manquant';
 END IF;
 IF TG_OP='UPDATE' THEN NEW.updated_at=clock_timestamp(); END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.fayda_audio_check_file() FROM public,anon,authenticated;
DROP TRIGGER IF EXISTS fayda_audio_file_check ON public.fayda_audio;
CREATE TRIGGER fayda_audio_file_check BEFORE INSERT OR UPDATE OR DELETE ON public.fayda_audio FOR EACH ROW EXECUTE FUNCTION public.fayda_audio_check_file();
-- Public metadata only; a file is accessible if its matching row is published.
DROP POLICY IF EXISTS fayda_audio_file_published ON storage.objects;
CREATE POLICY fayda_audio_file_published ON storage.objects FOR SELECT TO anon,authenticated
 USING(bucket_id='fayda-audio-v41' AND EXISTS(SELECT 1 FROM public.fayda_audio a WHERE a.id::text||'.mp3'=name AND a.status='published' AND a.rights_confirmed));
DROP POLICY IF EXISTS fayda_audio_file_admin_read ON storage.objects;
CREATE POLICY fayda_audio_file_admin_read ON storage.objects FOR SELECT TO authenticated
 USING(bucket_id='fayda-audio-v41' AND (SELECT public.fayda_is_admin()));
DROP POLICY IF EXISTS fayda_audio_file_admin_insert ON storage.objects;
CREATE POLICY fayda_audio_file_admin_insert ON storage.objects FOR INSERT TO authenticated
 WITH CHECK(bucket_id='fayda-audio-v41' AND (SELECT public.fayda_is_admin()) AND EXISTS(SELECT 1 FROM public.fayda_audio a WHERE a.id::text||'.mp3'=name AND a.status='draft'));
DROP POLICY IF EXISTS fayda_audio_file_admin_delete ON storage.objects;
CREATE POLICY fayda_audio_file_admin_delete ON storage.objects FOR DELETE TO authenticated
 USING(bucket_id='fayda-audio-v41' AND (SELECT public.fayda_is_admin()) AND EXISTS(SELECT 1 FROM public.fayda_audio a WHERE a.id::text||'.mp3'=name AND a.status='draft'));
-- Restrictive policies also guard against broad pre-existing permissive policies.
DROP POLICY IF EXISTS fayda_audio_file_guard_anon_select ON storage.objects;
CREATE POLICY fayda_audio_file_guard_anon_select ON storage.objects AS RESTRICTIVE FOR SELECT TO anon
 USING(bucket_id<>'fayda-audio-v41' OR EXISTS(SELECT 1 FROM public.fayda_audio a WHERE a.id::text||'.mp3'=name AND a.status='published' AND a.rights_confirmed));
DROP POLICY IF EXISTS fayda_audio_file_guard_auth_select ON storage.objects;
CREATE POLICY fayda_audio_file_guard_auth_select ON storage.objects AS RESTRICTIVE FOR SELECT TO authenticated
 USING(bucket_id<>'fayda-audio-v41' OR (SELECT public.fayda_is_admin()) OR EXISTS(SELECT 1 FROM public.fayda_audio a WHERE a.id::text||'.mp3'=name AND a.status='published' AND a.rights_confirmed));
DROP POLICY IF EXISTS fayda_audio_file_guard_anon_insert ON storage.objects;
CREATE POLICY fayda_audio_file_guard_anon_insert ON storage.objects AS RESTRICTIVE FOR INSERT TO anon
 WITH CHECK(bucket_id<>'fayda-audio-v41');
DROP POLICY IF EXISTS fayda_audio_file_guard_anon_delete ON storage.objects;
CREATE POLICY fayda_audio_file_guard_anon_delete ON storage.objects AS RESTRICTIVE FOR DELETE TO anon
 USING(bucket_id<>'fayda-audio-v41');
DROP POLICY IF EXISTS fayda_audio_file_guard_auth_insert ON storage.objects;
CREATE POLICY fayda_audio_file_guard_auth_insert ON storage.objects AS RESTRICTIVE FOR INSERT TO authenticated
 WITH CHECK(bucket_id<>'fayda-audio-v41' OR ((SELECT public.fayda_is_admin()) AND EXISTS(SELECT 1 FROM public.fayda_audio a WHERE a.id::text||'.mp3'=name AND a.status='draft')));
DROP POLICY IF EXISTS fayda_audio_file_guard_auth_delete ON storage.objects;
CREATE POLICY fayda_audio_file_guard_auth_delete ON storage.objects AS RESTRICTIVE FOR DELETE TO authenticated
 USING(bucket_id<>'fayda-audio-v41' OR ((SELECT public.fayda_is_admin()) AND EXISTS(SELECT 1 FROM public.fayda_audio a WHERE a.id::text||'.mp3'=name AND a.status='draft')));
DROP POLICY IF EXISTS fayda_audio_file_guard_update ON storage.objects;
CREATE POLICY fayda_audio_file_guard_update ON storage.objects AS RESTRICTIVE FOR UPDATE TO anon,authenticated
 USING(bucket_id<>'fayda-audio-v41') WITH CHECK(bucket_id<>'fayda-audio-v41');
COMMIT;
