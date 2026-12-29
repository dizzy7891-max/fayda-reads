import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI, Type } from '@google/genai';

// Charger les clés depuis .env.local
dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODELS_TO_TRY = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-3.5-flash'];
const FOLDER_PATH = './textes_a_importer';

const COVER_COLORS = [
  'from-emerald-800 to-teal-950',
  'from-amber-700 to-stone-900',
  'from-sky-800 to-slate-900',
  'from-emerald-900 to-neutral-900',
];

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

// Appel IA avec bascule automatique en cas de pic de trafic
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

// 1. Générer les titres multilingues de l'œuvre
async function generateWorkMetadata(titleAr, firstVerse) {
  const prompt = `
  Tu es un spécialiste des œuvres de Cheikh Ibrahima Niass (RTA).
  Voici le titre arabe d'une qasida : "${titleAr}"
  Et son premier vers : "${firstVerse}"
  Donne son titre phonétique (translittération claire), une traduction française élégante du titre, et une traduction anglaise élégante du titre.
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

// 2. Générer la phonétique et les traductions d'un lot de vers
async function processVersesBatch(versesBatch) {
  const prompt = `
  Tu es un spécialiste de la poésie soufie arabe et des œuvres de Cheikh Ibrahima Niass (RTA).
  Pour chaque vers fourni (arabic_sadr et arabic_ajuz) :
  1. Conserve l'arabe vocalisé (Tashkīl).
  2. Génère la transcription phonétique exacte (phonetic_sadr et phonetic_ajuz), facile à lire pour des disciples (ex: "Yā sā'ilī 'an manhaji al-aḥbābi").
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

async function importAllFiles() {
  if (!fs.existsSync(FOLDER_PATH)) {
    fs.mkdirSync(FOLDER_PATH);
    console.log(`📁 Dossier "${FOLDER_PATH}" créé. Place tes fichiers .txt dedans et relance le script.`);
    return;
  }

  const files = fs.readdirSync(FOLDER_PATH).filter((f) => f.endsWith('.txt'));
  if (files.length === 0) {
    console.log(`⚠️ Aucun fichier .txt trouvé dans "${FOLDER_PATH}".`);
    return;
  }

  console.log(`🚀 Démarrage de l'importation de ${files.length} fichier(s)...\n`);

  for (let fIndex = 0; fIndex < files.length; fIndex++) {
    const fileName = files[fIndex];
    const filePath = path.join(FOLDER_PATH, fileName);
    const rawContent = fs.readFileSync(filePath, 'utf-8');

    // Extraction du titre arabe ("Livre : ...")
    const titleMatch = rawContent.match(/^Livre\s*:\s*(.+)$/m);
    const titleAr = titleMatch ? titleMatch[1].trim() : fileName.replace('.txt', '');

    // Nettoyage des en-têtes pour ne garder que les vers
    const cleanText = rawContent
      .replace(/^Livre\s*:.*$/gm, '')
      .replace(/^=+$/gm, '')
      .replace(/^و قال أيضًا.*$/gm, '')
      .trim();

    // Découpage en blocs de 2 lignes (Sadr + Ajuz)
    const blocks = cleanText.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
    const rawVerses = blocks.map((block, idx) => {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      return {
        verse_number: idx + 1,
        arabic_sadr: lines[0] || '',
        arabic_ajuz: lines[1] || '',
      };
    });

    if (rawVerses.length === 0) {
      console.log(`⏭️ Fichier vide ignoré : ${fileName}`);
      continue;
    }

    console.log(`📖 [${fIndex + 1}/${files.length}] Traitement de : ${titleAr} (${rawVerses.length} vers)`);

    try {
      // 1. Titres multilingues
      const meta = await generateWorkMetadata(titleAr, `${rawVerses[0].arabic_sadr} ${rawVerses[0].arabic_ajuz}`);
      console.log(`   ✨ Titre : ${meta.title_phonetic} | ${meta.title_fr}`);

      // 2. Traitement des vers par lots de 15
      const batchSize = 15;
      let enrichedVerses = [];

      for (let i = 0; i < rawVerses.length; i += batchSize) {
        const batch = rawVerses.slice(i, i + batchSize);
        console.log(`   ⏳ Traduction & phonétique des vers ${i + 1} à ${Math.min(i + batchSize, rawVerses.length)}...`);
        const processedBatch = await processVersesBatch(batch);
        enrichedVerses = enrichedVerses.concat(processedBatch);
      }

      // Conserver la source arabe sans correction automatique.
      const expectedNumbers = rawVerses.map(v => v.verse_number);
      if (enrichedVerses.length !== rawVerses.length || new Set(enrichedVerses.map(v => v.verse_number)).size !== rawVerses.length || expectedNumbers.some(n => !enrichedVerses.some(v => v.verse_number === n))) {
        throw new Error("La réponse IA ne correspond pas aux vers sources ; import annulé pour cet ouvrage.");
      }
      enrichedVerses = rawVerses.map(source => ({ ...enrichedVerses.find(v => v.verse_number === source.verse_number), ...source }));

      // 3. Insertion dans Supabase (table works)
      const slug = createSlug(meta.title_phonetic);
      const coverColor = COVER_COLORS[fIndex % COVER_COLORS.length];

      const { data: workData, error: workError } = await supabase
        .from('works')
        .insert([
          {
            slug,
            title_ar: titleAr,
            title_phonetic: meta.title_phonetic,
            title_fr: meta.title_fr,
            title_en: meta.title_en,
            category: 'poesie',
            cover_color: coverColor,
          },
        ])
        .select()
        .single();

      if (workError) throw workError;

      // 4. Insertion des vers dans Supabase (table verses)
      const versesToInsert = enrichedVerses.map((v) => ({
        work_id: workData.id,
        verse_number: v.verse_number,
        arabic_sadr: v.arabic_sadr,
        arabic_ajuz: v.arabic_ajuz || null,
        phonetic_sadr: v.phonetic_sadr || null,
        phonetic_ajuz: v.phonetic_ajuz || null,
        translation_fr: v.translation_fr || null,
        translation_en: v.translation_en || null,
        is_verified: false,
      }));

      const { error: versesError } = await supabase.from('verses').insert(versesToInsert);
      if (versesError) throw versesError;

      console.log(`   ✅ Enregistré avec succès dans Supabase !\n`);
    } catch (err) {
      console.error(`   ❌ Erreur sur le fichier ${fileName} :`, err.message || err);
    }
  }

  console.log('🎉 Importation terminée ! Actualise ton navigateur sur localhost:3000.');
}

importAllFiles();
