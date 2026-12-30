export type Field="all"|"ar"|"phonetic"|"fr"|"en";
export type Source={id:string;title:string;author:string;collection:string;edition?:{book_title?:string;source_reference?:string;book_reference?:string};poem:{title_ar:string;verses:{id:string;position:number;arabic:string;transliteration?:string|null;translations:{fr?:string|null;en?:string|null}}[]}};
export type Evidence={workId:string;title:string;author:string;collection:string;reference:string;passageId:string;position:number;arabic:string;phonetic:string;fr:string;en:string;score:number;matched:Field};
const stop=new Set("a au aux de des du le la les un une et en est ce ces dit disent dire texte textes parle parler expliquer explique signifie signification passage passages vers trouver cherche rechercher sujet que qui quel quelle quels quelles quoi comment dans sur par pour avec je tu nous vous il elle se son sa ses sont me mon ma mes the an and or is are was were what which where how who of to in on for with from does do did about i you he she it they can tell me say says text texts passage passages meaning mean explain find show في من عن على الى ما ماذا كيف هل هو هي هذا هذه يقول قول النص نص معنى اشرح ابحث".split(" "));
export function normalize(s:string){return s.normalize("NFKD").replace(/\p{M}/gu,"").replace(/ـ/g,"").replace(/ى/g,"ي").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();}
export function terms(q:string){return [...new Set(normalize(q).split(" ").filter(x=>x.length>=2&&!stop.has(x)))].slice(0,5);}
export function rankedCandidates(groups:{id:string}[][]){const score=new Map<string,number>();groups.forEach((g,i)=>{for(const id of new Set(g.map(x=>x.id)))score.set(id,(score.get(id)||0)+(i===0?3:1));});return [...score].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,12).map(([id])=>id);}
export function findEvidence(rows:Source[],q:string,field:Field="all",limit=12):Evidence[]{
 const phrase=normalize(q),words=terms(q);if(!words.length||phrase.length<2)return [];
 const results:Evidence[]=[];
 for(const row of rows){if(!Array.isArray(row.poem?.verses))continue;
  for(const v of row.poem.verses){if(!v||typeof v.id!=="string"||typeof v.arabic!=="string")continue;
   const all={ar:v.arabic,phonetic:v.transliteration||"",fr:v.translations?.fr||"",en:v.translations?.en||""};
   let best=0,matched:Field="all";
   for(const [lang,raw] of Object.entries(all)){if(field!=="all"&&field!==lang)continue;if(typeof raw!=="string")continue;
    const norm=normalize(raw),tokens=new Set(norm.split(" "));if(!norm)continue;
    const hits=words.filter(w=>tokens.has(w)||(/[\u0600-\u06ff]/.test(w)&&w.length>=3&&norm.includes(w))).length;
    const exact=(" "+norm+" ").includes(" "+phrase+" ");
    if(!exact&&hits<Math.max(1,Math.ceil(words.length*.6)))continue;
    const score=(exact?100:0)+hits*10+(hits===words.length?7:0);
    if(score>best){best=score;matched=lang as Field;}
   }
   if(best)results.push({workId:row.id,title:row.title,author:row.author,collection:row.edition?.book_title||row.collection,reference:row.edition?.source_reference||row.edition?.book_reference||"",passageId:v.id,position:v.position,arabic:all.ar,phonetic:all.phonetic,fr:all.fr,en:all.en,score:best,matched});
  }
 }
 return results.sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title)||a.position-b.position).slice(0,limit);
}

// Small editorial-neutral thesaurus: alternative search words, never religious equivalences.
export const themes=[
 {id:"patience",label:"Patience",words:["patience","patient","endurance","الصبر","صبر","steadfastness"]},
 {id:"knowledge",label:"Connaissance",words:["connaissance","science","savoir","knowledge","علم","العلم"]},
 {id:"love",label:"Amour",words:["amour","love","محبة","المحبة","حب"]},
 {id:"gratitude",label:"Gratitude",words:["gratitude","remerciement","thankfulness","شكر","الشكر"]},
 {id:"prayer",label:"Invocation",words:["invocation","supplication","دعاء","الدعاء"]},
 {id:"remembrance",label:"Zikr",words:["zikr","dhikr","ذكر","الذكر","remembrance"]},
 {id:"mercy",label:"Miséricorde",words:["miséricorde","mercy","رحمة","الرحمة"]},
 {id:"sincerity",label:"Sincérité",words:["sincérité","sincerity","اخلاص","الإخلاص"]}
] as const;
export function thematicWords(q:string,field:Field){
 const words=terms(q);const relevant=themes.filter(t=>t.words.some(x=>words.includes(normalize(x))));
 const candidates=relevant.flatMap(t=>[...t.words]).filter(w=>!words.includes(normalize(w))&&(field==="all"||(field==="ar"?/[\u0600-\u06ff]/.test(w):!/[\u0600-\u06ff]/.test(w))));
 return [...new Set(candidates)].slice(0,5);
}
export function thematicEvidence(rows:Source[],q:string,field:Field="all",expanded:string[]=[]){
 const found=findEvidence(rows,q,field).map(h=>({...h,related:false}));
 const exact=new Set(found.map(h=>h.workId+":"+h.passageId));
 const related=expanded.flatMap(word=>findEvidence(rows,word,field).map(h=>({...h,related:true}))).filter(h=>!exact.has(h.workId+":"+h.passageId));
 const unique=new Map<string,typeof related[number]>();for(const h of related){const k=h.workId+":"+h.passageId;if(!unique.has(k))unique.set(k,h);}
 return [...found,...unique.values()].slice(0,12);
}
