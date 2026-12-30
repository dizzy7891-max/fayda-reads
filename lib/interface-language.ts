export const languages=[["fr","Français"],["en","English"],["ar","العربية"]] as const;
export type InterfaceLanguage=typeof languages[number][0];
export const languageKey="fayda-interface-v47";
export const copy={
 fr:{home:"Accueil",discover:"Découvrir",write:"Écrire",library:"Bibliothèque",profile:"Profil",title:"Lire, écrire et transmettre.",subtitle:"Le patrimoine de la Fayḍa et les voix de ses condisciples.",explore:"Découvrir les œuvres",heritage:"Patrimoine",writings:"Écrits",audio:"Zikr & audio",clubs:"Clubs",study:"Apprentissage",translation:"Traductions",space:"Tous mes espaces",following:"Abonnements",stats:"Statistiques",offline:"Hors connexion",settings:"Langue de navigation"},
 en:{home:"Home",discover:"Discover",write:"Write",library:"Library",profile:"Profile",title:"Read, write and pass on knowledge.",subtitle:"The heritage of the Fayḍa and the voices of its disciples.",explore:"Explore the works",heritage:"Heritage",writings:"Writings",audio:"Dhikr & audio",clubs:"Clubs",study:"Learning",translation:"Translations",space:"All my spaces",following:"Following",stats:"Statistics",offline:"Offline",settings:"Navigation language"},
 ar:{home:"الرئيسية",discover:"اكتشف",write:"اكتب",library:"المكتبة",profile:"الملف الشخصي",title:"اقرأ واكتب وانقل المعرفة.",subtitle:"تراث الفيضة وأصوات مريديها.",explore:"اكتشف المؤلفات",heritage:"التراث",writings:"الكتابات",audio:"الذكر والصوتيات",clubs:"النوادي",study:"التعلّم",translation:"الترجمات",space:"كل مساحاتي",following:"المتابَعون",stats:"الإحصاءات",offline:"دون اتصال",settings:"لغة التنقل"},
} as const;
export function cleanLanguage(v:unknown):InterfaceLanguage{return languages.some(x=>x[0]===v)?v as InterfaceLanguage:"fr";}
