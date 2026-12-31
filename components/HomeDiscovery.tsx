"use client";
import {useEffect,useRef,useState} from "react";
import {ChevronLeft,ChevronRight,BookOpen} from "lucide-react";
import Link from "./SmartLink";
import {useInterfaceLanguage} from "./InterfaceLanguage";
import {useMobile} from "./MobileProvider";
import {bookHref,cardTitle,groupBooks,fallbackBooks,type BookCard,type PopularRow} from "../lib/discovery-v10";
import {editorialItem,loadCatalogue,recommendCatalogue,title,author,type CatalogueItem} from "../lib/catalogue";
import {readLocal,storageKeys} from "../lib/reading";
import {editorialDisplay} from "../lib/editorial-display";
import {configured} from "../lib/supabase-config";
import CoverArt from "./CoverArt";
import css from "./HomeDiscovery.module.css";

function Rail({books,label}:{books:BookCard[];label:string}){
 const ref=useRef<HTMLDivElement>(null);
 const mobile=useMobile();
 const move=(n:number)=>ref.current?.scrollBy({left:n*(ref.current.clientWidth*.8),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 return <div className={css.group}><div className={css.heading}><h3>{label}</h3>{books.length>2&&<div className={css.nav}><button type="button" aria-label={label+" ←"} onClick={()=>move(-1)}><ChevronLeft size={17}/></button><button type="button" aria-label={label+" →"} onClick={()=>move(1)}><ChevronRight size={17}/></button></div>}</div><div ref={ref} className={css.rail} role="region" tabIndex={0} aria-label={label}>{books.map(b=><Link className={css.card} key={b.kind+":"+b.id} href={bookHref(b)}><div className={css.cover}><CoverArt url={b.cover_url||undefined} enabled={mobile.ready&&!mobile.dataSaver}/>{b.title_ar&&<span className={css.ar} lang="ar" dir="rtl">{editorialDisplay(b.title_ar).arabic||b.title_ar}</span>}{(!b.title_ar||b.title_ar!==cardTitle(b))&&<strong dir="auto">{cardTitle(b)}</strong>}</div><span className={css.name} dir="auto">{cardTitle(b)}</span>{b.kind==="text"&&editorialDisplay(b.title).excerpt&&<small className={css.meta}>Extrait</small>}</Link>)}</div></div>;
}
export function PopularList({rows}:{rows:PopularRow[]}){
 return <div className={css.list}>{rows.map(r=>{const w=editorialItem(r);return <Link key={r.id} href={w.href}><BookOpen size={21}/><div><strong dir="auto">{title(w)}</strong><small>{w.sub_collection||w.collection} · {r.reads} lecture{r.reads===1?"":"s"}</small></div><ChevronRight size={16}/></Link>})}</div>;
}
export default function HomeDiscovery({items}:{items:CatalogueItem[]}){
 const {tr}=useInterfaceLanguage();
 const mobile=useMobile();
 const [popularStatus,setPopularStatus]=useState<"loading"|"ready"|"error">("loading");
 const [books,setBooks]=useState<BookCard[]|null>(null),[popular,setPopular]=useState<PopularRow[]>([]),[curated,setCurated]=useState<BookCard[]>([]),[personal,setPersonal]=useState<CatalogueItem[]>([]);
 useEffect(()=>{if(!configured){setPopularStatus("error");return;}let live=true;void(async()=>{try{const {getSupabase}=await import("../lib/supabase");const db=getSupabase();const [b,p,c]=await Promise.all([db.rpc("fayda_home_books_v10").range(0,999),db.rpc("fayda_popular_v10",{admin_only:false}).limit(5),db.rpc("fayda_curated_v10").limit(12)]);if(!live)return;if(!b.error)setBooks(b.data||[]);if(!p.error){setPopular(p.data||[]);setPopularStatus("ready");}else setPopularStatus("error");if(!c.error)setCurated(c.data||[]);}catch{if(live)setPopularStatus("error");}})();return()=>{live=false};},[]);
 useEffect(()=>{if(!configured||!mobile.ready||mobile.dataSaver||readLocal<boolean>("fayda_v8_recommend",false)!==true)return;let live=true;void(async()=>{try{const f=readLocal<string[]>("fayda_v2_favorites",[]),r=Object.keys(readLocal<Record<string,unknown>>(storageKeys.progress,{})),i=readLocal<string[]>("fayda_v8_interests",[]);if(!Array.isArray(f)||!Array.isArray(i)||!(f.length||r.length||i.length))return;const {getSupabase}=await import("../lib/supabase");const result=await loadCatalogue(getSupabase(),60);if(live)setPersonal(recommendCatalogue(result.items,f,r,i,5).filter(x=>x.score>1).map(x=>x.work));}catch{}})();return()=>{live=false};},[mobile.ready,mobile.dataSaver]);
 const groups=groupBooks(books??fallbackBooks(items));
 return <>
 {groups.length>0&&<section className={css.shelf}><div className={css.heading}><h2>{tr("Le patrimoine de la Fayḍa","The heritage of the Fayḍa","تراث الفيضة")}</h2><Link href="/bibliotheque-patrimoine">{tr("Tout voir","See all","عرض الكل")} ›</Link></div>{groups.map(g=><Rail key={g.name} books={g.books} label={g.name}/>)}</section>}
 <section className={css.shelf}><div className={css.heading}><h2>{tr("Les plus lus","Most read","الأكثر قراءة")}</h2><Link href="/lectures-populaires">{tr("Tout voir","See all","عرض الكل")} ›</Link></div>{popular.length?<PopularList rows={popular}/>:<p className={css.meta}>{popularStatus==="error"?tr("Classement indisponible pour le moment.","Ranking currently unavailable.","الترتيب غير متاح حاليا."):popularStatus==="loading"?tr("Chargement…","Loading…","جار التحميل…"):tr("Le classement apparaîtra dès que suffisamment de lectures volontaires auront été enregistrées.","Rankings will appear once enough voluntary reads are recorded.","سيظهر الترتيب بعد تسجيل عدد كافٍ من القراءات الطوعية.")}</p>}</section>
 {curated.length>0&&<section className={css.shelf}><h2>{tr("À découvrir","Discover","للاكتشاف")}</h2><Rail label={tr("Sélection éditoriale","Editorial selection","اختيارات التحرير")} books={curated}/></section>}
 {personal.length>0&&<section className={css.shelf}><div className={css.heading}><h2>{tr("Pour toi","For you","لك")}</h2><Link href="/explorer">{tr("Préférences","Preferences","التفضيلات")} ›</Link></div><div className={css.list}>{personal.map(w=><Link href={w.href} key={w.source+":"+w.id}><BookOpen size={20}/><div><strong dir="auto">{title(w)}</strong><small>{author(w)} · {w.collection}</small></div><ChevronRight size={16}/></Link>)}</div></section>}
 </>;
}
