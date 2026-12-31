import {editorialDisplay,editorialTitleTranscription} from "./editorial-display";
import type {PublicBookRow} from "./public-reading";
import {publicStructure,sectionPath,sectionLabel,type LibrarySection,type Placement} from "./library-structure";

export function bookTextTitle(row:PublicBookRow){
 const display=editorialDisplay(row.title,row.author);
 const transcription=editorialTitleTranscription(row.title,{
  incipit_ar:row.incipit_ar,incipit_transliteration:row.incipit_transliteration,
  verses:row.first_arabic?[{arabic:row.first_arabic,transliteration:row.first_phonetic}]:[]
 });
 return {title:display.arabic||display.title,arabic:!!display.arabic,transcription:transcription!==display.arabic?transcription:undefined};
}
export const bookSearchKey=(value:string)=>value.normalize("NFKD").replace(/[\p{M}ـ\p{Cf}]/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
export function bookContents(rows:PublicBookRow[],sections:LibrarySection[],placements:Placement[],query:string,selected:string){
 const visible=sections.filter(s=>s.status==="published");
 const byText=new Map(placements.map(p=>[p.corpus_id,p.section_id]));
 const groups=publicStructure(rows,visible,placements);
 const keys=new Map(groups.flatMap(g=>g.rows.map(r=>[r.id,g.key] as const)));
 const counts=new Map<string,number>();
 const titles=new Map(rows.map(row=>[row.id,bookTextTitle(row)]));
 const words=bookSearchKey(query).split(" ").filter(Boolean);
 const shown=rows.filter(row=>{
  const path=sectionPath(byText.get(row.id)||"",visible);
  path.forEach(s=>counts.set(s.id,(counts.get(s.id)||0)+1));
  const t=titles.get(row.id)!;
  const haystack=bookSearchKey([t.title,t.transcription,row.edition.chapter,row.edition.section,...path.map(sectionLabel)].filter(Boolean).join(" "));
  return (!selected||keys.get(row.id)===selected||path.some(s=>"section:"+s.id===selected))&&words.every(word=>haystack.includes(word));
 });
 return {shown,groups:publicStructure(shown,visible,placements),allGroups:groups,counts,titles};
}
