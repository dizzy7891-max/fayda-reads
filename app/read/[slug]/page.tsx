'use client';

import React, { useState, useEffect, use, Suspense } from 'react';
import Link from 'next/link';
import { supabase } from '../../../lib/supabase';
import { 
  BookOpen, Moon, Sun, Type, Edit3, CheckCircle2, 
  Share2, ChevronLeft, MessageSquare, X, Send, Sparkles, Globe, Loader2, Wand2, Minus, Plus, RotateCcw 
} from 'lucide-react';

interface Verse {
  id: string;
  verse_number: number;
  arabic_sadr: string;
  arabic_ajuz: string | null;
  phonetic_sadr: string | null;
  phonetic_ajuz: string | null;
  translation_fr: string | null;
  translation_en: string | null;
  is_verified: boolean;
}

interface Work {
  id: string;
  slug: string;
  title_ar: string;
  title_phonetic: string;
  title_fr: string;
  title_en: string;
  author_name?: string;
}

interface CommentItem {
  id: string;
  author_name: string;
  content: string;
  created_at: string;
}

const ARABIC_SCALES = [
  { label: 'XS', class: 'text-xl md:text-2xl' },
  { label: 'S', class: 'text-2xl md:text-3xl' },
  { label: 'M', class: 'text-3xl md:text-4xl' },
  { label: 'L', class: 'text-4xl md:text-5xl' },
  { label: 'XL', class: 'text-5xl md:text-6xl' },
];

const TEXT_SCALES = [
  { label: 'XS', class: 'text-xs' },
  { label: 'S', class: 'text-sm' },
  { label: 'M', class: 'text-base' },
  { label: 'L', class: 'text-lg' },
  { label: 'XL', class: 'text-xl' },
];

function ReaderContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);

  const [work, setWork] = useState<Work | null>(null);
  const [verses, setVerses] = useState<Verse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // Contrôles d'affichage
  const [showArabic, setShowArabic] = useState(true);
  const [showPhonetic, setShowPhonetic] = useState(true);
  const [translationLang, setTranslationLang] = useState<'fr' | 'en' | 'none'>('fr');
  const [theme, setTheme] = useState<'light' | 'sepia' | 'dark'>('sepia');

  // Tailles indépendantes
  const [showFontMenu, setShowFontMenu] = useState(false);
  const [arabicScale, setArabicScale] = useState(2);
  const [phoneticScale, setPhoneticScale] = useState(2);
  const [translationScale, setTranslationScale] = useState(2);

  // Modale d'édition / suggestion d'un vers
  const [editingVerse, setEditingVerse] = useState<Verse | null>(null);
  const [editPhoneticSadr, setEditPhoneticSadr] = useState('');
  const [editPhoneticAjuz, setEditPhoneticAjuz] = useState('');
  const [editTranslationFr, setEditTranslationFr] = useState('');
  const [editTranslationEn, setEditTranslationEn] = useState('');
  const [suggesterName, setSuggesterName] = useState('');
  const [isGeneratingSingle, setIsGeneratingSingle] = useState(false);
  const [isSavingVerse, setIsSavingVerse] = useState(false);

  // Tiroir Commentaires
  const [activeCommentVerse, setActiveCommentVerse] = useState<Verse | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [newComment, setNewComment] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    setIsAdmin(
      sessionStorage.getItem('fayda_user_role') === 'admin' ||
        sessionStorage.getItem('fayda_admin_auth') === 'true'
    );
  }, []);

  useEffect(() => {
    async function loadWorkAndVerses() {
      const { data: workData } = await supabase
        .from('works')
        .select('*')
        .eq('slug', slug)
        .single();

      if (workData) {
        setWork(workData);
        const { data: versesData } = await supabase
          .from('verses')
          .select('*')
          .eq('work_id', workData.id)
          .order('verse_number', { ascending: true });

        if (versesData) setVerses(versesData);
      }
      setIsLoading(false);
    }
    loadWorkAndVerses();
  }, [slug]);

  // Sauvegarder automatiquement cette œuvre comme "Dernière lecture"
  useEffect(() => {
    if (!work) return;
    const lastReadPayload = {
      slug: work.slug,
      title_ar: work.title_ar,
      title_phonetic: work.title_phonetic,
      title_fr: work.title_fr,
      total_verses: verses.length,
      updated_at: new Date().toISOString(),
    };
    localStorage.setItem('fayda_last_read', JSON.stringify(lastReadPayload));
  }, [work, verses.length]);

  const openCommentsDrawer = async (verse: Verse) => {
    setActiveCommentVerse(verse);
    setComments([]);
    const { data } = await supabase
      .from('verse_comments')
      .select('*')
      .eq('verse_id', verse.id)
      .order('created_at', { ascending: false });

    if (data) setComments(data);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCommentVerse || !newComment.trim()) return;

    const name = authorName.trim() || 'Condisciple';
    const { data, error } = await supabase
      .from('verse_comments')
      .insert([{ verse_id: activeCommentVerse.id, author_name: name, content: newComment.trim() }])
      .select()
      .single();

    if (!error && data) {
      setComments([data, ...comments]);
      setNewComment('');
      showToast('Réflexion publiée !');
    }
  };

  const getVerseTranslation = (verse: Verse) => {
    if (translationLang === 'en') {
      return verse.translation_en || 'English translation coming soon...';
    }
    return verse.translation_fr || 'Traduction française à venir...';
  };

  const openEditModal = (verse: Verse) => {
    setEditingVerse(verse);
    setEditPhoneticSadr(verse.phonetic_sadr || '');
    setEditPhoneticAjuz(verse.phonetic_ajuz || '');
    setEditTranslationFr(verse.translation_fr || '');
    setEditTranslationEn(verse.translation_en || '');
  };

  const handleAIFillSingleVerse = async () => {
    if (!editingVerse) return;
    setIsGeneratingSingle(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          verses: [
            {
              id: editingVerse.id,
              arabic_sadr: editingVerse.arabic_sadr,
              arabic_ajuz: editingVerse.arabic_ajuz || '',
            },
          ],
        }),
      });
      const data = await res.json();
      if (res.ok && data.verses?.[0]) {
        const aiVerse = data.verses[0];
        setEditPhoneticSadr(aiVerse.phonetic_sadr || '');
        setEditPhoneticAjuz(aiVerse.phonetic_ajuz || '');
        setEditTranslationFr(aiVerse.translation_fr || '');
        setEditTranslationEn(aiVerse.translation_en || '');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingSingle(false);
    }
  };

  const handleSaveVerseUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVerse) return;
    setIsSavingVerse(true);

    if (isAdmin) {
      const updatedFields = {
        phonetic_sadr: editPhoneticSadr.trim() || null,
        phonetic_ajuz: editPhoneticAjuz.trim() || null,
        translation_fr: editTranslationFr.trim() || null,
        translation_en: editTranslationEn.trim() || null,
        is_verified: true,
      };

      const { error } = await supabase
        .from('verses')
        .update(updatedFields)
        .eq('id', editingVerse.id);

      if (!error) {
        setVerses(verses.map((v) => (v.id === editingVerse.id ? { ...v, ...updatedFields } : v)));
        setEditingVerse(null);
        showToast('Vers mis à jour directement (Admin) !');
      }
    } else {
      const { error } = await supabase.from('verse_revisions').insert([
        {
          verse_id: editingVerse.id,
          author_name: suggesterName.trim() || 'Condisciple',
          proposed_phonetic_sadr: editPhoneticSadr.trim() || null,
          proposed_phonetic_ajuz: editPhoneticAjuz.trim() || null,
          proposed_translation_fr: editTranslationFr.trim() || null,
          proposed_translation_en: editTranslationEn.trim() || null,
          status: 'pending',
        },
      ]);

      if (!error) {
        setEditingVerse(null);
        setSuggesterName('');
        showToast('JazakAllah ! Ta proposition a été envoyée aux réviseurs pour validation.');
      }
    }

    setIsSavingVerse(false);
  };

  const handleShareVerse = (verse: Verse) => {
    if (!work) return;
    const translation = getVerseTranslation(verse);
    const workTitle = translationLang === 'en' ? work.title_en : work.title_fr;
    const shareText = `${verse.arabic_sadr} ${verse.arabic_ajuz || ''}\n\n« ${translation} »\n— ${work.author_name || 'Cheikh Ibrahima Niass'} (${work.title_phonetic} - ${workTitle}, v.${verse.verse_number})`;
    navigator.clipboard.writeText(shareText);
    showToast('Vers copié ! Prêt à partager sur WhatsApp.');
  };

  const resetFontSizes = () => {
    setArabicScale(2);
    setPhoneticScale(2);
    setTranslationScale(2);
  };

  const themeStyles = {
    light: 'bg-slate-50 text-slate-900',
    sepia: 'bg-[#FAF6EE] text-[#2C2416]',
    dark: 'bg-slate-950 text-slate-100',
  };

  const cardStyles = {
    light: 'bg-white border-slate-200/80 shadow-xs',
    sepia: 'bg-[#FFFDF9] border-[#E6DEC8] shadow-xs',
    dark: 'bg-slate-900/90 border-slate-800',
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-800" />
      </div>
    );
  }

  if (!work) {
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex flex-col items-center justify-center gap-3">
        <p className="font-bold">Œuvre introuvable.</p>
        <Link href="/" className="text-sm text-emerald-800 underline">Retour à la bibliothèque</Link>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${themeStyles[theme]}`}>
      {/* HEADER */}
      <header className={`sticky top-0 z-30 backdrop-blur-md border-b px-4 py-3 ${
        theme === 'dark' ? 'bg-slate-950/85 border-slate-800' : 
        theme === 'sepia' ? 'bg-[#FAF6EE]/90 border-[#E6DEC8]' : 'bg-white/85 border-slate-200'
      }`}>
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-1.5 text-sm font-medium opacity-80 hover:opacity-100">
            <ChevronLeft className="w-5 h-5" />
            <span>Bibliothèque</span>
          </Link>

          <div className="text-center">
            <h1 className="font-bold text-base md:text-lg tracking-tight">{work.title_phonetic}</h1>
            <p className="text-xs opacity-70">{translationLang === 'en' ? work.title_en : work.title_fr}</p>
          </div>

          <div className="flex items-center gap-1 bg-black/5 dark:bg-white/10 p-1 rounded-full">
            <button onClick={() => setTheme('light')} className={`p-1.5 rounded-full ${theme === 'light' ? 'bg-white text-slate-900 shadow-xs' : 'opacity-60'}`}>
              <Sun className="w-4 h-4" />
            </button>
            <button onClick={() => setTheme('sepia')} className={`p-1.5 rounded-full ${theme === 'sepia' ? 'bg-[#E6DEC8] text-[#2C2416] shadow-xs' : 'opacity-60'}`}>
              <BookOpen className="w-4 h-4" />
            </button>
            <button onClick={() => setTheme('dark')} className={`p-1.5 rounded-full ${theme === 'dark' ? 'bg-slate-800 text-amber-400 shadow-xs' : 'opacity-60'}`}>
              <Moon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* BARRE MULTILINGUE + RÉGLAGE DES TAILLES */}
        <div className="max-w-3xl mx-auto mt-3 pt-2.5 border-t border-current/10 flex flex-wrap items-center justify-between gap-2 relative">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setShowArabic(!showArabic)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition border ${
                showArabic ? 'bg-emerald-700 text-white border-emerald-700' : 'border-current/20 opacity-60'
              }`}
            >
              العربية Arabe
            </button>
            <button
              onClick={() => setShowPhonetic(!showPhonetic)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition border ${
                showPhonetic ? 'bg-amber-600 text-white border-amber-600' : 'border-current/20 opacity-60'
              }`}
            >
              Phonétique
            </button>
            <div className="inline-flex items-center rounded-full border border-current/20 p-0.5 bg-black/5 dark:bg-white/5">
              <Globe className="w-3.5 h-3.5 mx-1.5 opacity-60" />
              <button
                onClick={() => setTranslationLang(translationLang === 'fr' ? 'none' : 'fr')}
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold transition ${
                  translationLang === 'fr' ? 'bg-sky-700 text-white' : 'opacity-60 hover:opacity-100'
                }`}
              >
                FR
              </button>
              <button
                onClick={() => setTranslationLang(translationLang === 'en' ? 'none' : 'en')}
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold transition ${
                  translationLang === 'en' ? 'bg-sky-700 text-white' : 'opacity-60 hover:opacity-100'
                }`}
              >
                EN
              </button>
            </div>

            {isAdmin && (
              <Link
                href={`/publish?edit=${work.slug}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-600/15 text-amber-800 dark:text-amber-300 hover:bg-amber-600/25 transition"
              >
                <Edit3 className="w-3 h-3" />
                <span>Éditer tout</span>
              </Link>
            )}
          </div>

          {/* MENU TAILLE DE TEXTE INDÉPENDANTE */}
          <div className="relative">
            <button
              onClick={() => setShowFontMenu(!showFontMenu)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition ${
                showFontMenu
                  ? 'bg-emerald-800 text-white border-emerald-800'
                  : 'border-current/20 hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              <span>Tailles</span>
            </button>

            {showFontMenu && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xl border border-slate-200 dark:border-slate-800 p-4 z-50 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider opacity-60">Taille des textes</span>
                  <button
                    onClick={resetFontSizes}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" /> Défaut
                  </button>
                </div>

                {/* Arabe */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">العربية Arabe</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setArabicScale(Math.max(0, arabicScale - 1))}
                      disabled={arabicScale === 0}
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-30"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold">{ARABIC_SCALES[arabicScale].label}</span>
                    <button
                      onClick={() => setArabicScale(Math.min(ARABIC_SCALES.length - 1, arabicScale + 1))}
                      disabled={arabicScale === ARABIC_SCALES.length - 1}
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-30"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Phonétique */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">Phonétique</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPhoneticScale(Math.max(0, phoneticScale - 1))}
                      disabled={phoneticScale === 0}
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-30"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold">{TEXT_SCALES[phoneticScale].label}</span>
                    <button
                      onClick={() => setPhoneticScale(Math.min(TEXT_SCALES.length - 1, phoneticScale + 1))}
                      disabled={phoneticScale === TEXT_SCALES.length - 1}
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-30"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Traduction */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-sky-700 dark:text-sky-400">Traduction (FR/EN)</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setTranslationScale(Math.max(0, translationScale - 1))}
                      disabled={translationScale === 0}
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-30"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold">{TEXT_SCALES[translationScale].label}</span>
                    <button
                      onClick={() => setTranslationScale(Math.min(TEXT_SCALES.length - 1, translationScale + 1))}
                      disabled={translationScale === TEXT_SCALES.length - 1}
                      className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-30"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-800 text-white px-4 py-3 rounded-xl shadow-lg text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          {toastMessage}
        </div>
      )}

      {/* LISTE DES VERS */}
      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5" onClick={() => showFontMenu && setShowFontMenu(false)}>
        {verses.map((verse) => (
          <article key={verse.id} className={`rounded-2xl border p-5 transition-all ${cardStyles[theme]}`}>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-current/5">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-emerald-700/15 text-emerald-800 dark:text-emerald-400 text-xs font-bold flex items-center justify-center">
                  {verse.verse_number}
                </span>
                {verse.is_verified && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" /> Vérifié
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 opacity-70">
                <button onClick={() => openEditModal(verse)} className="hover:opacity-100 hover:text-amber-600 transition flex items-center gap-1 text-xs font-medium">
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Corriger</span>
                </button>
                <button onClick={() => openCommentsDrawer(verse)} className="hover:opacity-100 hover:text-emerald-700 transition flex items-center gap-1 text-xs font-medium">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Sharh</span>
                </button>
                <button onClick={() => handleShareVerse(verse)} className="hover:opacity-100 transition">
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {showArabic && (
              <div dir="rtl" className={`font-arabic leading-[2.3] text-right mb-4 transition-all ${ARABIC_SCALES[arabicScale].class}`}>
                {verse.arabic_ajuz ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-6">
                    <p className="font-bold">{verse.arabic_sadr}</p>
                    <p className="font-bold md:text-left">{verse.arabic_ajuz}</p>
                  </div>
                ) : (
                  <p className="font-bold">{verse.arabic_sadr}</p>
                )}
              </div>
            )}

            {showPhonetic && (verse.phonetic_sadr || verse.phonetic_ajuz) && (
              <div className={`mb-3 pl-3 border-l-2 border-amber-500/60 italic opacity-90 transition-all ${TEXT_SCALES[phoneticScale].class}`}>
                {verse.phonetic_sadr && <p>{verse.phonetic_sadr}</p>}
                {verse.phonetic_ajuz && <p>{verse.phonetic_ajuz}</p>}
              </div>
            )}

            {translationLang !== 'none' && (
              <div className={`pt-2 border-t border-current/5 opacity-85 leading-relaxed transition-all ${TEXT_SCALES[translationScale].class}`}>
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-700/10 text-sky-800 dark:text-sky-300 mr-2">
                  {translationLang}
                </span>
                <span>{getVerseTranslation(verse)}</span>
              </div>
            )}
          </article>
        ))}
      </main>

      {/* TIROIR COMMENTAIRES */}
      {activeCommentVerse && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200 dark:border-slate-800">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <h3 className="font-bold text-base">Méditations & Sharh • Vers {activeCommentVerse.verse_number}</h3>
              </div>
              <button onClick={() => setActiveCommentVerse(null)} className="p-1.5 rounded-lg opacity-60 hover:opacity-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-[#FAF6EE] dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
              <p dir="rtl" className="font-arabic text-xl text-right font-bold mb-1">
                {activeCommentVerse.arabic_sadr} {activeCommentVerse.arabic_ajuz}
              </p>
              <p className="text-xs opacity-75 italic">{getVerseTranslation(activeCommentVerse)}</p>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {comments.length === 0 ? (
                <p className="text-center text-sm opacity-60 py-8">
                  Aucune réflexion partagée sur ce vers pour le moment.
                </p>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 space-y-1.5">
                    <span className="font-bold text-xs text-emerald-800 dark:text-emerald-400">{c.author_name}</span>
                    <p className="text-sm leading-relaxed opacity-90">{c.content}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddComment} className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <input
                type="text"
                placeholder="Ton prénom (optionnel)"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Partager une explication..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
                />
                <button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white p-2.5 rounded-xl transition shrink-0">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODALE SUGGESTION / ÉDITION */}
      {editingVerse && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">
                {isAdmin ? `Modifier le vers n°${editingVerse.verse_number}` : `Suggérer une amélioration (v.${editingVerse.verse_number})`}
              </h3>
              <button onClick={() => setEditingVerse(null)} className="p-1 opacity-60 hover:opacity-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div dir="rtl" className="font-arabic text-2xl text-right bg-slate-100 dark:bg-slate-800 p-3 rounded-xl mb-3">
              {editingVerse.arabic_sadr} {editingVerse.arabic_ajuz && `— ${editingVerse.arabic_ajuz}`}
            </div>

            {isAdmin && (
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleAIFillSingleVerse}
                  disabled={isGeneratingSingle}
                  className="inline-flex items-center gap-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-2 rounded-full transition"
                >
                  {isGeneratingSingle ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                  {isGeneratingSingle ? 'Génération...' : '✨ Compléter avec l’IA'}
                </button>
              </div>
            )}

            <form onSubmit={handleSaveVerseUpdate} className="space-y-3">
              {!isAdmin && (
                <div>
                  <label className="block text-[11px] font-bold uppercase opacity-70 mb-1">Ton prénom (optionnel)</label>
                  <input
                    type="text"
                    placeholder="ex: Moussa Ndiaye"
                    value={suggesterName}
                    onChange={(e) => setSuggesterName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2.5 text-xs outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold uppercase opacity-70 mb-1">Phonétique 1</label>
                  <input type="text" value={editPhoneticSadr} onChange={(e) => setEditPhoneticSadr(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2.5 text-xs italic outline-none" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase opacity-70 mb-1">Phonétique 2</label>
                  <input type="text" value={editPhoneticAjuz} onChange={(e) => setEditPhoneticAjuz(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2.5 text-xs italic outline-none" />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase opacity-70 mb-1">Traduction Française</label>
                <textarea rows={2} value={editTranslationFr} onChange={(e) => setEditTranslationFr(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2.5 text-sm outline-none" />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase opacity-70 mb-1">Traduction Anglaise</label>
                <textarea rows={2} value={editTranslationEn} onChange={(e) => setEditTranslationEn(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-2.5 text-sm outline-none" />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingVerse(null)} className="px-4 py-2 rounded-xl text-sm opacity-70">Annuler</button>
                <button type="submit" disabled={isSavingVerse} className="px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-700 text-white">
                  {isSavingVerse ? 'Envoi...' : isAdmin ? 'Enregistrer' : 'Envoyer pour validation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReaderPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-emerald-800" />
        </div>
      }
    >
      <ReaderContent params={params} />
    </Suspense>
  );
}
