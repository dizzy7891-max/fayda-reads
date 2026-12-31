export const sectionKinds = [
 ["volume","Tome"],["chapter","Chapitre"],["letter","Lettre alphabétique"],["section","Section"],
 ["surah","Sourate"],["stage","Étape de voyage"],["appendix","Annexe"],["part","Partie"]
] as const;
export type SectionKind=typeof sectionKinds[number][0];
export type LibrarySection={id:string;book_id:string;parent_id:string|null;kind:SectionKind;title:string;title_ar:string;position:number;source_reference:string;status:"draft"|"published";depth:number};
export type Placement={corpus_id:string;book_id:string;section_id:string};
export const sectionColumns="id,book_id,parent_id,kind,title,title_ar,position,source_reference,status,depth";
export function sectionPath(id:string,sections:LibrarySection[]):LibrarySection[]{
 const byId=new Map(sections.map(x=>[x.id,x])),path:LibrarySection[]=[],seen=new Set<string>();
 let cursor:string|null=id;
 while(cursor){const n=byId.get(cursor);if(!n||seen.has(cursor)||path.length>=8)return [];seen.add(cursor);path.unshift(n);cursor=n.parent_id;}
 if(path.some(n=>n.book_id!==path[0].book_id))return [];
 return path;
}
export function orderedSections(sections:LibrarySection[]){
 return sections.map(s=>({section:s,path:sectionPath(s.id,sections)})).filter(x=>x.path.length).sort((a,b)=>{
  for(let i=0;i<Math.min(a.path.length,b.path.length);i++){const d=a.path[i].position-b.path[i].position||a.path[i].id.localeCompare(b.path[i].id);if(d)return d;}
  return a.path.length-b.path.length;
 });
}
export const sectionLabel=(s:LibrarySection)=>s.title_ar&&s.title_ar!==s.title?s.title+" · "+s.title_ar:s.title;
export function publicStructure<T extends {id:string;edition:{chapter?:string;section?:string}}>(rows:T[],sections:LibrarySection[],placements:Placement[]){
 const visible=sections.filter(s=>s.status==="published"),byText=new Map(placements.map(p=>[p.corpus_id,p.section_id]));
 const groups=new Map<string,{label:string;rows:T[]}>();
 for(const r of rows){
  const path=sectionPath(byText.get(r.id)||"",visible);
  const label=path.length?path.map(sectionLabel).join(" / "):[r.edition.chapter,r.edition.section].filter(Boolean).join(" · ")||"Textes";
  const key=path.length?"section:"+path.at(-1)!.id:"legacy:"+label;
  const group=groups.get(key)||{label,rows:[]};group.rows.push(r);groups.set(key,group);
 }
 const order=new Map(orderedSections(visible).map((x,i)=>["section:"+x.section.id,i]));
 return [...groups.entries()].sort((a,b)=>(order.get(a[0])??Infinity)-(order.get(b[0])??Infinity)).map(([key,g])=>({key,...g}));
}

// Same deterministic sequence for the public contents and continuous reading.
export function orderBookTexts<T extends {id:string;edition:{position?:number;chapter?:string;section?:string}}>(rows:T[],sections:LibrarySection[],placements:Placement[]){
 const position=(r:T)=>Number.isSafeInteger(r.edition.position)&&r.edition.position!>0?r.edition.position!:Number.MAX_SAFE_INTEGER;
 const sorted=[...rows].sort((a,b)=>position(a)-position(b)||a.id.localeCompare(b.id));
 return publicStructure(sorted,sections,placements).flatMap(group=>group.rows);
}
export function adjacentBookTexts<T extends {id:string}>(rows:T[],id:string){
 const index=rows.findIndex(r=>r.id===id);
 return index<0?null:{previous:rows[index-1],next:rows[index+1],index,total:rows.length};
}
export function lastBookPosition<T extends {id:string}>(rows:T[],positions:Record<string,{updated:number;passageId:string}>){
 return rows.filter(row=>typeof positions["editorial:"+row.id]?.passageId==="string"&&Number.isFinite(positions["editorial:"+row.id]?.updated)).sort((a,b)=>positions["editorial:"+b.id].updated-positions["editorial:"+a.id].updated)[0];
}
