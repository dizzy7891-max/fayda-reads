'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import AdminGuard from '../../components/AdminGuard';
import { 
  ChevronLeft, Check, X, Loader2, ShieldCheck, 
  PlusCircle, Clock, CheckCircle2 
} from 'lucide-react';

interface RevisionItem {
  id: string;
  verse_id: string;
  author_name: string;
  proposed_phonetic_sadr: string | null;
  proposed_phonetic_ajuz: string | null;
  proposed_translation_fr: string | null;
  proposed_translation_en: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  verses: {
    verse_number: number;
    arabic_sadr: string;
    arabic_ajuz: string | null;
    phonetic_sadr: string | null;
    phonetic_ajuz: string | null;
    translation_fr: string | null;
    translation_en: string | null;
    works: {
      title_phonetic: string;
      slug: string;
    };
  };
}

function AdminDashboardContent() {
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    fetchPendingRevisions();
  }, []);

  async function fetchPendingRevisions() {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('verse_revisions')
      .select(`
        *,
        verses (
          verse_number,
          arabic_sadr,
          arabic_ajuz,
          phonetic_sadr,
          phonetic_ajuz,
          translation_fr,
          translation_en,
          works (
            title_phonetic,
            slug
          )
        )
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setRevisions(data as unknown as RevisionItem[]);
    }
    setIsLoading(false);
  }

  // Approuver et intégrer directement la correction dans le vers officiel
  const handleApprove = async (rev: RevisionItem) => {
    setProcessingId(rev.id);
    try {
      // 1. Mettre à jour le vers officiel dans 'verses'
      const { error: verseError } = await supabase
        .from('verses')
        .update({
          phonetic_sadr: rev.proposed_phonetic_sadr,
          phonetic_ajuz: rev.proposed_phonetic_ajuz,
          translation_fr: rev.proposed_translation_fr,
          translation_en: rev.proposed_translation_en,
          is_verified: true,
        })
        .eq('id', rev.verse_id);

      if (verseError) throw verseError;

      // 2. Marquer la suggestion comme approuvée
      await supabase
        .from('verse_revisions')
        .update({ status: 'approved' })
        .eq('id', rev.id);

      setRevisions(revisions.filter((r) => r.id !== rev.id));
      showToast('Correction approuvée et intégrée à l’œuvre !');
    } catch (err) {
      console.error(err);
      showToast('Erreur lors de la validation.');
    } finally {
      setProcessingId(null);
    }
  };

  // Rejeter la suggestion
  const handleReject = async (id: string) => {
    setProcessingId(id);
    await supabase
      .from('verse_revisions')
      .update({ status: 'rejected' })
      .eq('id', id);

    setRevisions(revisions.filter((r) => r.id !== id));
    showToast('Suggestion rejetée.');
    setProcessingId(null);
  };

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#2C2416]">
      {/* HEADER */}
      <header className="sticky top-0 z-30 bg-[#FAF6EE]/90 backdrop-blur-md border-b border-[#E6DEC8] px-4 py-3.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-1.5 text-sm font-medium opacity-80 hover:opacity-100">
            <ChevronLeft className="w-5 h-5" />
            <span>Bibliothèque</span>
          </Link>

          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-800" />
            <h1 className="font-bold text-base md:text-lg">Espace Révision & Admin</h1>
          </div>

          <Link
            href="/publish"
            className="inline-flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold px-4 py-2 rounded-full transition"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Publier une œuvre</span>
          </Link>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-800 text-white px-4 py-3 rounded-xl shadow-lg text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          {toast}
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-600" />
            <h2 className="font-bold text-xl">
              Suggestions en attente ({revisions.length})
            </h2>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-emerald-800" />
          </div>
        ) : revisions.length === 0 ? (
          <div className="bg-white border border-[#E6DEC8] rounded-2xl p-10 text-center space-y-2 shadow-xs">
            <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto opacity-80" />
            <h3 className="font-bold text-base">Aucune suggestion en attente</h3>
            <p className="text-xs text-stone-500">
              Toutes les propositions des condisciples ont été traitées.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {revisions.map((rev) => {
              const v = rev.verses;
              return (
                <div key={rev.id} className="bg-white border border-[#E6DEC8] rounded-2xl p-6 shadow-xs space-y-5">
                  {/* En-tête de la suggestion */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                    <div>
                      <span className="text-xs font-bold text-emerald-800">
                        {v?.works?.title_phonetic} • Vers n°{v?.verse_number}
                      </span>
                      <p className="text-[11px] text-stone-500">
                        Proposé par <strong>{rev.author_name || 'Condisciple'}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleReject(rev.id)}
                        disabled={processingId === rev.id}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold border border-red-200 text-red-700 hover:bg-red-50 transition"
                      >
                        <X className="w-3.5 h-3.5" /> Rejeter
                      </button>
                      <button
                        onClick={() => handleApprove(rev)}
                        disabled={processingId === rev.id}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-emerald-800 hover:bg-emerald-900 text-white transition"
                      >
                        {processingId === rev.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        Approuver & Intégrer
                      </button>
                    </div>
                  </div>

                  {/* Texte Arabe de référence */}
                  <div dir="rtl" className="font-arabic text-2xl font-bold text-right bg-[#FAF6EE] p-3.5 rounded-xl">
                    {v?.arabic_sadr} {v?.arabic_ajuz && `— ${v.arabic_ajuz}`}
                  </div>

                  {/* Comparaison Côte à Côte : Actuel vs Proposé */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {/* Colonne Actuelle */}
                    <div className="p-4 rounded-xl bg-stone-50 border border-stone-200/80 space-y-2 opacity-80">
                      <span className="font-bold uppercase tracking-wider text-[10px] text-stone-500 block">
                        Version actuelle en ligne
                      </span>
                      <p className="italic">
                        <strong>Phonétique :</strong> {v?.phonetic_sadr} {v?.phonetic_ajuz && `/ ${v.phonetic_ajuz}`}
                      </p>
                      <p>
                        <strong>FR :</strong> {v?.translation_fr || '—'}
                      </p>
                      <p>
                        <strong>EN :</strong> {v?.translation_en || '—'}
                      </p>
                    </div>

                    {/* Colonne Proposée */}
                    <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-300/80 space-y-2">
                      <span className="font-bold uppercase tracking-wider text-[10px] text-amber-800 block">
                        Nouvelle proposition
                      </span>
                      <p className="italic">
                        <strong>Phonétique :</strong> {rev.proposed_phonetic_sadr} {rev.proposed_phonetic_ajuz && `/ ${rev.proposed_phonetic_ajuz}`}
                      </p>
                      <p>
                        <strong>FR :</strong> {rev.proposed_translation_fr || '—'}
                      </p>
                      <p>
                        <strong>EN :</strong> {rev.proposed_translation_en || '—'}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default function AdminPage() {
  return (
    <AdminGuard>
      <AdminDashboardContent />
    </AdminGuard>
  );
}
