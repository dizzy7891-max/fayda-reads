'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { BAYE_NIASS_COLLECTIONS } from '../../data/collections';
import AdminGuard from '../../components/AdminGuard';
import { 
  ChevronLeft, Plus, Trash2, 
  BookOpen, Wand2, Eye, Loader2, ShieldCheck, LogOut 
} from 'lucide-react';

interface DraftVerse {
  id: string;
  arabic_sadr: string;
  arabic_ajuz: string;
  phonetic_sadr: string;
  phonetic_ajuz: string;
  translation_fr: string;
  translation_en: string;
}

function PublishStudioContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editSlug = searchParams.get('edit');

  const [userRole, setUserRole] = useState<'admin' | 'contributor'>('contributor');
  const [authorName, setAuthorName] = useState('Cheikh Ibrahima Niass (RTA)');
  const [authorEmail, setAuthorEmail] = useState('');

  const [existingWorkId, setExistingWorkId] = useState<string | null>(null);
  const [isLoadingWork, setIsLoadingWork] = useState(!!editSlug);

  // Classement hiérarchique en 3 niveaux
  const [collectionId, setCollectionId] = useState('dawawin-as-sitt');
  const [subCollection, setSubCollection] = useState('');
  const [subSection, setSubSection] = useState('');

  // Métadonnées de l'œuvre
  const [titleAr, setTitleAr] = useState('');
  const [titlePhonetic, setTitlePhonetic] = useState('');
  const [titleFr, setTitleFr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [coverColor, setCoverColor] = useState('from-emerald-800 to-teal-950');

  const [verses, setVerses] = useState<DraftVerse[]>([
    {
      id: '1',
      arabic_sadr: '',
      arabic_ajuz: '',
      phonetic_sadr: '',
      phonetic_ajuz: '',
      translation_fr: '',
      translation_en: '',
    },
  ]);

  const [showBulkImport, setShowBulkImport] = useState(false);
    const jsonInputRef = useRef<HTMLInputElement>(null);

  // Charger un livre complet depuis un fichier .json
  const handleJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);

        // Remplissage automatique des métadonnées et du classement
        if (data.title_ar) setTitleAr(data.title_ar);
        if (data.title_phonetic) setTitlePhonetic(data.title_phonetic);
        if (data.title_fr) setTitleFr(data.title_fr);
        if (data.title_en) setTitleEn(data.title_en);
        if (data.author_name) setAuthorName(data.author_name);
        if (data.collection_id) setCollectionId(data.collection_id);
        if (data.sub_collection) setSubCollection(data.sub_collection);
        if (data.sub_section) setSubSection(data.sub_section);

        // Remplissage de tous les vers (Arabe, Phonétique, FR, EN)
        if (Array.isArray(data.verses) && data.verses.length > 0) {
          const importedVerses: DraftVerse[] = data.verses.map((v: Record<string, string>, index: number) => ({
            id: `${Date.now()}-${index}`,
            arabic_sadr: v.arabic_sadr || '',
            arabic_ajuz: v.arabic_ajuz || '',
            phonetic_sadr: v.phonetic_sadr || '',
            phonetic_ajuz: v.phonetic_ajuz || '',
            translation_fr: v.translation_fr || '',
            translation_en: v.translation_en || '',
          }));
          setVerses(importedVerses);
          setShowBulkImport(false);
          setErrorMsg(null);
        } else {
          setErrorMsg('Le fichier JSON ne contient aucun tableau "verses".');
        }
      } catch {
        setErrorMsg("Erreur : Le fichier sélectionné n'est pas un JSON valide.");
      }
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const [bulkArabicText, setBulkArabicText] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const role = (sessionStorage.getItem('fayda_user_role') as 'admin' | 'contributor') || 'contributor';
    const savedName = sessionStorage.getItem('fayda_user_name') || '';
    const savedEmail = sessionStorage.getItem('fayda_user_email') || '';

    setUserRole(role);
    setAuthorEmail(savedEmail);
    if (role === 'contributor' && savedName) {
      setAuthorName(savedName);
    }
  }, []);

  useEffect(() => {
    if (!editSlug) return;

    async function loadExistingWork() {
      const { data: workData } = await supabase
        .from('works')
        .select('*')
        .eq('slug', editSlug)
        .single();

      if (workData) {
        setExistingWorkId(workData.id);
        setTitleAr(workData.title_ar || '');
        setTitlePhonetic(workData.title_phonetic || '');
        setTitleFr(workData.title_fr || '');
        setTitleEn(workData.title_en || '');
        if (workData.author_name) setAuthorName(workData.author_name);
        if (workData.collection_id) setCollectionId(workData.collection_id);
        if (workData.sub_collection) setSubCollection(workData.sub_collection);
        if (workData.sub_section) setSubSection(workData.sub_section);
        setCoverColor(workData.cover_color || 'from-emerald-800 to-teal-950');

        const { data: versesData } = await supabase
          .from('verses')
          .select('*')
          .eq('work_id', workData.id)
          .order('verse_number', { ascending: true });

        if (versesData && versesData.length > 0) {
          setVerses(
            versesData.map((v) => ({
              id: v.id,
              arabic_sadr: v.arabic_sadr || '',
              arabic_ajuz: v.arabic_ajuz || '',
              phonetic_sadr: v.phonetic_sadr || '',
              phonetic_ajuz: v.phonetic_ajuz || '',
              translation_fr: v.translation_fr || '',
              translation_en: v.translation_en || '',
            }))
          );
        }
      }
      setIsLoadingWork(false);
    }

    loadExistingWork();
  }, [editSlug]);

  const handleLogout = () => {
    sessionStorage.removeItem('fayda_user_role');
    sessionStorage.removeItem('fayda_admin_auth');
    sessionStorage.removeItem('fayda_user_email');
    sessionStorage.removeItem('fayda_user_name');
    window.location.reload();
  };

  const addVerse = () => {
    setVerses([
      ...verses,
      {
        id: Date.now().toString(),
        arabic_sadr: '',
        arabic_ajuz: '',
        phonetic_sadr: '',
        phonetic_ajuz: '',
        translation_fr: '',
        translation_en: '',
      },
    ]);
  };

  const removeVerse = (id: string) => {
    if (verses.length === 1) return;
    setVerses(verses.filter((v) => v.id !== id));
  };

  const updateVerse = (id: string, field: keyof DraftVerse, value: string) => {
    setVerses(verses.map((v) => (v.id === id ? { ...v, [field]: value } : v)));
  };

  const handleBulkParse = () => {
    const cleanText = bulkArabicText
      .replace(/^Livre\s*:.*$/gm, '')
      .replace(/^=+$/gm, '')
      .replace(/^و قال أيضًا.*$/gm, '')
      .trim();

    if (!cleanText) return;

    let parsedVerses: DraftVerse[] = [];

    if (cleanText.includes('*')) {
      const lines = cleanText.split('\n').map((l) => l.trim()).filter(Boolean);
      parsedVerses = lines.map((line, index) => {
        const parts = line.split('*');
        return {
          id: `${Date.now()}-${index}`,
          arabic_sadr: parts[0]?.trim() || '',
          arabic_ajuz: parts[1]?.trim() || '',
          phonetic_sadr: '',
          phonetic_ajuz: '',
          translation_fr: '',
          translation_en: '',
        };
      });
    } else {
      const blocks = cleanText.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
      parsedVerses = blocks.map((block, index) => {
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        return {
          id: `${Date.now()}-${index}`,
          arabic_sadr: lines[0] || '',
          arabic_ajuz: lines[1] || '',
          phonetic_sadr: '',
          phonetic_ajuz: '',
          translation_fr: '',
          translation_en: '',
        };
      });
    }

    if (parsedVerses.length > 0) {
      setVerses(parsedVerses);
      setShowBulkImport(false);
      setBulkArabicText('');
    }
  };

  const handleGenerateWithAI = async () => {
    const validVerses = verses.filter((v) => v.arabic_sadr.trim().length > 0);
    if (validVerses.length === 0) {
      setErrorMsg('Saisis ou importe au moins un vers en arabe avant de lancer l’IA.');
      return;
    }

    setIsGeneratingAI(true);
    setErrorMsg(null);

    try {
      const batchSize = 10;
      let updatedVerses = [...verses];

      for (let i = 0; i < validVerses.length; i += batchSize) {
        const batch = validVerses.slice(i, i + batchSize);

        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ verses: batch }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Erreur serveur');

        updatedVerses = updatedVerses.map((v) => {
          const found = data.verses.find((aiV: DraftVerse) => aiV.id === v.id);
          return found ? { ...v, ...found } : v;
        });
        setVerses(updatedVerses);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la génération IA.');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const createSlug = (text: string) => {
    return (
      text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '') +
      '-' +
      Math.floor(100 + Math.random() * 900)
    );
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!titleAr.trim() || !titlePhonetic.trim()) {
      setErrorMsg('Merci de renseigner au moins le titre en arabe et en phonétique.');
      return;
    }

    const validVerses = verses.filter((v) => v.arabic_sadr.trim().length > 0);
    if (validVerses.length === 0) {
      setErrorMsg('Ajoute au moins un vers en arabe avant de publier.');
      return;
    }

    setIsPublishing(true);
    const isAdminUser = userRole === 'admin';
    const finalCollectionId = isAdminUser ? collectionId : 'condisciples';

    try {
      if (existingWorkId && editSlug) {
        const { error: updateWorkError } = await supabase
          .from('works')
          .update({
            title_ar: titleAr.trim(),
            title_phonetic: titlePhonetic.trim(),
            title_fr: titleFr.trim() || titlePhonetic.trim(),
            title_en: titleEn.trim() || titlePhonetic.trim(),
            author_name: authorName.trim() || 'Cheikh Ibrahima Niass (RTA)',
            collection_id: finalCollectionId,
            sub_collection: isAdminUser ? (subCollection || null) : null,
            sub_section: isAdminUser ? (subSection || null) : null,
            cover_color: coverColor,
          })
          .eq('id', existingWorkId);

        if (updateWorkError) throw updateWorkError;

        await supabase.from('verses').delete().eq('work_id', existingWorkId);

        const versesToInsert = validVerses.map((v, index) => ({
          work_id: existingWorkId,
          verse_number: index + 1,
          arabic_sadr: v.arabic_sadr.trim(),
          arabic_ajuz: v.arabic_ajuz.trim() || null,
          phonetic_sadr: v.phonetic_sadr.trim() || null,
          phonetic_ajuz: v.phonetic_ajuz.trim() || null,
          translation_fr: v.translation_fr.trim() || null,
          translation_en: v.translation_en.trim() || null,
          is_verified: isAdminUser,
        }));

        const { error: insertVersesError } = await supabase.from('verses').insert(versesToInsert);
        if (insertVersesError) throw insertVersesError;

        router.push(`/read/${editSlug}`);
        router.refresh();
      } else {
        const slug = createSlug(titlePhonetic);

        const { data: workData, error: workError } = await supabase
          .from('works')
          .insert([
            {
              slug,
              title_ar: titleAr.trim(),
              title_phonetic: titlePhonetic.trim(),
              title_fr: titleFr.trim() || titlePhonetic.trim(),
              title_en: titleEn.trim() || titlePhonetic.trim(),
              author_name: authorName.trim() || 'Condisciple',
              author_email: authorEmail || null,
              collection_id: finalCollectionId,
              sub_collection: isAdminUser ? (subCollection || null) : null,
              sub_section: isAdminUser ? (subSection || null) : null,
              cover_color: coverColor,
              is_approved: true,
            },
          ])
          .select()
          .single();

        if (workError) throw workError;

        const versesToInsert = validVerses.map((v, index) => ({
          work_id: workData.id,
          verse_number: index + 1,
          arabic_sadr: v.arabic_sadr.trim(),
          arabic_ajuz: v.arabic_ajuz.trim() || null,
          phonetic_sadr: v.phonetic_sadr.trim() || null,
          phonetic_ajuz: v.phonetic_ajuz.trim() || null,
          translation_fr: v.translation_fr.trim() || null,
          translation_en: v.translation_en.trim() || null,
          is_verified: isAdminUser,
        }));

        const { error: versesError } = await supabase.from('verses').insert(versesToInsert);
        if (versesError) throw versesError;

        router.push(`/read/${slug}`);
        router.refresh();
      }
    } catch (err: unknown) {
      console.error(err);
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setIsPublishing(false);
    }
  };

  if (isLoadingWork) {
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-800" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#2C2416]">
      {/* HEADER */}
      <header className="sticky top-0 z-30 bg-[#FAF6EE]/90 backdrop-blur-md border-b border-[#E6DEC8] px-4 py-3.5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <Link
            href={editSlug ? `/read/${editSlug}` : '/'}
            className="flex items-center gap-1.5 text-sm font-medium opacity-80 hover:opacity-100"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>{editSlug ? 'Retour au lecteur' : 'Bibliothèque'}</span>
          </Link>

          <div className="flex items-center gap-2">
            {userRole === 'admin' && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 bg-amber-600/15 text-amber-900 hover:bg-amber-600/25 border border-amber-600/30 text-xs font-bold px-3.5 py-2 rounded-full transition"
              >
                <ShieldCheck className="w-4 h-4 text-amber-700" />
                <span>Espace Admin (Révisions)</span>
              </Link>
            )}

            <button
              onClick={handleLogout}
              className="p-2 rounded-full opacity-60 hover:opacity-100 hover:bg-black/5"
              title="Changer de compte"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              onClick={handlePublish}
              disabled={isPublishing}
              className="inline-flex items-center gap-2 bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-full transition shadow-xs"
            >
              {isPublishing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isPublishing
                ? 'Publication...'
                : editSlug
                ? 'Enregistrer'
                : "Publier l'œuvre"}
            </button>
          </div>
        </div>
      </header>

      {errorMsg && (
        <div className="max-w-6xl mx-auto px-4 pt-4">
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-sm">
            {errorMsg}
          </div>
        </div>
      )}

      {/* CONTENU PRINCIPAL */}
      <main className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#E6DEC8] rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-base flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-700" />
                1. Informations & Classement
              </h2>
              <div className="flex items-center gap-1.5">
                {[
                  'from-emerald-800 to-teal-950',
                  'from-amber-700 to-stone-900',
                  'from-sky-800 to-slate-900',
                  'from-teal-800 to-neutral-900',
                ].map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setCoverColor(color)}
                    className={`w-5 h-5 rounded-full bg-gradient-to-br ${color} ${
                      coverColor === color ? 'ring-2 ring-offset-2 ring-emerald-700' : 'opacity-60'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* SÉLECTEUR HIÉRARCHIQUE EN 3 NIVEAUX */}
            {userRole === 'admin' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#FAF6EE] p-3.5 rounded-xl border border-[#E6DEC8]">
                <div>
                  <label className="block text-[10px] font-bold uppercase opacity-60 mb-1">1. Grande Compilation</label>
                  <select
                    value={collectionId}
                    onChange={(e) => {
                      setCollectionId(e.target.value);
                      setSubCollection('');
                      setSubSection('');
                    }}
                    className="w-full text-xs font-semibold bg-white border border-[#E6DEC8] rounded-lg px-2.5 py-2 outline-none"
                  >
                    {BAYE_NIASS_COLLECTIONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.number}. {c.title_phonetic}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase opacity-60 mb-1">2. Recueil / Ouvrage</label>
                  <select
                    value={subCollection}
                    onChange={(e) => {
                      setSubCollection(e.target.value);
                      setSubSection('');
                    }}
                    className="w-full text-xs font-semibold bg-white border border-[#E6DEC8] rounded-lg px-2.5 py-2 outline-none"
                  >
                    <option value="">-- Choisir --</option>
                    {BAYE_NIASS_COLLECTIONS.find((c) => c.id === collectionId)?.items.map((item) => (
                      <option key={item.title_phonetic} value={item.title_phonetic}>
                        {item.title_phonetic}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase opacity-60 mb-1">3. Rime / Sous-section</label>
                  <select
                    value={subSection}
                    onChange={(e) => setSubSection(e.target.value)}
                    className="w-full text-xs font-semibold bg-white border border-[#E6DEC8] rounded-lg px-2.5 py-2 outline-none"
                  >
                    <option value="">-- Choisir --</option>
                    {BAYE_NIASS_COLLECTIONS.find((c) => c.id === collectionId)
                      ?.items.find((i) => i.title_phonetic === subCollection)
                      ?.sub_sections.map((sec) => (
                        <option key={sec} value={sec}>
                          {sec}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase opacity-60 mb-1">Auteur de l'écrit *</label>
              <input
                type="text"
                placeholder="ex: Cheikh Ibrahima Niass (RTA) ou ton nom"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full rounded-xl border border-[#E6DEC8] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase opacity-60 mb-1">Titre en Arabe *</label>
                <input
                  dir="rtl"
                  type="text"
                  placeholder="مثال: رُوحُ الأَدَب"
                  value={titleAr}
                  onChange={(e) => setTitleAr(e.target.value)}
                  className="w-full font-arabic text-lg rounded-xl border border-[#E6DEC8] px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase opacity-60 mb-1">Titre Phonétique *</label>
                <input
                  type="text"
                  placeholder="ex: Rūḥ al-Adab"
                  value={titlePhonetic}
                  onChange={(e) => setTitlePhonetic(e.target.value)}
                  className="w-full rounded-xl border border-[#E6DEC8] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase opacity-60 mb-1">Titre Français</label>
                <input
                  type="text"
                  placeholder="ex: L'Esprit de la Bonne Éducation"
                  value={titleFr}
                  onChange={(e) => setTitleFr(e.target.value)}
                  className="w-full rounded-xl border border-[#E6DEC8] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase opacity-60 mb-1">Titre Anglais</label>
                <input
                  type="text"
                  placeholder="ex: The Spirit of Good Morals"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  className="w-full rounded-xl border border-[#E6DEC8] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
            </div>
          </section>

          {/* Importation rapide */}
          <section className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-950">
                <Wand2 className="w-4 h-4 text-amber-700" />
                <span className="text-xs font-bold">Gain de temps : Importer tout un poème arabe d'un coup</span>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkImport(!showBulkImport)}
                className="text-xs font-bold text-amber-800 underline"
              >
                {showBulkImport ? 'Fermer' : 'Ouvrir l’importateur'}
              </button>
            </div>

            {showBulkImport && (
              <div className="mt-3 space-y-3">
                <p className="text-xs text-amber-900/80">
                  Colle ton texte arabe (format 2 lignes par vers ou séparé par <strong>*</strong>) :
                </p>
                <textarea
                  dir="rtl"
                  rows={4}
                  placeholder="يَا سَائِلِي عَنْ مَنْهَجِ الأَحْبَابِ..."
                  value={bulkArabicText}
                  onChange={(e) => setBulkArabicText(e.target.value)}
                  className="w-full font-arabic text-lg rounded-xl bg-white border border-amber-300 p-3 outline-none"
                />
                <button
                  type="button"
                  onClick={handleBulkParse}
                  className="bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
                >
                  Découper automatiquement en vers
                </button>
                <div className="flex flex-wrap items-center gap-3">
  <input
    type="file"
    accept=".json"
    ref={jsonInputRef}
    onChange={handleJsonUpload}
    className="hidden"
  />

  <button
    type="button"
    onClick={() => jsonInputRef.current?.click()}
    className="border-2 border-amber-700 text-amber-800 hover:bg-amber-700 hover:text-white text-xs font-bold px-4 py-2 rounded-full transition"
  >
    Charger fichier JSON
  </button>

  <button
    type="button"
    onClick={handleBulkParse}
    className="bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold px-4 py-2 rounded-full transition"
  >
    Découper automatiquement en vers
  </button>
</div>

              </div>
            )}
          </section>

          {/* Barre d'actions des vers + BOUTON IA */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-base">2. Contenu ({verses.length} vers)</h2>
              
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleGenerateWithAI}
                  disabled={isGeneratingAI}
                  className="inline-flex items-center gap-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white px-3.5 py-1.5 rounded-full transition shadow-xs"
                >
                  {isGeneratingAI ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5" />
                  )}
                  {isGeneratingAI ? 'Transcription & Traduction...' : '✨ Générer Phonétique & Traductions (IA)'}
                </button>

                <button
                  type="button"
                  onClick={addVerse}
                  className="inline-flex items-center gap-1 text-xs font-bold bg-emerald-800/10 text-emerald-900 hover:bg-emerald-800/20 px-3 py-1.5 rounded-full transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter un vers
                </button>
              </div>
            </div>

            {verses.map((verse, idx) => (
              <div key={verse.id} className="bg-white border border-[#E6DEC8] rounded-2xl p-4 space-y-3 shadow-xs">
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <span className="text-xs font-bold text-emerald-800">Vers n°{idx + 1}</span>
                  {verses.length > 1 && (
                    <button onClick={() => removeVerse(verse.id)} className="text-red-500 opacity-60 hover:opacity-100">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" dir="rtl">
                  <input
                    type="text"
                    placeholder="الشطر الأول (1er hémistiche)"
                    value={verse.arabic_sadr}
                    onChange={(e) => updateVerse(verse.id, 'arabic_sadr', e.target.value)}
                    className="font-arabic text-lg rounded-xl border border-[#E6DEC8] px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                  <input
                    type="text"
                    placeholder="الشطر الثاني (2e hémistiche)"
                    value={verse.arabic_ajuz}
                    onChange={(e) => updateVerse(verse.id, 'arabic_ajuz', e.target.value)}
                    className="font-arabic text-lg rounded-xl border border-[#E6DEC8] px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Phonétique 1"
                    value={verse.phonetic_sadr}
                    onChange={(e) => updateVerse(verse.id, 'phonetic_sadr', e.target.value)}
                    className="rounded-xl border border-[#E6DEC8] px-3 py-2 text-xs italic outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <input
                    type="text"
                    placeholder="Phonétique 2"
                    value={verse.phonetic_ajuz}
                    onChange={(e) => updateVerse(verse.id, 'phonetic_ajuz', e.target.value)}
                    className="rounded-xl border border-[#E6DEC8] px-3 py-2 text-xs italic outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <textarea
                    rows={2}
                    placeholder="Traduction Française..."
                    value={verse.translation_fr}
                    onChange={(e) => updateVerse(verse.id, 'translation_fr', e.target.value)}
                    className="rounded-xl border border-[#E6DEC8] px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-sky-600"
                  />
                  <textarea
                    rows={2}
                    placeholder="English Translation..."
                    value={verse.translation_en}
                    onChange={(e) => updateVerse(verse.id, 'translation_en', e.target.value)}
                    className="rounded-xl border border-[#E6DEC8] px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>
              </div>
            ))}
          </section>
        </div>

        {/* COLONNE DROITE : APERÇU EN DIRECT */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider opacity-60">
              <Eye className="w-4 h-4" /> Aperçu en direct du lecteur
            </div>

            <div className="bg-[#FFFDF9] border border-[#E6DEC8] rounded-2xl p-5 shadow-sm space-y-5">
              <div className="text-center border-b border-[#E6DEC8] pb-4">
                <p dir="rtl" className="font-arabic text-2xl font-bold text-emerald-900">
                  {titleAr || 'عُنْوَانُ القَصِيدَة'}
                </p>
                <h3 className="font-bold text-base mt-1">{titlePhonetic || 'Titre Phonétique'}</h3>
                <p className="text-xs opacity-60">
                  {titleFr || 'Titre Français'} • {titleEn || 'English Title'}
                </p>
                {(subCollection || subSection) && (
                  <p className="text-[11px] font-semibold text-amber-800 mt-1">
                    {subCollection} {subSection && `• ${subSection}`}
                  </p>
                )}
              </div>

              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                {verses.map((v, i) => (
                  <div key={v.id} className="p-3.5 rounded-xl bg-[#FAF6EE] border border-[#E6DEC8]/70 space-y-2">
                    <span className="inline-block text-[10px] font-bold bg-emerald-800/15 text-emerald-900 px-2 py-0.5 rounded-full">
                      Vers {i + 1}
                    </span>
                    <div dir="rtl" className="font-arabic text-xl font-bold text-right leading-loose">
                      <p>{v.arabic_sadr || '...'}</p>
                      {v.arabic_ajuz && <p className="text-left">{v.arabic_ajuz}</p>}
                    </div>
                    {(v.phonetic_sadr || v.phonetic_ajuz) && (
                      <p className="text-xs italic opacity-80 border-l-2 border-amber-500 pl-2">
                        {v.phonetic_sadr} {v.phonetic_ajuz && `/ ${v.phonetic_ajuz}`}
                      </p>
                    )}
                    {v.translation_fr && (
                      <p className="text-xs opacity-90">
                        <strong className="text-sky-800">FR:</strong> {v.translation_fr}
                      </p>
                    )}
                    {v.translation_en && (
                      <p className="text-xs opacity-90">
                        <strong className="text-sky-800">EN:</strong> {v.translation_en}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function PublishPage() {
  return (
    <AdminGuard requireAdminOnly={false}>
      <Suspense fallback={<div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center"><Loader2 className="w-7 h-7 animate-spin text-emerald-800" /></div>}>
        <PublishStudioContent />
      </Suspense>
    </AdminGuard>
  );
}
