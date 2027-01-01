import {bookHref,collectionName,groupBooks,type BookCard} from "./discovery-v10";
import {normalize} from "./catalogue";
import {sectionPath,type LibrarySection,type Placement} from "./library-structure";
import type {PublicBookRow} from "./public-reading";

export type ChapterCard=BookCard&{sectionId:string;shortTitle:string;shortArabic?:string;bookId:string};
export type RailCard=BookCard|ChapterCard;
export const isChapter=(b:RailCard):b is ChapterCard=>"sectionId" in b;
export const railHref=(b:RailCard)=>isChapter(b)?"/ouvrage/"+encodeURIComponent(b.bookId)+"?rubrique="+encodeURIComponent(b.sectionId)+"#sommaire":bookHref(b);
export const canExpand=(b:BookCard)=>b.kind==="book"&&collectionName(b.collection)!=="Dawâwîn as-Sitta";

// Display aliases only, from the supplied Al-Jamiu hierarchy. Never modify the source records.
const aliases = [
 [
  "Jabr al-Kasr fî Madhi Chafî'i Yawm al-Hashr",
  "Jabr al-Kasr",
  "جَبْرُ الْكَسْرِ"
 ],
 [
  "Tuhfat Atyab al-Anfâs fî Madhi al-Qutb Sîdî Abî al-'Abbâs",
  "Tuhfat Atyab al-Anfâs",
  "تُحْفَةُ أَطْيَبِ الْأَنْفَاسِ"
 ],
 [
  "Jalâ' as-Sudûr fî Madhi ach-Chuyûkh al-Buhûr wa Marâthîhim",
  "Jalâ' as-Sudûr",
  "جَلَاءُ الصُّدُورِ"
 ],
 [
  "Nawâdir al-Hikam li-Sâhib Jâmi' al-Kalim wa Wasâyâ al-Murîdîn",
  "Nawâdir al-Hikam",
  "نَوَادِرُ الْحِكَمِ"
 ],
 [
  "Miftâh al-'Atiyyah fî al-Istighâthât bi-Khayr al-Bariyyah",
  "Miftâh al-'Atiyyah",
  "مِفْتَاحُ الْعَطِيَّةِ"
 ],
 [
  "Al-Kibrît al-Ahmar fî at-Tawassul bi-Awâ'il as-Suwar",
  "Al-Kibrît al-Ahmar",
  "الْكِبْرِيتُ الْأَحْمَرُ"
 ],
 [
  "Tayyib al-Anfâs fî Madâ'ih al-Khatm Abî al-'Abbâs",
  "Tayyib al-Anfâs",
  "طَيِّبُ الْأَنْفَاسِ"
 ]
];
export function chapterDisplay(title:string,collection:string,bookTitle:string,arabic?:string|null){
 const jamiu=/jamiu|jami.*jawami/.test(normalize(bookTitle+" "+collection).replace(/'/g,""));
 const alias=jamiu?aliases.find(a=>normalize(a[0])===normalize(title)):undefined;
 return {shortTitle:alias?.[1]||title,shortArabic:alias?.[2]||arabic||undefined};
}
export function chapterCards(book:BookCard,index:{rows:PublicBookRow[];sections:LibrarySection[];placements:Placement[]}):ChapterCard[]{
 if(!canExpand(book))return [];
 const visible=index.sections.filter(s=>s.book_id===book.id&&s.status==="published");
 const placements=new Map(index.placements.filter(p=>p.book_id===book.id).map(p=>[p.corpus_id,p.section_id]));
 const counts=new Map<string,number>();
 for(const row of index.rows){
  if(row.edition?.book_id!==book.id)continue;
  const root=sectionPath(placements.get(row.id)||"",visible)[0];
  if(root?.kind==="chapter")counts.set(root.id,(counts.get(root.id)||0)+1);
 }
 return visible.filter(s=>s.parent_id===null&&s.kind==="chapter"&&counts.has(s.id))
  .sort((a,b)=>a.position-b.position||a.id.localeCompare(b.id))
  .map(s=>{
   return {id:s.id,sectionId:s.id,bookId:book.id,kind:"book",title:s.title,title_ar:s.title_ar||null,...chapterDisplay(s.title,book.collection,book.title,s.title_ar),author:book.author,collection:book.collection,text_count:counts.get(s.id)!};
  });
}
export function homeShelves(books:BookCard[],chapters:Record<string,ChapterCard[]>){
 const groups=groupBooks(books).flatMap(g=>{
  const normal=g.books.filter(b=>!chapters[b.id]?.length);
  const expanded=g.books.filter(b=>chapters[b.id]?.length).map(b=>({key:"book:"+b.id,label:g.books.length===1?g.name:b.title,cards:chapters[b.id] as RailCard[],whole:b}));
  return [...(normal.length?[{key:"group:"+g.name,label:g.name,cards:normal as RailCard[],whole:undefined}]:[]),...expanded];
 });
 const singles=groups.filter(g=>!g.whole&&g.cards.length===1&&g.label!=="Dawâwîn as-Sitta"&&g.cards[0].kind==="book");
 if(singles.length<2)return groups;
 const keys=new Set(singles.map(g=>g.key));
 return [...groups.filter(g=>!keys.has(g.key)),{key:"independent",label:"Autres ouvrages",cards:singles.flatMap(g=>g.cards),whole:undefined}];
}
