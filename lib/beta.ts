export const betaChecks=[
 ["navigation","Trouver une œuvre avec la recherche"],
 ["reader","Lire et changer de langue"],
 ["practice","Mémoriser et retrouver une révision"],
 ["offline","Ouvrir un texte téléchargé sans connexion"],
 ["community","Consulter ou préparer une publication"],
 ["accessibility","Naviguer au clavier ou avec les réglages d’accessibilité"]
] as const;
export type TestStatus="untested"|"ok"|"issue";
export type BetaReport={version:"9.7";device:string;checks:Record<string,TestStatus>;severity:"suggestion"|"minor"|"blocking";steps:string;expected:string;actual:string};
export const initialBeta:BetaReport={version:"9.7",device:"",checks:{},severity:"suggestion",steps:"",expected:"",actual:""};
export function betaText(r:BetaReport){return ["FaydaReads — retour bêta V"+r.version,"Appareil : "+(r.device||"Non précisé"),...betaChecks.map(([id,label])=>label+" : "+({ok:"Réussi",issue:"Problème",untested:"Non testé"}[r.checks[id]||"untested"])),"Priorité : "+({suggestion:"Suggestion",minor:"Gêne",blocking:"Bloquant"}[r.severity]),"Étapes : "+r.steps,"Attendu : "+r.expected,"Observé : "+r.actual].join("\n");}
