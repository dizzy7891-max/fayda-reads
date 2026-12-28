import fs from 'fs';
import dotenv from 'dotenv';
import * as cheerio from 'cheerio';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODELS_TO_TRY = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-3.5-flash'];
const HTML_FILE_PATH = './textes_a_importer/Diamiu_Recueil_Complet_Ja7qLN.html';

// Option : Choisis quels poèmes importer (ex: de 1 à 10 pour tester, puis de 11 à 198)
const START_INDEX = 1;
const END_INDEX = 10;

function createSlug(text) {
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
}

async function callAIWithFallback(prompt, schema) {
  let lastError;
  for (const modelName of MODELS_TO_TRY) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: schema,
          temperature: 0.2,
        },
      });
      return JSON.parse(response.text || '{}');
    } catch (err) {
      lastError = err;
      console.log(`   ⚠️ ${modelName} occupé, essai du modèle suivant...`);
    }
  }
  throw lastError;
}

async function generateWorkMetadata(titleAr, firstVerse) {
  const prompt = `
  Tu es un spécialiste des œuvres de Cheikh Ibrahima Niass (RTA).
  Voici l'incipit (titre arabe) d'une qasida extraite de Jāmi' al-Jawāmi' : "${titleAr}"
  Et son premier vers : "${firstVerse}"
  Donne :
  1. title_phonetic : la translittération phonétique claire du titre arabe.
  2. title_fr : une traduction française élégante du titre.
  3. title_en : une traduction anglaise élégante du titre.
  `;

  const schema = {
    type: Type.OBJECT,
    properties: {
      title_phonetic: { type: Type.STRING },
      title_fr: { type: Type.STRING },
      title_en: { type: Type.STRING },
    },
    required: ['title_phonetic', 'title_fr', 'title_en'],
  };

  return await callAIWithFallback(prompt, schema);
}

async function processVersesBatch(versesBatch) {
  const prompt = `
  Tu es un spécialiste de la poésie soufie arabe et des œuvres de Cheikh Ibrahima Niass (RTA).
  Pour chaque vers fourni (arabic_sadr et arabic_ajuz) :
  1. Conserve l'arabe vocalisé (Tashkīl).
  2. Génère la transcription phonétique exacte (phonetic_sadr et phonetic_ajuz), facile à lire pour des disciples.
  3. Propose une traduction française (translation_fr) fidèle et spirituelle du vers complet.
  4. Propose une traduction anglaise (translation_en) fidèle et spirituelle du vers complet.

  Vers à traiter :
  ${JSON.stringify(versesBatch)}
  `;

  const schema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        verse_number: { type: Type.INTEGER },
        arabic_sadr: { type: Type.STRING },
        arabic_ajuz: { type: Type.STRING },
        phonetic_sadr: { type: Type.STRING },
        phonetic_ajuz: { type: Type.STRING },
        translation_fr: { type: Type.STRING },
        translation_en: { type: Type.STRING },
      },
      required: ['verse_number', 'arabic_sadr', 'phonetic_sadr', 'translation_fr', 'translation_en'],
    },
  };

  return await callAIWithFallback(prompt, schema);
}

async function parseAndImportHtml() {
  if (!fs.existsSync(HTML_FILE_PATH)) {
    console.log(`❌ Fichier introuvable : ${HTML_FILE_PATH}`);
    return;
  }

  const html = fs.readFileSync(HTML_FILE_PATH, 'utf-8');
  const $ = cheerio.load(html);

  // Extraction des ouvrages depuis le corps du HTML
  const poems = [];
  let currentRime = 'Introduction / Préliminaires';

  // Parcours des sections d'ouvrages (Ouvrage 01, 02...)
  $('h2').each((_, h2El) => {
    const h2Text = $(h2El).text().trim();
    if (!h2Text) return;

    // Vérifier si une lettre de rime (حرف ...) apparaît juste dans le titre
    const linesInH2 = h2Text.split('\n').map((l) => l.trim()).filter(Boolean);
    let titleAr = linesInH2[0];
    if (titleAr.startsWith('حرف ')) {
      currentRime = titleAr;
      titleAr = linesInH2[1] || titleAr;
    }

    // Récupérer tous les blocs de texte jusqu'au prochain <h2>
    const rawLines = [];
    let nextNode = $(h2El).next();
    while (nextNode.length > 0 && nextNode[0].tagName !== 'h2') {
      const text = nextNode.text().trim();
      if (text && !text.includes('Retour à la table des matières') && !text.includes('Sommaire')) {
        text.split('\n').forEach((line) => {
          const clean = line.trim();
          if (clean && !/^\d+$/.test(clean)) {
            rawLines.push(clean);
          }
        });
      }
      nextNode = nextNode.next();
    }

    // Ignorer la ligne d'introduction (ex: "و له أيضًا زاده اللّٰه فيضًا" ou Basmala) pour les vers numérotés
    const verseLines = rawLines.filter(
      (l) =>
        !l.startsWith('و له أيضًا') &&
        !l.startsWith('وله أيضًا') &&
        !l.startsWith('و قال أيضًا') &&
        !l.startsWith('بسم اللّٰه') &&
        !l.startsWith('بِسْمِ اللّٰهِ') &&
        !l.startsWith('صلى اللّٰه') &&
        !l.startsWith('وَصَلَّى اللّٰهُ') &&
        !l.startsWith('باب ') &&
        !l.startsWith('فصل ')
    );

    // Regrouper par paires (Sadr + Ajuz)
    const verses = [];
    for (let i = 0; i < verseLines.length; i += 2) {
      verses.push({
        verse_number: Math.floor(i / 2) + 1,
        arabic_sadr: verseLines[i] || '',
        arabic_ajuz: verseLines[i + 1] || '',
      });
    }

    if (verses.length > 0) {
      poems.push({
        number: poems.length + 1,
        title_ar: titleAr,
        rime: currentRime,
        verses,
      });
    }
  });

  console.log(`📚 ${poems.length} poèmes détectés dans le fichier HTML.`);
  const sliceToProcess = poems.slice(START_INDEX - 1, END_INDEX);
  console.log(`🚀 Traitement des poèmes ${START_INDEX} à ${Math.min(END_INDEX, poems.length)}...\n`);

  for (const poem of sliceToProcess) {
    // Vérifier si ce poème existe déjà dans Supabase pour éviter les doublons
    const { data: existing } = await supabase
      .from('works')
      .select('id')
      .eq('title_ar', poem.title_ar)
      .maybeSingle();

    if (existing) {
      console.log(`⏭️ [Ouvrage ${poem.number}] Déjà importé : ${poem.title_ar}`);
      continue;
    }

    console.log(`📖 [Ouvrage ${poem.number}] ${poem.title_ar} (${poem.verses.length} vers) — Rime : ${poem.rime}`);

    try {
      const meta = await generateWorkMetadata(
        poem.title_ar,
        `${poem.verses[0].arabic_sadr} ${poem.verses[0].arabic_ajuz}`
      );
      console.log(`   ✨ ${meta.title_phonetic} | ${meta.title_fr}`);

      const batchSize = 15;
      let enrichedVerses = [];

      for (let i = 0; i < poem.verses.length; i += batchSize) {
        const batch = poem.verses.slice(i, i + batchSize);
        console.log(`   ⏳ Vers ${i + 1} à ${Math.min(i + batchSize, poem.verses.length)}...`);
        const processed = await processVersesBatch(batch);
        enrichedVerses = enrichedVerses.concat(processed);
      }

      const slug = createSlug(meta.title_phonetic);
      const { data: workData, error: workError } = await supabase
        .from('works')
        .insert([
          {
            slug,
            title_ar: poem.title_ar,
            title_phonetic: meta.title_phonetic,
            title_fr: meta.title_fr,
            title_en: meta.title_en,
            author_name: 'Cheikh Ibrahima Niass (RTA)',
            collection_id: 'jami-al-jawami',
            sub_collection: 'Al-Jāmiʿ (Recueil Complet)',
            sub_section: poem.rime,
            cover_color: 'from-amber-700 to-stone-900',
            is_approved: true,
          },
        ])
        .select()
        .single();

      if (workError) throw workError;

      const versesToInsert = enrichedVerses.map((v) => ({
        work_id: workData.id,
        verse_number: v.verse_number,
        arabic_sadr: v.arabic_sadr,
        arabic_ajuz: v.arabic_ajuz || null,
        phonetic_sadr: v.phonetic_sadr || null,
        phonetic_ajuz: v.phonetic_ajuz || null,
        translation_fr: v.translation_fr || null,
        translation_en: v.translation_en || null,
        is_verified: true,
      }));

      const { error: versesError } = await supabase.from('verses').insert(versesToInsert);
      if (versesError) throw versesError;

      console.log(`   ✅ Enregistré dans Supabase !\n`);
    } catch (err) {
      console.error(`   ❌ Erreur sur l'ouvrage ${poem.number} :`, err.message || err);
    }
  }

  console.log('🎉 Lot terminé ! Modifie START_INDEX et END_INDEX pour importer la suite.');
}

parseAndImportHtml();
