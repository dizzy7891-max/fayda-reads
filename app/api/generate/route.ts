import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

const MODELS_TO_TRY = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-3.5-flash'];

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Clé GEMINI_API_KEY manquante dans .env.local.' },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const { verses } = await req.json();

    if (!verses || !Array.isArray(verses) || verses.length === 0) {
      return NextResponse.json({ error: 'Aucun vers fourni.' }, { status: 400 });
    }

    const prompt = `
    Tu es un spécialiste de la langue arabe classique, de la poésie soufie et des œuvres de Cheikh Ibrahima Niass (RTA).
    Pour chaque vers fourni (arabic_sadr et arabic_ajuz) :
    1. Assure-toi que le texte arabe est proprement vocalisé (Tashkīl).
    2. Génère la transcription phonétique exacte (phonetic_sadr et phonetic_ajuz), facile à lire pour des disciples (ex: "Yā sā'ilī 'an manhaji al-aḥbābi").
    3. Propose une traduction française (translation_fr) fidèle et spirituelle.
    4. Propose une traduction anglaise (translation_en) fidèle et spirituelle.

    Vers à traiter :
    ${JSON.stringify(verses)}
    `;

    let lastError: unknown = null;

    for (const modelName of MODELS_TO_TRY) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  arabic_sadr: { type: Type.STRING },
                  arabic_ajuz: { type: Type.STRING },
                  phonetic_sadr: { type: Type.STRING },
                  phonetic_ajuz: { type: Type.STRING },
                  translation_fr: { type: Type.STRING },
                  translation_en: { type: Type.STRING },
                },
                required: ['id', 'arabic_sadr', 'phonetic_sadr', 'translation_fr', 'translation_en'],
              },
            },
            temperature: 0.2,
          },
        });

        const generatedVerses = JSON.parse(response.text || '[]');
        return NextResponse.json({ verses: generatedVerses });
      } catch (err) {
        lastError = err;
        console.warn(`Modèle ${modelName} indisponible, tentative avec le suivant...`);
      }
    }

    throw lastError;
  } catch (error: unknown) {
    console.error('Erreur détaillée IA:', error);
    const message = error instanceof Error ? error.message : 'Serveurs IA temporairement saturés, réessaie dans 30 secondes.';
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
