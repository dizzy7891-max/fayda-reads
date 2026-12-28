export interface SubWorkInfo {
  title_phonetic: string;
  title_ar: string;
  description: string;
  sub_sections: string[]; // Le 3ème niveau (Rimes, Chapitres, Thèmes)
}

export interface CollectionCategory {
  id: string;
  number: string;
  title_phonetic: string;
  title_ar: string;
  title_fr: string;
  description: string;
  cover_color: string;
  items: SubWorkInfo[];
}

export const ARABIC_RIMES = [
  'حرف الألف (Alif)', 'حرف الباء (Bāʾ)', 'حرف التاء (Tāʾ)', 'حرف الثاء (Thāʾ)',
  'حرف الجيم (Jīm)', 'حرف الحاء (Ḥāʾ)', 'حرف الخاء (Khāʾ)', 'حرف الدال (Dāl)',
  'حرف الذال (Dhāl)', 'حرف الراء (Rāʾ)', 'حرف الزاي (Zāy)', 'حرف السين (Sīn)',
  'حرف الشين (Shīn)', 'حرف الصاد (Ṣād)', 'حرف الضاد (Ḍād)', 'حرف الطاء (Ṭāʾ)',
  'حرف الظاء (Ẓāʾ)', 'حرف العين (ʿAyn)', 'حرف الغين (Ghayn)', 'حرف الفاء (Fāʾ)',
  'حرف القاف (Qāf)', 'حرف الكاف (Kāf)', 'حرف اللام (Lām)', 'حرف الميم (Mīm)',
  'حرف النون (Nūn)', 'حرف الهاء (Hāʾ)', 'حرف الواو (Wāw)', 'حرف الياء (Yāʾ)',
];

export const BAYE_NIASS_COLLECTIONS: CollectionCategory[] = [
  {
    id: 'dawawin-as-sitt',
    number: '01',
    title_phonetic: 'Ad-Dawāwīn as-Sitt',
    title_ar: 'الدَّوَاوِينُ السِّتّ',
    title_fr: 'Les Six Diwans',
    description: "Chacun des 6 diwans est structuré selon les 28 lettres de l'alphabet arabe (Qāfiya / rimes, de Harf al-Alif à Harf al-Yāʾ).",
    cover_color: 'from-emerald-800 to-teal-950',
    items: [
      {
        title_phonetic: 'Taysīr al-Wuṣūl ilā Ḥaḍrat ar-Rasūl',
        title_ar: 'تيسير الوصول إلى حضرة الرسول',
        description: 'Poèmes classés par rime alphabétique (Al-Hamziyya, Al-Lāmiyya, Al-Mīmiyya, Al-Nūniyya...).',
        sub_sections: ['Al-Hamziyya', 'Al-Lāmiyya', 'Al-Mīmiyya', 'Al-Nūniyya', ...ARABIC_RIMES],
      },
      {
        title_phonetic: "Iksīr as-Sa'ādāt fī Madḥ Sayyid as-Sādāt",
        title_ar: 'إكسير السعادات في مدح سيد السادات',
        description: "Classement alphabétique des rimes centré sur l'amour prophétique (Maḥabba) et la Ḥaqīqa Muḥammadiyya.",
        sub_sections: ARABIC_RIMES,
      },
      {
        title_phonetic: "Salwat al-Ashjān fī Madḥ Khayr 'Adnān",
        title_ar: 'سلوة الأشجان في مدح خير عدنان',
        description: "Classement par lettres de rime + poèmes d'exhortation spirituelle (Mawāʿiẓ) et d'imploration (Tawassul).",
        sub_sections: ["Mawā'iẓ (Exhortations)", 'Tawassul (Implorations)', ...ARABIC_RIMES],
      },
      {
        title_phonetic: "Awthaq al-'Urā fī Madḥ Sayyid al-Warā",
        title_ar: 'أوثق العرى في مدح سيد الورى',
        description: 'Classement alphabétique des qasidas dédiées au Prophète ﷺ et aux grands maîtres.',
        sub_sections: ARABIC_RIMES,
      },
      {
        title_phonetic: "Shifā' al-Asqām fī Madḥ Khayr al-Anām",
        title_ar: 'شفاء الأسقام في مدح خير الأنام',
        description: 'Classement alphabétique des rimes + poèmes de guérison spirituelle et de louange.',
        sub_sections: ['Guérison spirituelle', ...ARABIC_RIMES],
      },
      {
        title_phonetic: "Manāsik Ahl al-Widād fī Madḥ Khayr al-'Ibād",
        title_ar: 'مناسك أهل الوداد في مدح خير العباد',
        description: 'Classement alphabétique des poèmes composés notamment autour du pèlerinage et de la proximité divine.',
        sub_sections: ['Poèmes du Pèlerinage', ...ARABIC_RIMES],
      },
    ],
  },
  {
    id: 'jami-al-jawami',
    number: '02',
    title_phonetic: "Jāmi' al-Jawāmi'",
    title_ar: 'جَامِعُ الجَوَامِع',
    title_fr: 'Le Recueil des Recueils',
    description: 'Compilation regroupant des recueils autonomes et des cycles poétiques thématiques.',
    cover_color: 'from-amber-700 to-stone-900',
    items: [
      {
        title_phonetic: 'Nujūm al-Hudā',
        title_ar: 'نجوم الهدى',
        description: 'Séries de panégyriques sur le Prophète ﷺ, ses Compagnons et Ahl al-Bayt.',
        sub_sections: ['Éloge du Prophète ﷺ', 'Les Compagnons (Ṣaḥāba)', 'Famille Prophétique (Ahl al-Bayt)'],
      },
      {
        title_phonetic: "Tanbīh al-Adhkiyā'",
        title_ar: 'تنبيه الأذكياء',
        description: 'Poèmes dédiés à Cheikh Ahmed Tijane, à la Tariqa Tijaniyya et aux conditions du disciple.',
        sub_sections: ['Éloge de Cheikh Ahmed Tijane', 'La Tariqa Tijaniyya', 'Conditions du disciple (Murīd)'],
      },
      {
        title_phonetic: 'Al-Kibrīt al-Aḥmar',
        title_ar: 'الكبريت الأحمر',
        description: 'Poèmes ésotériques (Ḥaqāʾiq), prières sur le Prophète (Ṣalawāt versifiées) et invocations.',
        sub_sections: ['Poèmes ésotériques (Ḥaqāʾiq)', 'Ṣalawāt versifiées', 'Invocations'],
      },
      {
        title_phonetic: 'Al-Khamr al-Ḥalāl fī Madḥ Sayyid ar-Rijāl',
        title_ar: 'الخمر الحلال في مدح سيد الرجال',
        description: "Poèmes d'ivresse spirituelle (Shurb et Dhawq) et d'amour divin.",
        sub_sections: ['Shurb & Dhawq', 'Amour divin'],
      },
      {
        title_phonetic: 'Cycles de Riḥlāt (Voyages en vers)',
        title_ar: 'الرحلات الشعرية',
        description: 'Récits poétiques de ses voyages en Afrique de l’Ouest, Afrique centrale et au Hedjaz.',
        sub_sections: [
          'Riḥlat Kunākrī (Guinée, Sierra Leone, Liberia, Ghana, Nigeria)',
          'Riḥlat al-Kamirūn (Cameroun & Afrique centrale)',
          'Al-Riḥla al-Ḥijāziyya (Sections versifiées)',
        ],
      },
      {
        title_phonetic: 'Poèmes de circonstance & Élégies (Marāthī)',
        title_ar: 'سير القلب والمراثي',
        description: 'Son ultime poème Sayr al-Qalb et les élégies funèbres dédiées à ses maîtres.',
        sub_sections: [
          'Sayr al-Qalb (Ultime poème)',
          'Élégies à El-Hadj Abdoulaye Niass',
          'Élégies aux maîtres et grands muqaddams',
        ],
      },
    ],
  },
  {
    id: 'jawahir-ar-rasail',
    number: '03',
    title_phonetic: "Jawāhir ar-Rasā'il",
    title_ar: 'جَوَاهِرُ الرَّسَائِل',
    title_fr: 'Les Joyaux des Épîtres',
    description: 'Divisé en 4 grands chapitres (Abwāb) compilés par Cheikh Ahmad Abū al-Fatḥ, suivis du supplément.',
    cover_color: 'from-sky-800 to-slate-900',
    items: [
      {
        title_phonetic: 'Al-Bāb al-Awwal : Fī al-Waṣāyā',
        title_ar: 'الباب الأول: في الوصايا',
        description: 'Recommandations et conseils spirituels (Risāla 1 à 30+) adressés aux disciples et muqaddams.',
        sub_sections: ['Risāla 1 à 10', 'Risāla 11 à 20', 'Risāla 21 à 30+', 'Conseils aux Muqaddams'],
      },
      {
        title_phonetic: 'Al-Bāb ath-Thānī : Fī al-Fatāwā wal-Ajwiba',
        title_ar: 'الباب الثاني: في الفتاوى والأجوبة',
        description: "Réponses juridiques (Fiqh), éclaircissements doctrinaux ('Aqīda), règles des awrād et tafsīr.",
        sub_sections: ['Jurisprudence (Fiqh)', "Doctrine ('Aqīda)", 'Règles des Awrād (Lazim, Wazifa, Hadra)', 'Explications de versets & hadiths'],
      },
      {
        title_phonetic: 'Al-Bāb ath-Thālith : Fī al-Khuṭab',
        title_ar: 'الباب الثالث: في الخطب',
        description: 'Sermons du vendredi, sermons des deux fêtes (ʿĪd) et discours des grands rassemblements.',
        sub_sections: ['Khuṭab al-Jumuʿa (Vendredi)', "Sermons des deux fêtes ('Īd al-Fiṭr & 'Īd al-Aḍḥā)", 'Discours Mawlid & Gamou'],
      },
      {
        title_phonetic: "Al-Bāb ar-Rābi' : Fī al-Ad'iya wal-Fawā'id",
        title_ar: 'الباب الرابع: في الأدعية والفوائد',
        description: 'Invocations choisies, litanies (Aḥzāb), enseignements spirituels et correspondances.',
        sub_sections: ["Invocations (Ad'iya)", 'Litanies (Aḥzāb)', "Enseignements (Fawā'id)", 'Correspondances diplomatiques'],
      },
      {
        title_phonetic: 'Ziyādat al-Jawāhir (Supplément)',
        title_ar: 'زيادة الجواهر',
        description: 'Nouvelles lettres retrouvées, maximes (Ḥikam), discours sur l’unité africaine et fatwas.',
        sub_sections: ['Lettres complémentaires', 'Maximes et sagesses (Ḥikam)', 'Discours sur l’unité africaine & éducation', 'Compléments de fatwas'],
      },
    ],
  },
  {
    id: 'kashif-al-ilbas',
    number: '04',
    title_phonetic: 'Kāshif al-Ilbās',
    title_ar: 'كَاشِفُ الإِلْبَاس',
    title_fr: 'Le Dévoilement des Ambiguïtés',
    description: 'Traité fondamental divisé en une introduction, plusieurs grands chapitres (Abwāb) et une conclusion.',
    cover_color: 'from-teal-800 to-neutral-900',
    items: [
      {
        title_phonetic: 'Muqaddima (Introduction)',
        title_ar: 'المقدمة',
        description: 'Causes de la rédaction du livre, définition de la Fayḍa Tijaniyya et preuves de son avènement.',
        sub_sections: ['Causes de la rédaction', 'Définition de la Fayḍa Tijaniyya', 'Preuves de son avènement'],
      },
      {
        title_phonetic: 'Bāb fī at-Taṣawwuf wa Ḥaqīqatihi',
        title_ar: 'باب في التصوف وحقيقته',
        description: 'Légitimité du soufisme par le Coran et la Sunna, distinction entre Sharīʿa et Ḥaqīqa.',
        sub_sections: ['Légitimité par le Coran et la Sunna', 'Sharīʿa (la lettre) et Ḥaqīqa (la réalité intérieure)'],
      },
      {
        title_phonetic: 'Bāb fī at-Tarbiya ar-Rūḥiyya',
        title_ar: 'باب في التربية الروحية',
        description: "Étapes de l'éducation spirituelle, Sulūk, Fatḥ, Maʿrifa et Fanāʾ.",
        sub_sections: ['Cheminement (Sulūk)', 'Ouverture spirituelle (Fatḥ)', 'Connaissance directe (Maʿrifa)', 'Extinction en Dieu (Fanāʾ)'],
      },
      {
        title_phonetic: "Bāb fī adh-Dhikr wa Faḍā'ilihi",
        title_ar: 'باب في الذكر وفضائله',
        description: 'Mérites du rappel de Dieu, conditions du dhikr, Ṣalāt al-Fātiḥi, Jawharat al-Kamāl et Ḥaḍra.',
        sub_sections: ['Mérites et conditions du Dhikr', 'Ṣalāt al-Fātiḥi & Jawharat al-Kamāl', 'Ḥaḍrat al-Jumuʿa'],
      },
      {
        title_phonetic: 'Bāb fī Radd ash-Shubahāt',
        title_ar: 'باب في رد الشبهات',
        description: 'Réponses détaillées aux objections sur les Shaṭaḥāt, la vision du Prophète ﷺ et la Ziyāra.',
        sub_sections: ['Paroles extatiques (Shaṭaḥāt)', 'Vision du Prophète ﷺ à l’état de veille', 'Visite des saints (Ziyāra) & attachement au Cheikh'],
      },
      {
        title_phonetic: 'Khātima : Fī al-Ijāzāt was-Silsila',
        title_ar: 'خاتمة في الإجازات والسلسلة',
        description: 'Chaînes de transmission spirituelle (Asānīd) et diplômes d’autorisation (Ijāzāt).',
        sub_sections: ['Chaînes de transmission (Asānīd)', "Diplômes d'autorisation (Ijāzāt)"],
      },
    ],
  },
  {
    id: 'ouvrages-independants',
    number: '05',
    title_phonetic: 'Ouvrages Indépendants',
    title_ar: 'مُؤَلَّفَاتٌ مُسْتَقِلَّة',
    title_fr: 'Poésie didactique, Fiqh, Voyages & Tafsīr',
    description: 'Livres autonomes à part entière avec leurs propres subdivisions internes.',
    cover_color: 'from-emerald-900 to-stone-900',
    items: [
      {
        title_phonetic: 'Rūḥ al-Adab',
        title_ar: 'روح الأدب',
        description: 'Poème didactique unique de 126 vers découpé par thèmes spirituels.',
        sub_sections: [
          "L'intention et la recherche du savoir",
          'Le respect du Maître (Cheikh)',
          'La compagnie des véridiques',
          "La lutte contre l'ego (Nafs)",
          'Les bonnes manières (Adab)',
        ],
      },
      {
        title_phonetic: "Raf' al-Malām 'amman Rafa'a wa Qabaḍa",
        title_ar: 'رفع الملام عمن رفع وقبض',
        description: 'Traité juridique sur le Qabḍ (mains sur la poitrine durant la prière).',
        sub_sections: [
          'Introduction sur la divergence juridique (Ikhtilāf)',
          'Preuves par les hadiths authentiques sur le Qabḍ',
          'Avis des quatre écoles juridiques (rite Malikite)',
          'Réfutation des critiques & Conclusion',
        ],
      },
      {
        title_phonetic: 'Al-Bayān wa at-Tabyīn',
        title_ar: 'البيان والتبيين عن التجانية والتجانيين',
        description: 'Ouvrage de référence sur Cheikh Ahmed Tijane et la Tariqa Tijaniyya.',
        sub_sections: [
          'Biographie de Cheikh Ahmed Tijane',
          'Piliers et conditions de la Tariqa',
          'Réponses aux critiques contre la voie',
          'Mérites de ses disciples',
        ],
      },
      {
        title_phonetic: 'Maqāmāt ad-Dīn ath-Thalāth',
        title_ar: 'مقامات الدين الثلاث',
        description: 'Traité basé sur le hadith de Jibrîl divisé en 3 stations.',
        sub_sections: [
          '1. Maqām al-Islām (Soumission extérieure et actes)',
          '2. Maqām al-Īmān (La foi et les croyances)',
          '3. Maqām al-Iḥsān (Excellence spirituelle et contemplation)',
        ],
      },
      {
        title_phonetic: 'Al-Riḥla al-Ḥijāziyya al-Ūlā',
        title_ar: 'الرحلة الحجازية الأولى',
        description: 'Chronologie étape par étape de son premier pèlerinage aux Lieux Saints.',
        sub_sections: [
          'Départ de Kaolack & Traversée maritime',
          'Arrivée à Djeddah & La Mecque (Rites du Ḥajj)',
          'Médine et la visite au Prophète ﷺ',
          'Rencontres avec les savants du Hedjaz & Retour',
        ],
      },
      {
        title_phonetic: 'Fī Riyāḍ at-Tafsīr lil-Qurʾān al-Karīm',
        title_ar: 'في رياض التفسير للقرآن الكريم',
        description: 'Exégèse coranique en 6 volumes couvrant les 114 sourates du Coran.',
        sub_sections: [
          'Volume 1 (Al-Fātiḥa à An-Nisāʾ)',
          'Volume 2 (Al-Māʾida à At-Tawba)',
          'Volume 3 (Yūnus à Al-Kahf)',
          'Volume 4 (Maryam à Al-Qaṣaṣ)',
          'Volume 5 (Al-ʿAnkabūt à Al-Ḥujurāt)',
          'Volume 6 (Qāf à An-Nās)',
        ],
      },
    ],
  },
];
