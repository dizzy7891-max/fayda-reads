'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '../lib/supabase';
import { BAYE_NIASS_COLLECTIONS } from '../data/collections';
import { 
  Search, BookOpen, Sparkles, Bookmark, Loader2, 
  Layers, Feather, ChevronRight, ChevronDown, X 
} from 'lucide-react';

interface WorkItem {
  id: string;
  slug: string;
  title_ar: string;
  title_phonetic: string;
  title_fr: string;
  title_en: string;
  author_name?: string;
  collection_id?: string;
  sub_collection?: string;
  sub_section?: string;
  cover_color: string;
  verses: { count: number }[];
}

export default function HomePage() {
  const [works, setWorks] = useState<WorkItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [lastRead, setLastRead] = useState<{
    slug: string;
    title_ar: string;
    title_phonetic: string;
    title_fr: string;
    total_verses: number;
  } | null>(null);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeCollection, setActiveCollection] = useState<string>('all');
  const [activeSubWork, setActiveSubWork] = useState<string>('all');
  const [activeSubSection, setActiveSubSection] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    const saved = localStorage.getItem('fayda_last_read');
    if (saved) {
      try {
        setLastRead(JSON.parse(saved));
      } catch {
        // Ignore
      }
    }
  }, []);

  useEffect(() => {
    async function fetchWorks() {
      const { data, error } = await supabase
        .from('works')
        .select('*, verses(count)')
        .order('created_at', { ascending: false });

      if (!error && data) {
        setWorks(data as WorkItem[]);
      }
      setIsLoading(false);
    }
    fetchWorks();
  }, []);

  const currentCollectionObj = BAYE_NIASS_COLLECTIONS.find((c) => c.id === activeCollection);

  const handleSelectCollection = (id: string) => {
    if (activeCollection === id) {
      setIsDrawerOpen(!isDrawerOpen);
    } else {
      setActiveCollection(id);
      setActiveSubWork('all');
      setActiveSubSection('all');
      setIsDrawerOpen(true);
    }
  };

  const handleSelectSubWork = (subTitle: string) => {
    setActiveSubWork(activeSubWork === subTitle ? 'all' : subTitle);
    setActiveSubSection('all');
  };

  const handleSelectSubSection = (subTitle: string, section: string) => {
    setActiveSubWork(subTitle);
    setActiveSubSection(section);
    setIsDrawerOpen(false);
  };

  const resetFilters = () => {
    setIsDrawerOpen(false);
    setActiveCollection('all');
    setActiveSubWork('all');
    setActiveSubSection('all');
  };

  const filteredWorks = works.filter((work) => {
    const matchesCollection =
      activeCollection === 'all' ||
      (activeCollection === 'condisciples'
        ? work.collection_id === 'condisciples'
        : work.collection_id === activeCollection);

    const matchesSubWork =
      activeSubWork === 'all' || work.sub_collection === activeSubWork;

    const matchesSubSection =
      activeSubSection === 'all' || work.sub_section === activeSubSection;

    const matchesSearch =
      work.title_fr.toLowerCase().includes(searchQuery.toLowerCase()) ||
      work.title_en.toLowerCase().includes(searchQuery.toLowerCase()) ||
      work.title_phonetic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      work.title_ar.includes(searchQuery);

    return matchesCollection && matchesSubWork && matchesSubSection && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#2C2416]">
      {/* NAVBAR */}
      <nav className="sticky top-0 z-30 bg-[#FAF6EE]/90 backdrop-blur-md border-b border-[#E6DEC8] px-3.5 sm:px-4 py-2.5 sm:py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-800 text-amber-300 flex items-center justify-center font-bold text-base sm:text-lg shadow-xs">
              ف
            </div>
            <div>
              <span className="font-bold text-base sm:text-lg tracking-tight block leading-none">FayḍaReads</span>
              <span className="text-[10px] sm:text-[11px] opacity-65">Bibliothèque Spirituelle Multilingue</span>
            </div>
          </div>

          <Link
            href="/publish"
            className="text-xs font-semibold bg-emerald-800 text-white px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full hover:bg-emerald-900 transition shadow-xs"
          >
            + Contribuer
          </Link>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-3.5 sm:px-4 py-5 sm:py-8 space-y-6 sm:space-y-10">
        {/* HERO & RECHERCHE */}
        <section className="text-center max-w-2xl mx-auto space-y-2.5 sm:space-y-4">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-amber-500/15 text-amber-900 text-[11px] sm:text-xs font-medium">
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-600" />
            Patrimoine de Cheikh Ibrahima Niass (RTA)
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-stone-900 leading-tight">
            Lire, réciter et comprendre chaque vers.
          </h1>
          <div className="relative max-w-md mx-auto pt-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 mt-0.5 text-stone-400" />
            <input
              type="text"
              placeholder="Rechercher (FR, EN, العربية)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-white border border-[#E6DEC8] text-xs sm:text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>
        </section>

        {/* CARTE "REPRENDRE LA LECTURE" */}
        {lastRead && (
          <section className="max-w-2xl mx-auto">
            <div className="bg-white border border-[#E6DEC8] rounded-xl sm:rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-12 sm:w-12 sm:h-14 rounded-lg sm:rounded-xl bg-gradient-to-br from-emerald-800 to-teal-950 text-amber-200 flex items-center justify-center font-arabic text-sm sm:text-base font-bold shrink-0 px-1 text-center">
                  {lastRead.title_ar.slice(0, 7)}
                </div>
                <div className="min-w-0">
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                    Reprendre la lecture
                  </span>
                  <h2 className="font-bold text-xs sm:text-base text-stone-900 truncate">
                    {lastRead.title_phonetic}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-stone-500 truncate">
                    {lastRead.title_fr} {lastRead.total_verses > 0 && `• ${lastRead.total_verses} vers`}
                  </p>
                </div>
              </div>

              <Link
                href={`/read/${lastRead.slug}`}
                className="inline-flex items-center justify-center gap-1 bg-[#FAF6EE] hover:bg-emerald-800 hover:text-white text-emerald-900 border border-[#E6DEC8] px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition shrink-0"
              >
                Continuer <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        )}

        {/* COMPILATIONS & OUVRAGES : 2 COLONNES SUR MOBILE, 3 SUR ORDINATEUR */}
        <section className="space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base sm:text-lg text-stone-900 flex items-center gap-1.5 sm:gap-2">
              <Layers className="w-4 h-4 text-emerald-800" />
              Compilations & Ouvrages
            </h2>
            {activeCollection !== 'all' && (
              <button
                onClick={resetFilters}
                className="text-xs font-bold text-emerald-800 underline"
              >
                Tout afficher
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
            {BAYE_NIASS_COLLECTIONS.map((col) => {
              const isSelected = activeCollection === col.id;
              return (
                <button
                  key={col.id}
                  onClick={() => handleSelectCollection(col.id)}
                  className={`text-left p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'bg-emerald-900 text-white border-emerald-900 shadow-md'
                      : 'bg-white hover:bg-[#FFFDF9] text-stone-900 border-[#E6DEC8] shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span className={`text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full ${
                      isSelected ? 'bg-white/20 text-amber-200' : 'bg-emerald-800/10 text-emerald-800'
                    }`}>
                      {col.number}
                    </span>
                    <span dir="rtl" className={`font-arabic text-sm sm:text-lg font-bold truncate ${
                      isSelected ? 'text-amber-300' : 'text-emerald-900'
                    }`}>
                      {col.title_ar}
                    </span>
                  </div>

                  <div className="mt-1.5 sm:mt-2 flex items-end justify-between gap-1">
                    <div className="min-w-0">
                      <h3 className="font-bold text-xs sm:text-sm truncate">{col.title_phonetic}</h3>
                      <p className={`text-[10px] sm:text-xs line-clamp-1 ${isSelected ? 'text-emerald-100' : 'text-stone-500'}`}>
                        {col.title_fr}
                      </p>
                    </div>
                    <ChevronDown
                      className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-transform duration-200 ${
                        isSelected && isDrawerOpen ? 'rotate-180' : ''
                      } ${isSelected ? 'text-amber-200' : 'text-stone-400'}`}
                    />
                  </div>
                </button>
              );
            })}

            {/* 6ème carte : Communauté */}
            <button
              onClick={() => {
                setIsDrawerOpen(false);
                setActiveCollection(activeCollection === 'condisciples' ? 'all' : 'condisciples');
                setActiveSubWork('all');
                setActiveSubSection('all');
              }}
              className={`text-left p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all flex flex-col justify-between ${
                activeCollection === 'condisciples'
                  ? 'bg-amber-800 text-white border-amber-800 shadow-md'
                  : 'bg-amber-50/70 hover:bg-amber-50 text-stone-900 border-amber-300/70 shadow-xs'
              }`}
            >
              <div className="flex items-start justify-between gap-1 w-full">
                <span className={`text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                  activeCollection === 'condisciples' ? 'bg-white/20 text-white' : 'bg-amber-600/15 text-amber-900'
                }`}>
                  <Feather className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> Communauté
                </span>
              </div>

              <div className="mt-1.5 sm:mt-2 min-w-0">
                <h3 className="font-bold text-xs sm:text-sm truncate">Écrits des Condisciples</h3>
                <p className={`text-[10px] sm:text-xs line-clamp-1 ${activeCollection === 'condisciples' ? 'text-amber-100' : 'text-stone-600'}`}>
                  Poèmes et méditations partagés
                </p>
              </div>
            </button>
          </div>

          {/* TIROIR DÉROULANT PLEINE LARGEUR SOUS LA GRILLE */}
          {currentCollectionObj && isDrawerOpen && (
            <div className="rounded-2xl bg-white border border-[#E6DEC8] shadow-lg p-3.5 sm:p-5 space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
                <div>
                  <h3 className="font-bold text-xs sm:text-base text-emerald-950">
                    {currentCollectionObj.title_phonetic} — {currentCollectionObj.title_fr}
                  </h3>
                  <p className="text-[11px] text-stone-500 hidden sm:block">{currentCollectionObj.description}</p>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                <button
                  onClick={() => {
                    setActiveSubWork('all');
                    setActiveSubSection('all');
                    setIsDrawerOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition ${
                    activeSubWork === 'all'
                      ? 'bg-emerald-800 text-white'
                      : 'bg-[#FAF6EE] hover:bg-[#EFE9DA] text-emerald-950'
                  }`}
                >
                  Tout voir dans {currentCollectionObj.title_phonetic}
                </button>

                {currentCollectionObj.items.map((sub) => {
                  const isSubOpen = activeSubWork === sub.title_phonetic;
                  return (
                    <div key={sub.title_phonetic} className="border border-stone-100 rounded-xl overflow-hidden">
                      <button
                        onClick={() => handleSelectSubWork(sub.title_phonetic)}
                        className={`w-full text-left px-3 py-2.5 text-xs flex items-center justify-between gap-2 transition ${
                          isSubOpen ? 'bg-emerald-50 font-bold text-emerald-950' : 'hover:bg-stone-50 text-stone-800'
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <span className="block truncate">{sub.title_phonetic}</span>
                          <span dir="rtl" className="font-arabic text-sm text-emerald-800 block text-right">
                            {sub.title_ar}
                          </span>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 text-stone-400 transition-transform ${
                            isSubOpen ? 'rotate-180 text-emerald-800' : ''
                          }`}
                        />
                      </button>

                      {isSubOpen && sub.sub_sections.length > 0 && (
                        <div className="bg-[#FAF6EE]/80 px-2.5 py-2 border-t border-stone-100 flex flex-wrap gap-1.5">
                          <button
                            onClick={() => handleSelectSubSection(sub.title_phonetic, 'all')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                              activeSubSection === 'all'
                                ? 'bg-amber-600 text-white'
                                : 'bg-white text-stone-600 border border-stone-200'
                            }`}
                          >
                            Tout
                          </button>
                          {sub.sub_sections.map((sec) => (
                            <button
                              key={sec}
                              onClick={() => handleSelectSubSection(sub.title_phonetic, sec)}
                              className={`px-2.5 py-1 rounded-md text-[11px] transition ${
                                activeSubSection === sec
                                  ? 'bg-amber-600 text-white font-bold'
                                  : 'bg-white hover:bg-amber-50 text-stone-700 border border-stone-200'
                              }`}
                            >
                              {sec}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* GRILLE DES TEXTES : 2 COLONNES SUR MOBILE, 4 SUR ORDINATEUR */}
        <section className="space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base sm:text-lg text-stone-900">
                Textes disponibles ({filteredWorks.length})
              </h2>
              {(activeSubWork !== 'all' || activeSubSection !== 'all') && (
                <p className="text-[11px] sm:text-xs text-emerald-800 font-medium">
                  Filtre : {activeSubWork !== 'all' ? activeSubWork : ''} {activeSubSection !== 'all' ? `• ${activeSubSection}` : ''}
                </p>
              )}
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-800" />
            </div>
          ) : filteredWorks.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-2xl border border-[#E6DEC8] space-y-2">
              <p className="text-xs sm:text-sm text-stone-600">
                Aucun texte publié dans cette section pour le moment.
              </p>
              <Link href="/publish" className="inline-block text-xs font-bold text-emerald-800 underline">
                + Ajouter un texte
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {filteredWorks.map((work) => {
                const count = work.verses?.[0]?.count || 0;
                return (
                  <Link
                    key={work.id}
                    href={`/read/${work.slug}`}
                    className="group bg-white border border-[#E6DEC8] rounded-xl sm:rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div className={`h-28 sm:h-40 bg-gradient-to-br ${work.cover_color} p-3 sm:p-5 flex flex-col justify-between text-white`}>
                      <div className="flex justify-between items-start gap-1">
                        <span className="text-[8px] sm:text-[10px] font-semibold bg-white/15 px-1.5 sm:px-2 py-0.5 rounded line-clamp-1">
                          {work.sub_section || work.sub_collection || work.author_name || 'Baye Niass'}
                        </span>
                        <Bookmark className="w-3.5 h-3.5 sm:w-4 sm:h-4 opacity-60 group-hover:opacity-100 transition shrink-0" />
                      </div>
                      <p dir="rtl" className="font-arabic text-base sm:text-2xl font-bold text-amber-200 text-right line-clamp-2 leading-snug">
                        {work.title_ar}
                      </p>
                    </div>

                    <div className="p-2.5 sm:p-4 space-y-1.5 sm:space-y-2">
                      <div>
                        <h3 className="font-bold text-xs sm:text-base text-stone-900 group-hover:text-emerald-800 transition line-clamp-1">
                          {work.title_phonetic}
                        </h3>
                        <p className="text-[11px] sm:text-xs text-stone-500 line-clamp-1">{work.title_fr}</p>
                      </div>
                      <div className="pt-1.5 sm:pt-2 border-t border-stone-100 flex items-center justify-between text-[10px] sm:text-[11px] text-stone-500">
                        <span className="flex items-center gap-1">
                          <BookOpen className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-700" />
                          {count} vers
                        </span>
                        <span className="text-amber-700 font-semibold bg-amber-50 px-1.5 py-0.5 rounded text-[9px] sm:text-[10px]">
                          FR/EN
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
