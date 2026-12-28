export interface Verse {
  id: string;
  verse_number: number;
  arabic_sadr: string;
  arabic_ajuz: string;
  phonetic_sadr: string;
  phonetic_ajuz: string;
  translation_fr: string;
  translation_en: string;
  is_verified: boolean;
  comments_count: number;
}

export interface Work {
  id: string;
  title_ar: string;
  title_phonetic: string;
  title_fr: string;
  title_en: string;
  category: 'poesie' | 'doctrine' | 'exegese';
  verses_count: number;
  has_phonetic: boolean;
  cover_color: string;
  verses: Verse[];
}

export const WORKS_DATA: Work[] = [
  {
    id: 'ruh-al-adab',
    title_ar: 'رُوحُ الأَدَب',
    title_phonetic: 'Rūḥ al-Adab',
    title_fr: "L'Esprit de la Bonne Éducation",
    title_en: 'The Spirit of Good Morals',
    category: 'poesie',
    verses_count: 118,
    has_phonetic: true,
    cover_color: 'from-emerald-800 to-teal-950',
    verses: [
      {
        id: 'v1',
        verse_number: 1,
        arabic_sadr: 'يَا سَائِلِي عَنْ مَنْهَجِ الأَحْبَابِ',
        arabic_ajuz: 'لِكَيْ تَفُوزَ بِالرِّضَا الوَهَّابِ',
        phonetic_sadr: "Yā sā'ilī 'an manhaji al-aḥbābi",
        phonetic_ajuz: "Likay tafūza bi-r-riḍā al-Wahhābi",
        translation_fr: "Ô toi qui m'interroges sur la voie des bien-aimés, afin d'obtenir l'agrément du Donateur suprême,",
        translation_en: "O you who ask me about the path of the beloved ones, so that you may attain the pleasure of the Bestower,",
        is_verified: true,
        comments_count: 14,
      },
      {
        id: 'v2',
        verse_number: 2,
        arabic_sadr: 'فَاسْمَعْ لِنُصْحِي وَاتَّبِعْ أَقْوَالِي',
        arabic_ajuz: 'تَنَلْ بِذَاكَ أَرْفَعَ المَعَالِي',
        phonetic_sadr: "Fasma' linuṣḥī wattabi' aqwālī",
        phonetic_ajuz: "Tanal bidhāka arfa'a al-ma'ālī",
        translation_fr: "Écoute donc mon conseil sincère et suis mes paroles ; tu atteindras ainsi les degrés les plus élevés.",
        translation_en: "Listen to my sincere advice and follow my words; by doing so, you shall reach the highest stations.",
        is_verified: true,
        comments_count: 8,
      },
      {
        id: 'v3',
        verse_number: 3,
        arabic_sadr: 'عَلَيْكَ بِالتَّقْوَى مَعَ الإِخْلَاصِ',
        arabic_ajuz: 'فِيهَا النَّجَاةُ يَوْمَ حَشْرِ النَّاسِ',
        phonetic_sadr: "'Alayka bi-t-taqwā ma'a al-ikhlāṣi",
        phonetic_ajuz: "Fīhā an-najātu yawma ḥashri an-nāsi",
        translation_fr: "Attache-toi à la piété accompagnée de la sincérité pure, car c'est en elles que réside le salut au Jour du Rassemblement.",
        translation_en: "Hold fast to God-consciousness (Taqwā) along with pure sincerity, for therein lies salvation on the Day of Gathering.",
        is_verified: false,
        comments_count: 3,
      },
    ],
  },
  {
    id: 'dawawin-as-sitt',
    title_ar: 'الدَّوَاوِينُ السِّتّ',
    title_phonetic: 'Dawāwīn as-Sitt',
    title_fr: 'Les Six Recueils de Louanges',
    title_en: 'The Six Collections of Panegyrics',
    category: 'poesie',
    verses_count: 1450,
    has_phonetic: true,
    cover_color: 'from-amber-700 to-stone-900',
    verses: [
      {
        id: 'd1',
        verse_number: 1,
        arabic_sadr: 'أَلَا يَا رَسُولَ اللَّهِ أَنْتَ وَسِيلَتِي',
        arabic_ajuz: 'إِلَى اللَّهِ فِي كُلِّ الأُمُورِ المُهِمَّةِ',
        phonetic_sadr: "Alā yā Rasūla Allāhi anta wasīlatī",
        phonetic_ajuz: "Ilā Allāhi fī kulli al-umūri al-muhimmati",
        translation_fr: "Ô Messager d'Allah, tu es mon intermédiaire auprès d'Allah dans toutes les affaires importantes.",
        translation_en: "O Messenger of Allah, you are my means of approach to Allah in all important matters.",
        is_verified: true,
        comments_count: 21,
      },
    ],
  },
  {
    id: 'kashif-al-ilbas',
    title_ar: 'كَاشِفُ الإِلْبَاس',
    title_phonetic: 'Kāshif al-Ilbās',
    title_fr: "L'Éclaircissement des Voiles sur la Fayḍa",
    title_en: 'The Removal of Confusion Concerning the Fayḍa',
    category: 'doctrine',
    verses_count: 42,
    has_phonetic: false,
    cover_color: 'from-sky-800 to-slate-900',
    verses: [
      {
        id: 'k1',
        verse_number: 1,
        arabic_sadr: 'الحَمْدُ لِلَّهِ الَّذِي أَفَاضَ عَلَى عِبَادِهِ أَنْوَارَ المَعْرِفَةِ',
        arabic_ajuz: '',
        phonetic_sadr: "Al-ḥamdu lillāhi alladhī afāḍa 'alā 'ibādihi anwāra al-ma'rifati",
        phonetic_ajuz: '',
        translation_fr: "Louange à Allah qui a déversé sur Ses serviteurs les lumières de la connaissance spirituelle.",
        translation_en: "Praise be to Allah who has poured forth upon His servants the lights of spiritual gnosis.",
        is_verified: true,
        comments_count: 5,
      },
    ],
  },
  {
    id: 'nujum-al-huda',
    title_ar: 'نُجُومُ الهُدَى',
    title_phonetic: 'Nujūm al-Hudā',
    title_fr: 'Les Étoiles de la Guidance',
    title_en: 'The Stars of Guidance',
    category: 'poesie',
    verses_count: 86,
    has_phonetic: true,
    cover_color: 'from-emerald-900 to-neutral-900',
    verses: [
      {
        id: 'n1',
        verse_number: 1,
        arabic_sadr: 'بَدَتْ لِي نُجُومُ الهُدَى فِي الظَّلَامِ',
        arabic_ajuz: 'فَزَالَ العَنَا وَانْجَلَى كُلُّ هَمِّ',
        phonetic_sadr: "Badat lī nujūmu al-hudā fī aẓ-ẓalāmi",
        phonetic_ajuz: "Fazāla al-'anā wanjalā kullu hammi",
        translation_fr: "Les étoiles de la guidance me sont apparues dans l'obscurité ; alors la peine s'est dissipée et tout souci s'est effacé.",
        translation_en: "The stars of guidance appeared to me in the darkness; then hardship vanished and every worry cleared away.",
        is_verified: true,
        comments_count: 9,
      },
    ],
  },
];
