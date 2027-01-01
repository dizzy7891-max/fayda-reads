"use client";
import {LanguageSelector,useInterfaceLanguage} from "./InterfaceLanguage";
import MobileSettings from "./MobileSettings";
import PersonalReadingLibrary from "./PersonalReadingLibrary";
import PasswordAuth from "./PasswordAuth";
import HomeRail from "./HomeRail";
import CoverArt from "./CoverArt";
import {safeHttps} from "../lib/books";
import {useMobile} from "./MobileProvider";
import {editorialDisplay} from "../lib/editorial-display";
import {brandCover} from "../lib/brand";

import { useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "./SmartLink";
import { BookOpen, Bookmark, ChevronRight, Compass, Feather, House, LibraryBig, Search, UserRound, Plus, ArrowLeft, Trash2, Check, LogOut, Headphones, Users, Bell, ShieldCheck, SlidersHorizontal, List, LayoutGrid } from "lucide-react";
import styles from "./FaydaHome.module.css";
import {storageKeys,readerPath,type Position} from "../lib/reading";

const navigation = [
  { id: "home", label: "Accueil", icon: House },
  { id: "discover", label: "Découvrir", icon: Compass },
  { id: "write", label: "Écrire", icon: Feather },
  { id: "library", label: "Bibliothèque", icon: LibraryBig },
  { id: "profile", label: "Profil", icon: UserRound },
] as const;
type Page = typeof navigation[number]["id"];
type Draft = { id: string; title: string; category: string; chapters: { title: string; text: string }[]; updated: number };
type LastRead = { slug: string; title_ar: string; title_phonetic: string; title_fr: string; total_verses: number };
import HomeDiscovery from "./HomeDiscovery";
import ReadingStatsConsent from "./ReadingStatsConsent";
const categories = ["Poésie spirituelle", "Méditation", "Témoignage", "Enseignement", "Récit"];
import {configured} from "../lib/supabase-config";
import {loadCatalogue, title, author, matches, sourceLabels, favoriteKey, isHeading, type CatalogueItem as Work} from "../lib/catalogue";
const isCommunity = (work:Work)=>work.community;
const scopes = ["Tout","Patrimoine validé","Archives","Communauté"] as const;
function safeRead<T>(key: string, fallback: T): T { try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; } }
function safeWrite(key: string, data: unknown) { try { localStorage.setItem(key, JSON.stringify(data)); return true; } catch { return false; } }
function makeDraft(): Draft { return { id: globalThis.crypto?.randomUUID?.() || String(Date.now()), title: "", category: categories[0], chapters: [{ title: "Chapitre 1", text: "" }], updated: Date.now() }; }

export default function FaydaHome({initialPage="home",seed,initialType}:{initialPage?:Page;seed?:{items:Work[];scope:number;books?:import("../lib/discovery-v10").BookCard[]};initialType?:string}) {
  const {language,t,tr}=useInterfaceLanguage();
  const mobile=useMobile();const [fullCatalogue,setFullCatalogue]=useState(false);const sample=mobile.dataSaver&&!fullCatalogue;
  const [page, setPage] = useState<Page>(initialPage);
  const [audioOnly,setAudioOnly]=useState(initialType==="audio");
  const [loadedScope,setLoadedScope]=useState<number|null>(seed?.scope??null);
  const [retry,setRetry]=useState(0);
  // Home requests a bounded selection; discovery & personal favorites use the complete catalogue unless data saver is active.
  const requestLimit=page==="home"&&!fullCatalogue?18:sample?60:0;
  const needsCatalogue=["home","discover","library"].includes(page);
  const [works, setWorks] = useState<Work[]>(seed?.items??[]);
  const [loading, setLoading] = useState(configured&&!seed);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>(initialType==="valide"||initialType==="audio"?"Patrimoine validé":initialType==="archives"?"Archives":initialType==="communaute"?"Communauté":"Tout");
  const [excerptOnly,setExcerptOnly]=useState(false);
  const [collection,setCollection]=useState("Tout");
  const [subCollection,setSubCollection]=useState("Tout");
  const [section,setSection]=useState("Tout");
  const [showHeadings,setShowHeadings]=useState(false);
  const [limit,setLimit]=useState(48);
  const [view,setView]=useState<"list"|"grid">("list");
  const [sort,setSort]=useState<"title"|"edition">("title");
  const [filtersOpen,setFiltersOpen]=useState(false);
  const returnScroll=useRef<number|null>(null);
  const [readCount,setReadCount]=useState(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [last, setLast] = useState<LastRead | null>(null);
  const [lastPosition,setLastPosition]=useState<{id:string;position:Position}|null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [preview, setPreview] = useState(false);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [staffRole,setStaffRole]=useState<{id:string;role:string}|null>(null);
  const editorialRole=staffRole?.id===user?.id?staffRole?.role:null;
  const [publicIdentity,setPublicIdentity]=useState<{id:string;name:string}|null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
    setFavorites(safeRead("fayda_v2_favorites", []));
    setLast(safeRead("fayda_last_read", null));
    const positions=Object.entries(safeRead<Record<string,Position>>(storageKeys.progress,{})).sort((a,b)=>b[1].updated-a[1].updated);
    if(positions[0]){
      setLastPosition({id:positions[0][0],position:positions[0][1]});
      const completed=safeRead<Record<string,string[]>>(storageKeys.completed,{})[positions[0][0]];
      setReadCount(Array.isArray(completed)?Math.min(new Set(completed).size,positions[0][1].total):0);
    }
    setView(safeRead<string>("fayda_v12_catalogue_view","list")==="grid"?"grid":"list");
    setDrafts(safeRead("fayda_v2_drafts", []));
    if (location.hash === "#profil") setPage("profile");
    const saved=history.state?.faydaHomeView;
    if(saved&&saved.path===location.pathname+location.search&&navigation.some(n=>n.id===saved.page)){
      setPage(saved.page);setQuery(typeof saved.query==="string"?saved.query:"");setFilter(scopes.includes(saved.filter)?saved.filter:"Tout");
      setCollection(saved.collection||"Tout");setSubCollection(saved.subCollection||"Tout");setSection(saved.section||"Tout");
      setExcerptOnly(Boolean(saved.excerptOnly));setSort(saved.sort==="edition"?"edition":"title");setFiltersOpen(Boolean(saved.filtersOpen));returnScroll.current=typeof saved.scrollY==="number"?saved.scrollY:null;setShowHeadings(Boolean(saved.showHeadings));setAudioOnly(Boolean(saved.audioOnly));setLimit(Math.min(10000,Math.max(48,Number(saved.limit)||48)));
    }else if(initialPage==="discover"){const scope=new URLSearchParams(location.search).get("type");if(scope==="valide")setFilter("Patrimoine validé");else if(scope==="archives")setFilter("Archives");else if(scope==="communaute")setFilter("Communauté");else if(scope==="audio"){setFilter("Patrimoine validé");setAudioOnly(true);}}
    if(location.hash==="#profil")setPage("profile");else if(location.hash==="#bibliotheque")setPage("library");else if(location.hash==="#ecrire")setPage("write");
    setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialPage]);

  useEffect(()=>{
    if(!configured||!mobile.ready)return;
    let stopped=false;let unsubscribe:(()=>void)|undefined;
    void import("../lib/supabase").then(({getSupabase})=>{
      if(stopped)return;
      const {data:{subscription}}=getSupabase().auth.onAuthStateChange((_event,session)=>{if(!stopped)setUser(session?.user??null)});
      unsubscribe=()=>subscription.unsubscribe();
    }).catch(()=>{});
    return()=>{stopped=true;unsubscribe?.()};
  },[mobile.ready]);

  const accountId=user?.id;
  useEffect(()=>{
    if(!accountId)return;let stopped=false;
    void import("../lib/supabase").then(({getSupabase})=>getSupabase().from("fayda_profiles").select("display_name").eq("id",accountId).maybeSingle()).then(r=>{if(!stopped&&!r.error&&r.data?.display_name)setPublicIdentity({id:accountId,name:r.data.display_name});}).catch(()=>{});
    void import("../lib/supabase").then(({getSupabase})=>getSupabase().rpc("fayda_editorial_role")).then(r=>{if(!stopped)setStaffRole(!r.error&&["admin","editor","reviewer"].includes(r.data)?{id:accountId,role:r.data}:null);}).catch(()=>{if(!stopped)setStaffRole(null);});
    return()=>{stopped=true;};
  },[accountId]);

  useEffect(()=>{
    if(!configured||!mobile.ready||!ready||!needsCatalogue)return;
    // Reuse a broader result when returning to the lightweight home, except to respect a newly enabled data saver.
    if(loadedScope===requestLimit||(loadedScope===0&&requestLimit===18&&!mobile.dataSaver)||(loadedScope===60&&requestLimit===18&&mobile.dataSaver)){
      const timer=setTimeout(()=>setLoading(false),0);return()=>clearTimeout(timer);
    }
    let stopped=false;
    async function init(){
      if(!works.length)setLoading(true);setError("");
      try{
        const {getSupabase}=await import("../lib/supabase");
        const result=await loadCatalogue(getSupabase(),requestLimit||undefined,requestLimit===18);
        if(stopped)return;
        setWorks(result.items);setLoadedScope(requestLimit);
        if(result.errors.length)setError("Sources indisponibles : "+result.errors.join(", ")+". Les autres textes restent accessibles.");
      }catch{if(!stopped)setError("Connexion au catalogue impossible.")}
      finally{if(!stopped)setLoading(false)}
    }
    void init();return()=>{stopped=true};
  },[mobile.ready,mobile.dataSaver,ready,needsCatalogue,requestLimit,loadedScope,retry]);

  useEffect(()=>{
    if(!ready)return;
    history.replaceState({...history.state,faydaHomeView:{path:location.pathname+location.search,page,query,filter,collection,subCollection,section,showHeadings,audioOnly,limit,excerptOnly,sort,filtersOpen,scrollY:history.state?.faydaHomeView?.scrollY??0}},"",location.href);
  },[ready,page,query,filter,collection,subCollection,section,showHeadings,audioOnly,limit,excerptOnly,sort,filtersOpen]);

  useEffect(()=>{
    if(!ready||!mobile.ready||loading||loadedScope===null||returnScroll.current===null)return;
    const y=returnScroll.current;
    const frame=requestAnimationFrame(()=>{returnScroll.current=null;window.scrollTo({top:y,behavior:"instant"});});
    return()=>cancelAnimationFrame(frame);
  },[ready,mobile.ready,loading,loadedScope]);
  function rememberScroll(){if(history.state?.faydaHomeView)history.replaceState({...history.state,faydaHomeView:{...history.state.faydaHomeView,scrollY:window.scrollY}},"",location.href);}
  function resetFilters(){setFilter("Tout");setExcerptOnly(false);setAudioOnly(false);setCollection("Tout");setSubCollection("Tout");setSection("Tout");setShowHeadings(false);setLimit(48);}
  function navigate(next: Page) { returnScroll.current=null;if(history.state?.faydaHomeView)history.replaceState({...history.state,faydaHomeView:{...history.state.faydaHomeView,scrollY:0}},"",location.href);setSort("title");setFiltersOpen(false); setPage(next); setNotice(""); setQuery(""); setFilter("Tout"); setExcerptOnly(false); setCollection("Tout"); setSubCollection("Tout"); setSection("Tout"); setLimit(48); setShowHeadings(false); setAudioOnly(false);setPreview(false); window.scrollTo({top:0,behavior:"instant"}); }
  function discover(scope:string="Tout",audio=false){navigate("discover");setFilter(scope);setAudioOnly(audio);}
  function reloadCatalogue(){setLoadedScope(null);setRetry(n=>n+1);}
  function toggleFavorite(slug: string) {
    const next = favorites.includes(slug) ? favorites.filter(x => x !== slug) : [...favorites, slug];
    if (safeWrite("fayda_v2_favorites", next)) setFavorites(next); else setNotice("Impossible de sauvegarder les favoris sur cet appareil.");
  }
  function saveDraft() {
    if (!draft) return;
    const updated = { ...draft, updated: Date.now() };
    const next = [updated, ...drafts.filter(x => x.id !== updated.id)];
    if (safeWrite("fayda_v2_drafts", next)) { setDrafts(next); setDraft(updated); setNotice("Brouillon enregistré sur cet appareil."); }
    else setNotice("Impossible d’enregistrer. Copie ton texte avant de fermer.");
  }
  function editChapter(index: number, field: "title" | "text", val: string) {
    if (!draft) return;
    setDraft({ ...draft, chapters: draft.chapters.map((chapter, i) => i === index ? { ...chapter, [field]: val } : chapter) });
  }
  async function logout() {
    setAuthBusy(true);
    try { const {getSupabase}=await import("../lib/supabase");const supabase=getSupabase(); const { error } = await supabase.auth.signOut(); setNotice(error ? "Déconnexion impossible." : "Déconnecté."); }
    catch { setNotice("Déconnexion impossible."); } finally { setAuthBusy(false); }
  }

  const scoped=useMemo(()=>works.filter(w=>(!audioOnly||!!safeHttps(w.edition?.audio_url))&&(filter==="Tout"||(filter==="Communauté"?w.community:filter==="Patrimoine validé"?w.source==="editorial":w.source==="legacy"&&!w.community))),[works,filter,audioOnly]);
  const collections=[...new Set(scoped.map(w=>w.collection))].sort((a,b)=>a.localeCompare(b,"fr"));
  const inCollection=scoped.filter(w=>collection==="Tout"||w.collection===collection);
  const subCollections=[...new Set(inCollection.flatMap(w=>w.sub_collection?[w.sub_collection]:[]))].sort();
  const inSub=inCollection.filter(w=>subCollection==="Tout"||w.sub_collection===subCollection);
  const sections=[...new Set(inSub.flatMap(w=>w.sub_section?[w.sub_section]:[]))].sort();
  const filtered=inSub.filter(w=>(!excerptOnly||!!w.excerpt)&&(section==="Tout"||w.sub_section===section)&&(showHeadings||!isHeading(w))&&matches(w,query)).sort((a,b)=>((sort==="edition"&&subCollection!=="Tout")?(a.edition?.position??1000001)-(b.edition?.position??1000001):0)||title(a).localeCompare(title(b),language,{sensitivity:"base",numeric:true})||favoriteKey(a).localeCompare(favoriteKey(b)));
  const activeFilters=[excerptOnly,audioOnly,collection!=="Tout",subCollection!=="Tout",section!=="Tout",showHeadings].filter(Boolean).length;
  const community=works.filter(isCommunity);
  const heritage=works.filter(w=>w.source==="editorial");
  const archives=works.filter(w=>w.source==="legacy"&&!w.community&&!isHeading(w));
  const favoriteWorks=works.filter(w=>favorites.includes(favoriteKey(w)));
  const empty = (message: string) => <div className={styles.empty}>{message}</div>;
  const sourceName=(w:Work)=>w.source==="editorial"?tr("Patrimoine publié","Published heritage","التراث المنشور"):w.source==="legacy"?tr("Archive","Archive","أرشيف"):tr("Plumes de la Fayḍa","Community writing","أقلام الفيضة");
  const tile = (w: Work) => (
    <article className={styles.book} key={w.source+":"+w.id}>
      <Link href={w.href} className={styles.bookLink} onClick={rememberScroll} prefetch={false}>
        <div className={`${styles.cover} ${styles["cover" + brandCover(w.source,w.cover_style,w.id)]}`} data-source={w.source}>
          <CoverArt key={w.cover_url} url={w.cover_url} enabled={mobile.ready&&!mobile.dataSaver}/>
          <span className={styles.coverKind}>{w.excerpt?tr("Extrait","Excerpt","مقتطف"):tr(sourceLabels[w.source],w.source==="legacy"?"Archive":w.source==="editorial"?"Heritage":"Community",w.source==="legacy"?"أرشيف":w.source==="editorial"?"تراث":"مجتمع")}</span>
          {w.title_ar && <span lang="ar" dir="rtl" className={styles.arabic}>{w.title_ar}</span>}
          {(w.title_phonetic||w.incipit_phonetic||!w.title_ar||w.title_ar!==title(w))&&<span className={styles.coverTitle} lang={w.title_phonetic||w.incipit_phonetic?"ar-Latn":undefined} dir="auto">{w.title_phonetic||w.incipit_phonetic||title(w)}</span>}
          {w.source==="editorial"&&<span className={styles.coverAuthor}>{author(w)}</span>}
          {w.excerpt&&<span className={styles.coverRange}>{tr("Vers","Verses","الأبيات")} {w.excerpt.start}–{w.excerpt.end}</span>}
        </div>
        <span className={styles.sourceLabel} data-source={w.source}>{sourceName(w)}</span><h3 dir="auto">{title(w)}</h3><p>{author(w)}</p><p className={styles.meta}>{w.excerpt?tr("Extrait · Vers","Excerpt · Verses","مقتطف · الأبيات")+" "+w.excerpt.start+"–"+w.excerpt.end+" · ":isHeading(w)?tr("Rubrique à vérifier","Heading to review","عنوان يحتاج مراجعة"):w.verses?.[0]?.count!=null?`${w.verses[0].count} vers · `:""}{w.sub_collection||w.collection}</p>
      </Link>
      <button className={`${styles.bookmark} ${favorites.includes(favoriteKey(w)) ? styles.bookmarked : ""}`} onClick={() => toggleFavorite(favoriteKey(w))} aria-label={favorites.includes(favoriteKey(w)) ? tr("Retirer des favoris","Remove from favourites","إزالة من المفضلة") : tr("Ajouter aux favoris","Add to favourites","أضف إلى المفضلة")} aria-pressed={favorites.includes(favoriteKey(w))}><Bookmark size={17} fill={favorites.includes(favoriteKey(w)) ? "currentColor" : "none"} /></button>
    </article>
  );
  const compactTile=(w:Work)=><article key={w.source+":"+w.id} className={styles.compactTile}>
    <Link href={w.href} onClick={rememberScroll} className={styles.compactMain} prefetch={false}>
      <span className={styles.compactIcon} aria-hidden="true"><BookOpen size={21}/></span>
      <span className={styles.compactText}>
        {w.title_ar&&<strong lang="ar" dir="rtl" className={styles.compactArabic}>{w.title_ar}</strong>}
        {(!w.title_ar||title(w)!==w.title_ar)&&<strong dir="auto">{title(w)}</strong>}
        <small className={styles.sourceLabel} data-source={w.source}>{sourceName(w)}</small><small>{author(w)}</small>
        {(!w.edition?.book_id||!w.sub_collection)&&<small>{w.collection}</small>}
        {w.excerpt&&<small>{tr("Extrait · Vers","Excerpt · Verses","مقتطف")} {w.excerpt.start}–{w.excerpt.end}</small>}
      </span><ChevronRight size={17}/>
    </Link>
    {w.edition?.book_id&&w.sub_collection&&<Link className={styles.compactBook} onClick={rememberScroll} href={"/ouvrage/"+encodeURIComponent(w.edition.book_id)} prefetch={false}>{w.sub_collection} <ChevronRight size={13}/></Link>}
    <button className={styles.compactFavorite} aria-label={favorites.includes(favoriteKey(w))?tr("Retirer des favoris","Remove from favourites","إزالة من المفضلة"):tr("Ajouter aux favoris","Add to favourites","أضف إلى المفضلة")} aria-pressed={favorites.includes(favoriteKey(w))} onClick={()=>toggleFavorite(favoriteKey(w))}><Bookmark size={19} fill={favorites.includes(favoriteKey(w))?"currentColor":"none"}/></button>
  </article>;
  const shelf = (name: string, list: Work[], showAll = false) => <section className={styles.shelf}><div className={styles.sectionHead}><h2>{name}</h2>{showAll && <button onClick={() => { navigate("discover"); setFilter(name.includes("condisciples") ? "Communauté" : name.includes("archives")?"Archives":"Patrimoine validé"); }}>{tr("Tout voir","See all","عرض الكل")} <ChevronRight size={16} /></button>}</div>{list.length ? <div className={styles.books}>{list.map(tile)}</div> : empty(loading ? tr("Chargement des textes…","Loading texts…","جارٍ تحميل النصوص…") : !configured ? "Catalogue non connecté dans cet aperçu." : error ? "Impossible de charger les textes." : "Aucun texte publié dans cette section.")}</section>;
  const rail=(name:string,list:Work[],scope:string)=> <section className={styles.homeShelf}><div className={styles.sectionHead}><h2>{name}</h2><button onClick={()=>discover(scope)}>{tr("Tout voir","See all","عرض الكل")} <ChevronRight size={16}/></button></div><HomeRail label={name}>{list.slice(0,6).map(tile)}</HomeRail></section>;
  const skeleton=<section className={styles.homeShelf} aria-label={tr("Chargement des œuvres","Loading works","جارٍ تحميل المؤلفات")} aria-busy="true"><div className={styles.sectionHead}><h2>{tr("Découvrir les œuvres","Explore the works","اكتشف المؤلفات")}</h2></div><div className={styles.skeletonRail} aria-hidden="true">{[0,1,2,3,4].map(i=><div key={i}><span/><i/></div>)}</div><span className="sr-only">{tr("Chargement des textes…","Loading texts…","جارٍ تحميل النصوص…")}</span></section>;
  const nav = <>{navigation.map(({ id, label, icon: Icon }) => <button key={id} aria-current={page === id ? "page" : undefined} className={page === id ? styles.active : ""} onClick={() => navigate(id)}><Icon size={21} /><span lang={language} dir={language==="ar"?"rtl":"ltr"}>{t[id]||label}</span></button>)}</>;

  return <div className={styles.shell} lang={language} dir={language==="ar"?"rtl":"ltr"}>
    <aside className={styles.sidebar}>
      <button className={styles.brand} onClick={() => navigate("home")}><span className={styles.mark+" fayda-mark"} aria-hidden="true"/><span>FaydaReads<small>Lire, écrire et transmettre</small></span></button>
      <nav aria-label="Navigation principale">{nav}</nav>
      <Link href="/communaute" className={styles.catalogueLink}>Communauté <ChevronRight size={16}/></Link><Link href="/securite" className={styles.secondary}><ShieldCheck size={19}/> {tr("Sécurité du compte","Account security","أمان الحساب")} <ChevronRight size={16}/></Link>{editorialRole&&<Link href="/admin" className={styles.staffNav}><ShieldCheck size={18}/>{editorialRole==="admin"?"Administration":"Espace éditorial"}<ChevronRight size={16}/></Link>}
      <div className={styles.sidebarFoot}>Bibliothèque spirituelle<br/>et littéraire</div>
    </aside>
    <main className={styles.main}>
      <header className={styles.top}>
        <button className={styles.mobileBrand} onClick={() => navigate("home")} aria-label={tr("Accueil FaydaReads","FaydaReads home","الصفحة الرئيسية")}><span className={styles.mark+" fayda-mark"} aria-hidden="true"/>FaydaReads</button>
        {["home","discover"].includes(page)&&<label className={styles.search}><Search size={19}/><input aria-label={tr("Rechercher un texte ou un auteur","Search for a text or author","ابحث عن نص أو مؤلف")} value={query} placeholder={tr("Rechercher un texte, un auteur…","Search for a text or author…","ابحث عن نص أو مؤلف…")} onChange={e => {setQuery(e.target.value);if(page!=="discover"){resetFilters();setPage("discover");}setLimit(48);}} /></label>}
        <LanguageSelector/><Link className={styles.notificationButton} href="/communaute?onglet=inbox" aria-label={tr("Notifications","Notifications","الإشعارات")}><Bell size={20}/></Link>
        <button className={styles.profileButton} onClick={() => navigate("profile")} aria-label={user?tr("Mon profil","My profile","ملفي الشخصي"):tr("Se connecter","Sign in","تسجيل الدخول")}><UserRound size={21}/>{!user&&<span>{tr("Se connecter","Sign in","تسجيل الدخول")}</span>}</button>
      </header>
      {!configured && <div className={styles.info}>Aperçu local : configure Supabase pour afficher le catalogue publié et activer la connexion.</div>}
      {error && <div role="alert" className={styles.info}>{error} <button className={styles.secondary} onClick={reloadCatalogue}>{tr("Réessayer","Try again","إعادة المحاولة")}</button></div>}
      {process.env.NODE_ENV === "development" && <Link href="/relecture" className={styles.textLink}>Relecture locale du corpus · 254 poèmes <ChevronRight size={16}/></Link>}
      {!mobile.online&&mobile.ready&&<div className={styles.info} role="status">Tu es hors connexion. <a className={styles.textLink} href="/hors-connexion/index.html">Ouvrir les textes enregistrés</a></div>}
      {mobile.dataSaver&&fullCatalogue&&configured&&["home","discover","library"].includes(page)&&<div className={styles.info}>Catalogue complet demandé. <button className={styles.secondary} disabled={loading} onClick={()=>setFullCatalogue(false)}>Revenir à la sélection légère</button></div>}
      {sample&&configured&&["discover","library"].includes(page)&&<div className={styles.info}>Mode économie : jusqu’à 60 textes par source. La recherche et les favoris affichés sont limités à cette sélection. <button className={styles.secondary} disabled={loading} onClick={()=>setFullCatalogue(true)}>Charger le catalogue complet</button></div>}
      {page === "home" && <div className={styles.homeContent}>
        <section className={styles.hero}><div lang={language} dir={language==="ar"?"rtl":"ltr"}><h1>{t.title}</h1><p>{t.subtitle}</p><button className={styles.primary} onClick={() => discover()}>{t.explore} <ChevronRight size={17}/></button></div><div className={styles.heroBook} aria-hidden="true"/></section>
        <nav className={styles.shortcuts} aria-label={tr("Accès rapides","Quick links","روابط سريعة")}>
          <button onClick={()=>location.assign("/bibliotheque-patrimoine")}><span><BookOpen size={22}/></span>{t.heritage}</button>
          <button onClick={()=>discover("Communauté")}><span><Feather size={22}/></span>{t.writings}</button>
          <Link href="/audio"><span><Headphones size={22}/></span>{t.audio}</Link>
          <Link href="/communaute?onglet=clubs"><span><Users size={22}/></span>{t.clubs}</Link>
        </nav>
        {ready && lastPosition && <section className={styles.homeShelf}><h2>{tr("Reprendre ma lecture","Continue reading","متابعة القراءة")}</h2><Link className={styles.resume} href={readerPath(lastPosition.id,lastPosition.position.passageId)||"/"}><span className={styles.resumeIcon}><BookOpen size={24}/></span><div><strong>{lastPosition.id.startsWith("editorial:")?editorialDisplay(lastPosition.position.title).title:lastPosition.position.title}</strong><p>{tr("Passage","Passage","المقطع")} {lastPosition.position.index+1} {tr("sur","of","من")} {lastPosition.position.total}</p><progress className={styles.readProgress} aria-label={tr("Passages marqués lus","Passages marked read","المقاطع المقروءة")} value={readCount} max={Math.max(1,lastPosition.position.total)}/><small className={styles.muted}>{readCount} / {lastPosition.position.total} {tr("passages marqués lus","passages marked read","مقاطع مقروءة")}</small></div><ChevronRight size={20}/></Link></section>}
        {ready && !lastPosition && last && <section className={styles.homeShelf}><h2>{tr("Reprendre ma lecture","Continue reading","متابعة القراءة")}</h2><Link className={styles.resume} href={`/read/${encodeURIComponent(last.slug)}`}><span className={styles.resumeIcon}><BookOpen size={25}/></span><div><strong>{last.title_phonetic || last.title_ar}</strong><p>{last.title_fr} · {last.total_verses} vers</p></div><ChevronRight size={21}/></Link></section>}
        {loading&&!works.length&&skeleton}
        <HomeDiscovery items={works} initialBooks={seed?.books}/>
        {!!archives.length&&rail(tr("Archives du patrimoine","Heritage archives","أرشيف التراث"),archives,"Archives")}
        {!!community.length&&rail(tr("Plumes de la Fayḍa","Voices in writing","أقلام الفيضة"),community,"Communauté")}
        <details className={styles.moreHome}><summary>{tr("Autres espaces et services","More spaces and services","مساحات وخدمات أخرى")}</summary>
        <section className={styles.homeShelf}><h2>{tr("Les voix de la Fayḍa","Voices of the Fayḍa","أصوات الفيضة")}</h2><Link className={styles.resume} href="/audio"><span className={styles.resumeIcon}><Headphones size={23}/></span><div><strong>{tr("Zikr et récitations","Zikr and recitations","ذكر وتلاوات")}</strong></div><ChevronRight size={20}/></Link></section>
        {!loading&&configured&&!error&&<section className={styles.invitation}><div className={styles.inviteIcon}><Feather size={23}/></div><div><h2>{tr("Partage ta plume","Share your writing","شارك كتاباتك")}</h2><p>{tr("Publie tes poèmes, méditations et réflexions spirituelles.","Publish your poems, meditations and spiritual reflections.","انشر قصائدك وتأملاتك الروحية.")}</p><Link className={styles.primary} href="/communaute?onglet=works">{tr("Écrire une œuvre","Write a work","اكتب مؤلَّفًا")} <ChevronRight size={16}/></Link></div></section>}
        <div className={styles.homeLinks}><Link href="/apprendre" className={styles.textLink}>{t.study} <ChevronRight size={16}/></Link><Link href="/espace" className={styles.textLink}>{t.space} <ChevronRight size={16}/></Link></div>
        {!loading&&!heritage.length&&!archives.length&&!community.length&&configured&&!error&&<div className={styles.empty}>{tr("Aucune œuvre disponible dans la sélection actuelle.","No works available in this selection.","لا توجد مؤلفات في هذه المجموعة.")} <button className={styles.secondary} onClick={()=>discover()}>{tr("Parcourir le catalogue","Browse the catalogue","تصفح الفهرس")}</button></div>}
        <div className={styles.homeLinks}><Link href="/recherche" className={styles.textLink}>{tr("Recherche avancée","Advanced search","بحث متقدم")} <ChevronRight size={16}/></Link><Link href="/communaute" className={styles.textLink}><Users size={18}/> {tr("La communauté FaydaReads","FaydaReads community","مجتمع فيضة ريدز")} <ChevronRight size={16}/></Link><Link href="/catalogue" className={styles.textLink}>{tr("Tous les recueils","All collections","جميع الدواوين")} <ChevronRight size={16}/></Link></div>
        <MobileSettings compact/>
        <Link href="/aide" className={styles.secondary}>{tr("Centre d’aide","Help centre","مركز المساعدة")} <ChevronRight size={16}/></Link>
        </details>
      </div>}
      {page === "discover" && <><div className={styles.discoverHeading}><Link href="/explorer" className={styles.textLink}>{tr("Explorer les espaces","Explore spaces","استكشف الأقسام")} <ChevronRight size={16}/></Link><h1>{audioOnly?tr("Récitations disponibles","Available recitations","التلاوات المتاحة"):tr("Découvrir","Discover","اكتشف")}</h1></div>
        <div className={styles.filters}>{scopes.map(x=><button key={x} aria-pressed={filter===x} className={filter===x?styles.selected:""} onClick={()=>{setFilter(x);setExcerptOnly(false);setAudioOnly(false);setCollection("Tout");setSubCollection("Tout");setSection("Tout");setLimit(48);}}>{x==="Tout"?tr("Tout","All","الكل"):x==="Patrimoine validé"?tr("Patrimoine","Heritage","التراث"):x==="Archives"?tr("Archives","Archives","الأرشيف"):tr("Plumes","Writings","الأقلام")}</button>)}</div>
        <div className={styles.resultToolbar}>
          <p role="status" className={styles.muted}>{loading?tr("Chargement…","Loading…","جارٍ التحميل…"):`${filtered.length} ${tr("textes","texts","نص")}${error||sample||loadedScope===60?" · "+tr("sélection partielle","partial selection","مجموعة جزئية"):""}`}</p>
          <button className={styles.secondary} aria-expanded={filtersOpen} aria-controls="catalogue-filters" onClick={()=>setFiltersOpen(v=>!v)}><SlidersHorizontal size={16}/> {tr("Filtres","Filters","الفلاتر")}{activeFilters>0&&` (${activeFilters})`}</button>
          <div className={styles.viewToggle} role="group" aria-label={tr("Affichage","Display","العرض")}><button aria-label={tr("Liste compacte","Compact list","قائمة")} aria-pressed={view==="list"} onClick={()=>{setView("list");safeWrite("fayda_v12_catalogue_view","list");}}><List size={19}/></button><button aria-label={tr("Grille","Grid","شبكة")} aria-pressed={view==="grid"} onClick={()=>{setView("grid");safeWrite("fayda_v12_catalogue_view","grid");}}><LayoutGrid size={18}/></button></div>
        </div>
        {filtersOpen&&<div id="catalogue-filters" className={styles.catalogueFilters}>
          {(filter==="Tout"||filter==="Patrimoine validé")&&<label className={styles.check}><input type="checkbox" checked={excerptOnly} onChange={e=>{setExcerptOnly(e.target.checked);setLimit(48);}}/> {tr("Extraits identifiés","Identified excerpts","المقتطفات المحددة")}</label>}
          <label className={styles.check}><input type="checkbox" checked={audioOnly} onChange={e=>{setAudioOnly(e.target.checked);setCollection("Tout");setSubCollection("Tout");setSection("Tout");setLimit(48);}}/> {tr("Avec récitation audio","With audio recitation","مع تلاوة صوتية")}</label>
          <label>{tr("Recueil ou catégorie","Collection or category","الديوان أو الفئة")}<select value={collection} onChange={e=>{setCollection(e.target.value);setSubCollection("Tout");setSection("Tout");setLimit(48);}}><option value="Tout">{tr("Tous les recueils","All collections","جميع الدواوين")}</option>{collections.map(c=><option key={c}>{c}</option>)}</select></label>
          {subCollections.length>0&&<label>{tr("Ouvrage","Work","المؤلف")}<select value={subCollection} onChange={e=>{setSubCollection(e.target.value);setSection("Tout");setLimit(48);}}><option value="Tout">{tr("Tous les ouvrages","All works","جميع المؤلفات")}</option>{subCollections.map(c=><option key={c}>{c}</option>)}</select></label>}
          {sections.length>0&&<label>{tr("Section","Section","القسم")}<select value={section} onChange={e=>{setSection(e.target.value);setLimit(48);}}><option value="Tout">{tr("Toutes les sections","All sections","جميع الأقسام")}</option>{sections.map(c=><option key={c}>{c}</option>)}</select></label>}
          {scoped.some(isHeading)&&<label className={styles.check}><input type="checkbox" checked={showHeadings} onChange={e=>{setShowHeadings(e.target.checked);setLimit(48);}}/> Inclure les rubriques à vérifier</label>}
          <label>{tr("Trier","Sort","الترتيب")}<select value={sort} onChange={e=>{setSort(e.target.value==="edition"?"edition":"title");setLimit(48);}}><option value="title">{tr("Titre A–Z","Title A–Z","العنوان")}</option><option value="edition" disabled={subCollection==="Tout"}>{tr("Ordre de l’ouvrage","Book order","ترتيب الكتاب")}</option></select></label>
          <button className={styles.secondary} onClick={resetFilters}>{tr("Réinitialiser","Reset","إعادة الضبط")}</button>
          <Link href="/lectures-populaires" className={styles.textLink}>{tr("Les plus lus","Most read","الأكثر قراءة")} <ChevronRight size={16}/></Link>
        </div>}
        {filter==="Archives"&&<p className={styles.muted}>Textes du catalogue historique. Leur classement et leur attribution restent à vérifier.</p>}
        <Link href={"/recherche"+(query.trim()?"?"+new URLSearchParams({q:query.trim().slice(0,120)}).toString():"")} className={styles.verseSearch} onClick={rememberScroll}><Search size={16}/> {tr("Rechercher aussi dans les vers","Search within verses","البحث في الأبيات")}</Link>
        {filtered.length?<><div className={view==="list"?styles.compactList:styles.books}>{filtered.slice(0,limit).map(view==="list"?compactTile:tile)}</div>{filtered.length>limit&&<button className={styles.secondary} style={{marginTop:16}} onClick={()=>setLimit(n=>n+48)}>{tr("Afficher plus de textes","Show more texts","عرض المزيد من النصوص")}</button>}</>:<>{empty(loading?tr("Chargement du catalogue…","Loading catalogue…","جارٍ تحميل الفهرس…"):!configured?"Configure Supabase pour accéder aux textes.":error?"Aucun résultat dans les sources accessibles.":tr("Aucun texte correspondant.","No matching texts.","لا توجد نصوص مطابقة."))}{!loading&&configured&&!error&&<button className={styles.secondary} onClick={()=>{resetFilters();setQuery("");}}>{tr("Parcourir tous les textes","Browse all texts","تصفح كل النصوص")}</button>}</>}</>}
      {page === "library" && <><div className={styles.pageHeading}><h1>{tr("Ma bibliothèque","My library","مكتبتي")}</h1></div><p className={styles.muted}>Tes favoris sont locaux. Tu peux les sauvegarder dans ton compte depuis Profil → Synchroniser mes lectures.</p><a href="/hors-connexion/index.html" className={styles.resume}><BookOpen/><div><strong>Ma bibliothèque hors connexion</strong><p>Retrouve les textes enregistrés sur cet appareil.</p></div><ChevronRight/></a><PersonalReadingLibrary/>{shelf(tr("Mes œuvres favorites","My favourites","مؤلفاتي المفضلة"), favoriteWorks)}</>}
      {page === "write" && <><div className={styles.pageHeading}><h1>{tr("Mon atelier","My writing studio","ورشة الكتابة")}</h1></div>
        {!draft&&<section className={styles.studioEntry}><span className={styles.studioIcon}><Feather size={25}/></span><div><h2>{tr("Mes œuvres","My works","مؤلفاتي")}</h2><p>Écris, retrouve tes œuvres en ligne et soumets-les à validation.</p></div><Link href="/communaute?onglet=works" className={styles.primary}>{user?"Ouvrir mon espace auteur":"Écrire avec mon compte"} <ChevronRight size={16}/></Link></section>}
        <div className={styles.pageHeading+ " "+styles.localTitle}><h2>{tr("Brouillons sur cet appareil","Drafts on this device","مسودات على هذا الجهاز")}</h2>{draft ? <button className={styles.secondary} onClick={() => {setDraft(null);setPreview(false);}}><ArrowLeft size={17}/> Mes brouillons</button> : <button className={styles.secondary} onClick={() => setDraft(makeDraft())}><Plus size={18}/> Nouveau brouillon</button>}</div>
        {!draft&&<p className={styles.muted}>Ces brouillons ne sont pas publiés. Tu peux les reprendre dans ton espace auteur ou écrire sans compte.</p>}
        {!draft ? <div className={styles.panel}>{drafts.length ? drafts.map(d => <div className={styles.draftRow} key={d.id}><button onClick={() => {setDraft(d);setPreview(false);}}><strong>{d.title || "Sans titre"}</strong><small>{d.category} · {d.chapters.length} chapitre(s)</small></button><button aria-label="Supprimer le brouillon" onClick={() => {if (confirm("Supprimer ce brouillon local ?")) {const next=drafts.filter(x=>x.id!==d.id);if(safeWrite("fayda_v2_drafts",next))setDrafts(next);}}}><Trash2 size={17}/></button></div>) : empty("Commence ton premier texte.")}</div> : <div className={styles.panel}>
          {preview ? <div className={styles.preview}><h2>{draft.title || "Sans titre"}</h2><p>{draft.category}</p>{draft.chapters.map((c,i) => <article key={i} dir="auto"><h3>{c.title}</h3><div>{c.text}</div></article>)}</div> : <><label>Titre de l’œuvre<input value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} placeholder="Titre de ton œuvre"/></label><label>Catégorie<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>{draft.chapters.map((c,i)=><div className={styles.chapter} key={i}><label>Titre du chapitre {i+1}<input value={c.title} onChange={e=>editChapter(i,"title",e.target.value)}/></label><label>Texte<textarea dir="auto" value={c.text} onChange={e=>editChapter(i,"text",e.target.value)} placeholder="Commence à écrire…"/></label>{draft.chapters.length>1&&<button className={styles.secondary} onClick={()=>setDraft({...draft,chapters:draft.chapters.filter((_,j)=>j!==i)})}>Retirer ce chapitre</button>}</div>)}<button className={styles.secondary} onClick={()=>setDraft({...draft,chapters:[...draft.chapters,{title:`Chapitre ${draft.chapters.length+1}`,text:""}]})}><Plus size={17}/> Ajouter un chapitre</button></>}
          <div className={styles.formActions}><button className={styles.secondary} onClick={()=>setPreview(!preview)}>{preview?"Modifier":"Prévisualiser"}</button><button className={styles.primary} onClick={saveDraft}><Check size={18}/> Enregistrer</button></div>
        </div>}</>}
      {page === "profile" && <><div className={styles.pageHeading}><h1>{tr("Mon profil","My profile","ملفي الشخصي")}</h1></div>
      <div className={styles.panel}>{user?<div className={styles.profileLine}><span className={styles.resumeIcon}><UserRound size={28}/></span><div><strong>{publicIdentity?.id===user.id?publicIdentity.name:tr("Mon compte","My account","حسابي")}</strong><p className={styles.muted}>{user.email}</p>{editorialRole&&<small>{editorialRole==="admin"?"Administrateur":"Équipe éditoriale"}</small>}</div></div>:<><h2>{tr("Se connecter","Sign in","تسجيل الدخول")}</h2><PasswordAuth/></>}</div>
      <section className={styles.profileMenu}><h2>{tr("Mon espace","My space","مساحتي")}</h2>{user&&<Link href="/communaute?onglet=profile"><UserRound size={19}/>{tr("Mon profil auteur","My author profile","ملفي كمؤلف")}<ChevronRight size={16}/></Link>}<button onClick={()=>navigate("library")}><Bookmark size={19}/>{tr("Ma bibliothèque","My library","مكتبتي")}<ChevronRight size={16}/></button><Link href="/apprendre"><BookOpen size={19}/>{t.study}<ChevronRight size={16}/></Link>{user&&<Link href="/signalements"><ShieldCheck size={19}/>{tr("Mes signalements","My reports","بلاغاتي")}<ChevronRight size={16}/></Link>}<Link href="/synchronisation"><LibraryBig size={19}/>{tr("Synchronisation","Sync","المزامنة")}<ChevronRight size={16}/></Link></section>
      <section className={styles.profileMenu}><h2>{tr("Paramètres","Settings","الإعدادات")}</h2>{user&&<Link href="/securite"><ShieldCheck size={19}/>{tr("Sécurité du compte","Account security","أمان الحساب")}<ChevronRight size={16}/></Link>}<Link href="/aide"><BookOpen size={19}/>{tr("Centre d’aide","Help centre","مركز المساعدة")}<ChevronRight size={16}/></Link></section><MobileSettings/>{user&&<ReadingStatsConsent key={user.id} userId={user.id}/>}
      {editorialRole&&<Link href="/admin" className={styles.primary+" "+styles.adminEntry}><ShieldCheck size={19}/>{editorialRole==="admin"?"Tableau de bord administrateur":"Espace éditorial"}<ChevronRight size={16}/></Link>}
      <div className={styles.panel}><h2>{tr("Sur cet appareil","On this device","على هذا الجهاز")}</h2><p>{favorites.length} favori(s) · {drafts.length} brouillon(s)</p></div>{user&&<button className={styles.secondary+" "+styles.logout} onClick={logout} disabled={authBusy}><LogOut size={17}/>{tr("Déconnexion","Sign out","تسجيل الخروج")}</button>}</>}

      {notice && <div className={styles.notice} role="status">{notice}</div>}
    </main>
    <nav className={styles.mobileNav} aria-label="Navigation mobile">{nav}</nav>
  </div>;
}
