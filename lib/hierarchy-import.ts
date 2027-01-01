import {parseCorpus,type CorpusPoem} from "./editorial";
import {sectionKinds,type SectionKind} from "./library-structure";
type Node={key:string;parent_key?:string|null;kind:SectionKind;title:string;title_ar?:string;position:number;source_reference:string};
type Text={section_key:string;position:number;source_reference:string;poem:CorpusPoem};
export type Manifest={format:"fayda-library-v6";sections:Node[];texts:Text[]};
export function parseManifest(input:string):Manifest{
 if(new TextEncoder().encode(input).length>1900000)throw Error("Fichier trop volumineux (1,9 Mo maximum).");
 const m=JSON.parse(input);
 if(m?.format!=="fayda-library-v6"||!Array.isArray(m.sections)||m.sections.length<1||m.sections.length>100||!Array.isArray(m.texts)||m.texts.length<1||m.texts.length>200)throw Error("Format v6 attendu : 1–100 rubriques et 1–200 textes.");
 const keys=new Map<string,number>(),slots=new Set<string>(),positions=new Set<number>();
 const valid=(s:unknown,max:number)=>typeof s==="string"&&s.trim().length>0&&s.length<=max;
 const pos=(n:unknown)=>typeof n==="number"&&Number.isInteger(n)&&n>=1&&n<=1000000;
 for(const n of m.sections){
  if(!n||typeof n.key!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(n.key)||keys.has(n.key)||!sectionKinds.some(([k])=>k===n.kind)||!valid(n.title,150)||(n.title_ar!=null&&(typeof n.title_ar!=="string"||n.title_ar.length>150))||!valid(n.source_reference,1000)||!pos(n.position)||(n.parent_key!=null&&!keys.has(n.parent_key)))throw Error("Rubrique invalide : "+(n?.key||"?")+" (parent avant enfant).");
  const depth=(keys.get(n.parent_key)||0)+1, slot=(n.parent_key??"")+":"+n.position;
  if(depth>8||slots.has(slot))throw Error("Profondeur ou position en double : "+n.key);
  keys.set(n.key,depth);slots.add(slot);
 }
 for(const t of m.texts){if(!t||!keys.has(t.section_key)||!pos(t.position)||positions.has(t.position)||!valid(t.source_reference,1000))throw Error("Texte : classement, position unique ou source manquante.");positions.add(t.position);}
 parseCorpus(JSON.stringify(m.texts.map((t:Text)=>t.poem)));
 return m as Manifest;
}

// Read-only preflight; the atomic RPC remains the final authority.
export function importConflicts(m:Manifest,known:{source_id:string}[],occupied:{source_id:string;book_position?:number}[]){
 const ids=new Set(known.map(r=>r.source_id)),positions=new Set(occupied.map(r=>r.book_position));
 const duplicate=m.texts.filter(t=>ids.has(t.poem.id)).map(t=>t.poem.id);
 const collision=m.texts.filter(t=>positions.has(t.position)).map(t=>t.position);
 return [duplicate.length?"Identifiants déjà présents ("+duplicate.length+") : "+duplicate.slice(0,8).join(", "):"",collision.length?"Positions déjà occupées dans cet ouvrage ("+collision.length+") : "+collision.slice(0,12).join(", "):""].filter(Boolean);
}
export function importErrorMessage(message:string){
 if(/existing section not found/i.test(message))return "Import annulé : rubrique parente introuvable. Vérifie que l’ouvrage sélectionné est celui contenant le chapitre précédent (et non un doublon). Détail : "+message;
 if(/duplicate key|unique constraint/i.test(message))return "Import annulé : doublon ou position déjà occupée. Vérifie le fichier et les rubriques existantes. Détail : "+message;
 return "Import annulé : "+message;
}
