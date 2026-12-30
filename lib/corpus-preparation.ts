import type {CorpusPoem} from "./editorial";
export type InputCorpus={poems:CorpusPoem[];collection?:Record<string,unknown>;schema_version?:unknown;import_notes?:unknown};
export type PreparationRow={poem:CorpusPoem;position:number;label:string;total:number;phonetic:number;fr:number;en:number;numberingIssue:boolean;classificationMissing:boolean;similar:boolean};
const present=(s:unknown)=>typeof s==="string"&&!!s.trim();
export const searchKey=(s:unknown)=>String(s??"").normalize("NFD").replace(/\p{M}|ـ/gu,"").replace(/\s+/g," ").trim().toLowerCase();
const incipit=(p:CorpusPoem)=>searchKey(p.incipit_ar||p.verses[0]?.arabic);
export function prepareRows(poems:CorpusPoem[]):PreparationRow[]{
 const occurrences=new Map<string,number>();for(const p of poems){const k=incipit(p);if(k)occurrences.set(k,(occurrences.get(k)||0)+1);}
 return poems.map((poem,i)=>({poem,position:typeof poem.position==="number"&&Number.isInteger(poem.position)?poem.position:i+1,label:typeof poem.letter_label_original==="string"?poem.letter_label_original:"",total:poem.verses.length,phonetic:poem.verses.filter(v=>present(v.transliteration)).length,fr:poem.verses.filter(v=>present(v.translations.fr)).length,en:poem.verses.filter(v=>present(v.translations.en)).length,numberingIssue:poem.verses.some(v=>v.source_number!=null&&String(v.source_number)!==String(v.position)),classificationMissing:!present(poem.diwan_id),similar:(occurrences.get(incipit(poem))||0)>1}));
}
export function prepareSummary(rows:PreparationRow[]){
 return rows.reduce((acc,r)=>({poems:acc.poems+1,total:acc.total+r.total,phonetic:acc.phonetic+r.phonetic,fr:acc.fr+r.fr,en:acc.en+r.en,unclassified:acc.unclassified+Number(r.classificationMissing),numbering:acc.numbering+Number(r.numberingIssue),similar:acc.similar+Number(r.similar)}),{poems:0,total:0,phonetic:0,fr:0,en:0,unclassified:0,numbering:0,similar:0});
}
export function parseEnvelope(raw:unknown,poems:CorpusPoem[]):InputCorpus{
 const data=raw&&typeof raw==="object"&&!Array.isArray(raw)?raw as Record<string,unknown>:{};
 const collection=data.collection&&typeof data.collection==="object"&&!Array.isArray(data.collection)?data.collection as Record<string,unknown>:undefined;
 return {poems,collection,schema_version:data.schema_version,import_notes:data.import_notes};
}
// Preserve source metadata in each private draft even when the importer stores one poem at a time.
export function draftPoems(input:InputCorpus,selected:CorpusPoem[]):CorpusPoem[]{
 return selected.map(p=>p.source_provenance||!input.collection?p:{...p,source_provenance:{collection:input.collection,schema_version:input.schema_version??null,import_notes:input.import_notes??null}});
}
export function selectionJSON(input:InputCorpus,selected:CorpusPoem[]){
 return JSON.stringify({...input,poems:draftPoems(input,selected)},null,2);
}
// Guard spreadsheet formula evaluation for data supplied by authors.
const cell=(s:unknown)=>{let t=String(s??"");if(/^\s*[=+@-]|^[\t\r]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';};
export function reviewCSV(input:InputCorpus,rows:PreparationRow[],existing:Record<string,string>|null){
 const header=["identifiant_source","position_source","titre_arabe","incipit_arabe","rubrique_originale","diwan_id_original","vers","phonétique_disponible","fr_disponible","en_disponible","numerotation_a_verifier","incipit_similaire","etat_base","fichier_source","edition_source","diwan_verifie","rubrique_verifiee","reference_page","droits_verifies","note_relecteur"];
 return "\ufeff"+[header,...rows.map(r=>[r.poem.id,r.position,r.poem.title_ar,r.poem.incipit_ar,r.label,r.poem.diwan_id,r.total,r.phonetic,r.fr,r.en,r.numberingIssue?"oui":"non",r.similar?"oui":"non",existing?(existing[r.poem.id]||"absent"):"non comparé",input.collection?.source_filename,input.collection?.source_edition,"","","","",""])].map(l=>l.map(cell).join(";")).join("\r\n");
}
