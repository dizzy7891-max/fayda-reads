"use client";
import {LanguageSelector,useInterfaceLanguage} from "./InterfaceLanguage";
import MobileSettings from "./MobileSettings";
import PersonalReadingLibrary from "./PersonalReadingLibrary";
import PasswordAuth from "./PasswordAuth";
import HomeRail from "./HomeRail";
import CoverArt from "./CoverArt";
import {safeHttps} from "../lib/books";
import {useMobile} from "./MobileProvider";
import {brandCover} from "../lib/brand";

import { useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "./SmartLink";
import { BookOpen, Bookmark, ChevronRight, Compass, Feather, House, LibraryBig, Search, UserRound, Plus, ArrowLeft, Trash2, Check, LogOut, Headphones, Users, Bell, ShieldCheck } from "lucide-react";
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
const categories = ["Poésie spirituelle", "Méditation", "Témoignage", "Enseignement", "Récit"];
import {configured} from "../lib/supabase-config";
import {loadCatalogue, title, author, matches, sourceLabels, favoriteKey, isHeading, type CatalogueItem as Work} from "../lib/catalogue";
const isCommunity = (work:Work)=>work.community;
const scopes = ["Tout","Patrimoine validé","Archives","Communauté"] as const;
function safeRead<T>(key: string, fallback: T): T { try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; } }
function safeWrite(key: string, data: unknown) { try { localStorage.setItem(key, JSON.stringify(data)); return true; } catch { return false; } }
function makeDraft(): Draft { return { id: globalThis.crypto?.randomUUID?.() || String(Date.now()), title: "", category: categories[0], chapters: [{ title: "Chapitre 1", text: "" }], updated: Date.now() }; }

export default function FaydaHome({initialPage="home"}:{initialPage?:Page}) {
  const {language,t}=useInterfaceLanguage();
  const mobile=useMobile();const [fullCatalogue,setFullCatalogue]=useState(false);const sample=mobile.dataSaver&&!fullCatalogue;
  const [page, setPage] = useState<Page>(initialPage);
  const [audioOnly,setAudioOnly]=useState(false);
  const [loadedScope,setLoadedScope]=useState<number|null>(null);
  const [retry,setRetry]=useState(0);
  // Home requests a bounded selection; discovery & personal favorites use the complete catalogue unless data saver is active.
  const requestLimit=page==="home"&&!fullCatalogue?18:sample?60:0;
  const needsCatalogue=["home","discover","library"].includes(page);
  const [works, setWorks] = useState<Work[]>([]);
  const [loading, setLoading] = useState(configured);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("Tout");
  const [collection,setCollection]=useState("Tout");
  const [subCollection,setSubCollection]=useState("Tout");
  const [section,setSection]=useState("Tout");
  const [showHeadings,setShowHeadings]=useState(false);
  const [limit,setLimit]=useState(48);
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
  const [authBusy, setAuthBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
    setFavorites(safeRead("fayda_v2_favorites", []));
    setLast(safeRead("fayda_last_read", null));
    const positions=Object.entries(safeRead<Record<string,Position>>(storageKeys.progress,{})).sort((a,b)=>b[1].updated-a[1].updated);
    if(positions[0])setLastPosition({id:positions[0][0],position:positions[0][1]});
    setDrafts(safeRead("fayda_v2_drafts", []));
    if (location.hash === "#profil") setPage("profile");
    const saved=history.state?.faydaHomeView;
    if(saved&&saved.path===location.pathname+location.search&&navigation.some(n=>n.id===saved.page)){
      setPage(saved.page);setQuery(typeof saved.query==="string"?saved.query:"");setFilter(scopes.includes(saved.filter)?saved.filter:"Tout");
      setCollection(saved.collection||"Tout");setSubCollection(saved.subCollection||"Tout");setSection(saved.section||"Tout");
      setShowHeadings(Boolean(saved.showHeadings));setAudioOnly(Boolean(saved.audioOnly));setLimit(Math.min(10000,Math.max(48,Number(saved.limit)||48)));
    }else if(initialPage==="discover"){const scope=new URLSearchParams(location.search).get("type");if(scope==="valide")setFilter("Patrimoine validé");else if(scope==="archives")setFilter("Archives");else if(scope==="communaute")setFilter("Communauté");else if(scope==="audio"){setFilter("Patrimoine validé");setAudioOnly(true);}}
    if(location.hash==="#profil")setPage("profile");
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
      setLoading(true);setError("");
      try{
        const {getSupabase}=await import("../lib/supabase");
        const result=await loadCatalogue(getSupabase(),requestLimit||undefined);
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
    history.replaceState({...history.state,faydaHomeView:{path:location.pathname+location.search,page,query,filter,collection,subCollection,section,showHeadings,audioOnly,limit}},"",location.href);
  },[ready,page,query,filter,collection,subCollection,section,showHeadings,audioOnly,limit]);

  function navigate(next: Page) { setPage(next); setNotice(""); setQuery(""); setFilter("Tout"); setCollection("Tout"); setSubCollection("Tout"); setSection("Tout"); setLimit(48); setShowHeadings(false); setAudioOnly(false);setPreview(false); window.scrollTo({top:0,behavior:"instant"}); }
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
  const filtered=inSub.filter(w=>(section==="Tout"||w.sub_section===section)&&(showHeadings||!isHeading(w))&&matches(w,query)).sort((a,b)=>collection!=="Tout"&&subCollection!=="Tout"?(a.edition?.position??1000001)-(b.edition?.position??1000001):0);
  const community=works.filter(isCommunity);
  const heritage=works.filter(w=>w.source==="editorial");
  const publishedBooks=[...new Map(heritage.filter(w=>w.edition?.book_id).map(w=>[w.edition!.book_id!,w])).values()];
  const archives=works.filter(w=>w.source==="legacy"&&!w.community&&!isHeading(w));
  const favoriteWorks=works.filter(w=>favorites.includes(favoriteKey(w)));
  const empty = (message: string) => <div className={styles.empty}>{message}</div>;
  const tile = (w: Work) => (
    <article className={styles.book} key={w.source+":"+w.id}>
      <Link href={w.href} className={styles.bookLink}>
        <div className={`${styles.cover} ${styles["cover" + brandCover(w.source,w.cover_style,w.id)]}`} data-source={w.source}>
          <CoverArt key={w.cover_url} url={w.cover_url} enabled={mobile.ready&&!mobile.dataSaver}/>
          <span className={styles.coverKind}>{sourceLabels[w.source]}</span>
          {w.title_ar && <span lang="ar" dir="rtl" className={styles.arabic}>{w.title_ar}</span>}
          {(!w.title_ar||w.title_ar!==title(w))&&<span className={styles.coverTitle}>{title(w)}</span>}
          
        </div>
        <h3 dir="auto">{title(w)}</h3><p>{author(w)}</p><p className={styles.meta}>{isHeading(w)?"Rubrique à vérifier":w.verses?.[0]?.count!=null?`${w.verses[0].count} vers · `:""}{w.sub_collection||w.collection}</p>
      </Link>
      <button className={`${styles.bookmark} ${favorites.includes(favoriteKey(w)) ? styles.bookmarked : ""}`} onClick={() => toggleFavorite(favoriteKey(w))} aria-label={favorites.includes(favoriteKey(w)) ? "Retirer des favoris" : "Ajouter aux favoris"} aria-pressed={favorites.includes(favoriteKey(w))}><Bookmark size={17} fill={favorites.includes(favoriteKey(w)) ? "currentColor" : "none"} /></button>
    </article>
  );
  const shelf = (name: string, list: Work[], showAll = false) => <section className={styles.shelf}><div className={styles.sectionHead}><h2>{name}</h2>{showAll && <button onClick={() => { navigate("discover"); setFilter(name.includes("condisciples") ? "Communauté" : name.includes("archives")?"Archives":"Patrimoine validé"); }}>Tout voir <ChevronRight size={16} /></button>}</div>{list.length ? <div className={styles.books}>{list.map(tile)}</div> : empty(loading ? "Chargement des textes…" : !configured ? "Catalogue non connecté dans cet aperçu." : error ? "Impossible de charger les textes." : "Aucun texte publié dans cette section.")}</section>;
  const rail=(name:string,list:Work[],scope:string)=> <section className={styles.homeShelf}><div className={styles.sectionHead}><h2>{name}</h2><button onClick={()=>discover(scope)}>Tout voir <ChevronRight size={16}/></button></div><HomeRail label={name}>{list.slice(0,6).map(tile)}</HomeRail></section>;
  const skeleton=<section className={styles.homeShelf} aria-label="Chargement des œuvres" aria-busy="true"><div className={styles.sectionHead}><h2>Découvrir les œuvres</h2></div><div className={styles.skeletonRail} aria-hidden="true">{[0,1,2,3,4].map(i=><div key={i}><span/><i/></div>)}</div><span className="sr-only">Chargement des textes…</span></section>;
  const nav = <>{navigation.map(({ id, label, icon: Icon }) => <button key={id} aria-current={page === id ? "page" : undefined} className={page === id ? styles.active : ""} onClick={() => navigate(id)}><Icon size={21} /><span lang={language} dir={language==="ar"?"rtl":"ltr"}>{t[id]||label}</span></button>)}</>;

  return <div className={styles.shell}>
    <aside className={styles.sidebar}>
      <button className={styles.brand} onClick={() => navigate("home")}><span className={styles.mark+" fayda-mark"} aria-hidden="true"/><span>FaydaReads<small>Lire, écrire et transmettre</small></span></button>
      <nav aria-label="Navigation principale">{nav}</nav>
      <Link href="/communaute" className={styles.catalogueLink}>Communauté <ChevronRight size={16}/></Link><Link href="/securite" className={styles.secondary}><ShieldCheck size={19}/> Sécurité du compte <ChevronRight size={16}/></Link>{editorialRole&&<Link href="/admin" className={styles.staffNav}><ShieldCheck size={18}/>{editorialRole==="admin"?"Administration":"Espace éditorial"}<ChevronRight size={16}/></Link>}
      <div className={styles.sidebarFoot}>Bibliothèque spirituelle<br/>et littéraire</div>
    </aside>
    <main className={styles.main}>
      <header className={styles.top}>
        <button className={styles.mobileBrand} onClick={() => navigate("home")} aria-label="Accueil FaydaReads"><span className={styles.mark+" fayda-mark"} aria-hidden="true"/>FaydaReads</button>
        <label className={styles.search}><Search size={19}/><input aria-label="Rechercher un texte ou un auteur" value={query} placeholder="Rechercher un texte, un auteur…" onChange={e => {setQuery(e.target.value);setPage("discover");setFilter("Tout");setCollection("Tout");setSubCollection("Tout");setSection("Tout");setAudioOnly(false);setLimit(48);}} /></label>
        <Link className={styles.notificationButton} href="/communaute?onglet=inbox" aria-label="Notifications"><Bell size={20}/></Link>
        <button className={styles.profileButton} onClick={() => navigate("profile")} aria-label={user?"Mon profil":"Se connecter"}><UserRound size={21}/>{!user&&<span>Se connecter</span>}</button>
      </header>
      {!configured && <div className={styles.info}>Aperçu local : configure Supabase pour afficher le catalogue publié et activer la connexion.</div>}
      {error && <div role="alert" className={styles.info}>{error} <button className={styles.secondary} onClick={reloadCatalogue}>Réessayer</button></div>}
      {process.env.NODE_ENV === "development" && <Link href="/relecture" className={styles.textLink}>Relecture locale du corpus · 254 poèmes <ChevronRight size={16}/></Link>}
      {!mobile.online&&mobile.ready&&<div className={styles.info} role="status">Tu es hors connexion. <a className={styles.textLink} href="/hors-connexion/index.html">Ouvrir les textes enregistrés</a></div>}
      {mobile.dataSaver&&fullCatalogue&&configured&&["home","discover","library"].includes(page)&&<div className={styles.info}>Catalogue complet demandé. <button className={styles.secondary} disabled={loading} onClick={()=>setFullCatalogue(false)}>Revenir à la sélection légère</button></div>}
      {sample&&configured&&["discover","library"].includes(page)&&<div className={styles.info}>Mode économie : jusqu’à 60 textes par source. La recherche et les favoris affichés sont limités à cette sélection. <button className={styles.secondary} disabled={loading} onClick={()=>setFullCatalogue(true)}>Charger le catalogue complet</button></div>}
      {page === "home" && <div className={styles.homeContent}>
        <section className={styles.hero}><div lang={language} dir={language==="ar"?"rtl":"ltr"}><h1>{t.title}</h1><p>{t.subtitle}</p><button className={styles.primary} onClick={() => discover()}>{t.explore} <ChevronRight size={17}/></button></div><div className={styles.heroBook} aria-hidden="true"><span lang="ar" dir="rtl">الفَيْضَة</span><small>FAYḌAREADS</small></div></section>
        <nav className={styles.shortcuts} aria-label="Accès rapides">
          <button onClick={()=>discover("Patrimoine validé")}><span><BookOpen size={22}/></span>{t.heritage}</button>
          <button onClick={()=>discover("Communauté")}><span><Feather size={22}/></span>{t.writings}</button>
          <Link href="/audio"><span><Headphones size={22}/></span>{t.audio}</Link>
          <Link href="/communaute?onglet=clubs"><span><Users size={22}/></span>{t.clubs}</Link>
        </nav>
        <div className={styles.homeLinks}><Link href="/apprendre" className={styles.textLink}>{t.study} <ChevronRight size={16}/></Link><Link href="/espace" className={styles.textLink}>{t.space} <ChevronRight size={16}/></Link><LanguageSelector/></div>
        {ready && lastPosition && <section className={styles.homeShelf}><h2>Reprendre ma lecture</h2><Link className={styles.resume} href={readerPath(lastPosition.id,lastPosition.position.passageId)||"/"}><span className={styles.resumeIcon}><BookOpen size={24}/></span><div><strong>{lastPosition.position.title}</strong><p>Passage {lastPosition.position.index+1} sur {lastPosition.position.total}</p><progress className={styles.readProgress} aria-label="Position dans le texte" value={Math.max(0,Math.min(lastPosition.position.index+1,lastPosition.position.total))} max={Math.max(1,lastPosition.position.total)}/></div><ChevronRight size={20}/></Link></section>}
        {ready && !lastPosition && last && <section className={styles.homeShelf}><h2>Reprendre ma lecture</h2><Link className={styles.resume} href={`/read/${encodeURIComponent(last.slug)}`}><span className={styles.resumeIcon}><BookOpen size={25}/></span><div><strong>{last.title_phonetic || last.title_ar}</strong><p>{last.title_fr} · {last.total_verses} vers</p></div><ChevronRight size={21}/></Link></section>}
        {loading&&!works.length&&skeleton}
        {!!heritage.length&&rail("Le patrimoine validé",heritage,"Patrimoine validé")}
        {!heritage.length&&!!archives.length&&rail("Les archives historiques",archives,"Archives")}
        {!!community.length?rail("Les écrits des condisciples",community,"Communauté"):!loading&&configured&&!error&&<section className={styles.invitation}><div className={styles.inviteIcon}><Feather size={23}/></div><div><h2>Partage ta plume</h2><p>Publie tes poèmes, méditations et réflexions spirituelles.</p><Link className={styles.primary} href="/communaute?onglet=works">Écrire une œuvre <ChevronRight size={16}/></Link></div></section>}
        {!!publishedBooks.length&&<section className={styles.homeShelf}><div className={styles.sectionHead}><h2>Ouvrages publiés</h2><button onClick={()=>discover("Patrimoine validé")}>Tout voir <ChevronRight size={16}/></button></div><HomeRail label="Ouvrages publiés">{publishedBooks.slice(0,6).map(w=><article className={styles.book} key={w.edition!.book_id}><Link className={styles.bookLink} href={"/ouvrage/"+encodeURIComponent(w.edition!.book_id!)}><div className={`${styles.cover} ${styles["cover"+brandCover(w.source,w.cover_style,w.edition?.book_id||w.id)]}`} data-source={w.source}><CoverArt key={w.cover_url} url={w.cover_url} enabled={mobile.ready&&!mobile.dataSaver}/><span className={styles.arabic} dir="rtl">{w.edition?.book_title_ar}</span><span className={styles.coverTitle} dir="auto">{w.edition?.book_title}</span></div><h3>{w.edition?.book_title}</h3><p>{author(w)}</p></Link></article>)}</HomeRail></section>}
        {!!heritage.length&&!!archives.length&&rail("Les archives historiques",archives,"Archives")}
        {!loading&&!heritage.length&&!archives.length&&!community.length&&configured&&!error&&<div className={styles.empty}>Aucune œuvre disponible dans la sélection actuelle. <button className={styles.secondary} onClick={()=>discover()}>Parcourir le catalogue</button></div>}
        <div className={styles.homeLinks}><Link href="/communaute" className={styles.textLink}><Users size={18}/> La communauté FaydaReads <ChevronRight size={16}/></Link><Link href="/catalogue" className={styles.textLink}>Tous les recueils <ChevronRight size={16}/></Link></div>
        <MobileSettings compact/>
        <Link href="/aide" className={styles.secondary}>Centre d’aide <ChevronRight size={16}/></Link>
      </div>}
      {page === "discover" && <><div className={styles.pageHeading}><h1>{audioOnly?"Récitations disponibles":"Découvrir le catalogue"}</h1></div>
        <div className={styles.filters}>{scopes.map(x=><button key={x} aria-pressed={filter===x} className={filter===x?styles.selected:""} onClick={()=>{setFilter(x);setAudioOnly(false);setCollection("Tout");setSubCollection("Tout");setSection("Tout");setLimit(48);}}>{x}</button>)}</div>
        <div className={styles.catalogueFilters}>
          <label className={styles.check}><input type="checkbox" checked={audioOnly} onChange={e=>{setAudioOnly(e.target.checked);setFilter(e.target.checked?"Patrimoine validé":"Tout");setCollection("Tout");setSubCollection("Tout");setSection("Tout");setLimit(48);}}/> Avec récitation audio</label>
          <label>Recueil ou catégorie<select value={collection} onChange={e=>{setCollection(e.target.value);setSubCollection("Tout");setSection("Tout");setLimit(48);}}><option value="Tout">Tous les recueils</option>{collections.map(c=><option key={c}>{c}</option>)}</select></label>
          {subCollections.length>0&&<label>Ouvrage<select value={subCollection} onChange={e=>{setSubCollection(e.target.value);setSection("Tout");setLimit(48);}}><option value="Tout">Tous les ouvrages</option>{subCollections.map(c=><option key={c}>{c}</option>)}</select></label>}
          {sections.length>0&&<label>Section<select value={section} onChange={e=>{setSection(e.target.value);setLimit(48);}}><option value="Tout">Toutes les sections</option>{sections.map(c=><option key={c}>{c}</option>)}</select></label>}
          {scoped.some(isHeading)&&<label className={styles.check}><input type="checkbox" checked={showHeadings} onChange={e=>{setShowHeadings(e.target.checked);setLimit(48);}}/> Inclure les rubriques à vérifier</label>}
        </div>
        {filter==="Archives"&&<p className={styles.muted}>Textes du catalogue historique. Leur classement et leur attribution restent à vérifier.</p>}
        <p role="status" className={styles.muted}>{loading?"Chargement du catalogue…":`${filtered.length} résultat(s)${error?" · catalogue partiel":""}`}</p>
        {filtered.length?<><div className={styles.books}>{filtered.slice(0,limit).map(tile)}</div>{filtered.length>limit&&<button className={styles.secondary} style={{marginTop:24}} onClick={()=>setLimit(n=>n+48)}>Afficher plus de textes</button>}</>:empty(loading?"Chargement du catalogue…":!configured?"Configure Supabase pour accéder aux textes.":error?"Aucun résultat dans les sources accessibles.":"Aucun texte correspondant.")}</>}
      {page === "library" && <><div className={styles.pageHeading}><h1>Ma bibliothèque</h1></div><p className={styles.muted}>Tes favoris sont conservés sur cet appareil.</p><a href="/hors-connexion/index.html" className={styles.resume}><BookOpen/><div><strong>Ma bibliothèque hors connexion</strong><p>Retrouve les textes enregistrés sur cet appareil.</p></div><ChevronRight/></a><PersonalReadingLibrary/>{shelf("Mes œuvres favorites", favoriteWorks)}</>}
      {page === "write" && <><div className={styles.pageHeading}><h1>Mon atelier</h1></div>
        {!draft&&<section className={styles.studioEntry}><span className={styles.studioIcon}><Feather size={25}/></span><div><h2>Mes œuvres</h2><p>Écris, retrouve tes œuvres en ligne et soumets-les à validation.</p></div><Link href="/communaute?onglet=works" className={styles.primary}>{user?"Ouvrir mon espace auteur":"Écrire avec mon compte"} <ChevronRight size={16}/></Link></section>}
        <div className={styles.pageHeading+ " "+styles.localTitle}><h2>Brouillons sur cet appareil</h2>{draft ? <button className={styles.secondary} onClick={() => {setDraft(null);setPreview(false);}}><ArrowLeft size={17}/> Mes brouillons</button> : <button className={styles.secondary} onClick={() => setDraft(makeDraft())}><Plus size={18}/> Nouveau brouillon</button>}</div>
        {!draft&&<p className={styles.muted}>Ces brouillons ne sont pas publiés. Tu peux les reprendre dans ton espace auteur ou écrire sans compte.</p>}
        {!draft ? <div className={styles.panel}>{drafts.length ? drafts.map(d => <div className={styles.draftRow} key={d.id}><button onClick={() => {setDraft(d);setPreview(false);}}><strong>{d.title || "Sans titre"}</strong><small>{d.category} · {d.chapters.length} chapitre(s)</small></button><button aria-label="Supprimer le brouillon" onClick={() => {if (confirm("Supprimer ce brouillon local ?")) {const next=drafts.filter(x=>x.id!==d.id);if(safeWrite("fayda_v2_drafts",next))setDrafts(next);}}}><Trash2 size={17}/></button></div>) : empty("Commence ton premier texte.")}</div> : <div className={styles.panel}>
          {preview ? <div className={styles.preview}><h2>{draft.title || "Sans titre"}</h2><p>{draft.category}</p>{draft.chapters.map((c,i) => <article key={i} dir="auto"><h3>{c.title}</h3><div>{c.text}</div></article>)}</div> : <><label>Titre de l’œuvre<input value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} placeholder="Titre de ton œuvre"/></label><label>Catégorie<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>{draft.chapters.map((c,i)=><div className={styles.chapter} key={i}><label>Titre du chapitre {i+1}<input value={c.title} onChange={e=>editChapter(i,"title",e.target.value)}/></label><label>Texte<textarea dir="auto" value={c.text} onChange={e=>editChapter(i,"text",e.target.value)} placeholder="Commence à écrire…"/></label>{draft.chapters.length>1&&<button className={styles.secondary} onClick={()=>setDraft({...draft,chapters:draft.chapters.filter((_,j)=>j!==i)})}>Retirer ce chapitre</button>}</div>)}<button className={styles.secondary} onClick={()=>setDraft({...draft,chapters:[...draft.chapters,{title:`Chapitre ${draft.chapters.length+1}`,text:""}]})}><Plus size={17}/> Ajouter un chapitre</button></>}
          <div className={styles.formActions}><button className={styles.secondary} onClick={()=>setPreview(!preview)}>{preview?"Modifier":"Prévisualiser"}</button><button className={styles.primary} onClick={saveDraft}><Check size={18}/> Enregistrer</button></div>
        </div>}</>}
      {page === "profile" && <><div className={styles.pageHeading}><h1>Mon profil</h1></div><div className={styles.panel}>{user ? <><div className={styles.profileLine}><UserRound size={32}/><div><strong>{user.email}</strong><p className={styles.muted}>Compte connecté</p></div></div><button className={styles.secondary} onClick={logout} disabled={authBusy}><LogOut size={17}/> Déconnexion</button></>:<><h2>Se connecter</h2><p className={styles.muted}>Accède à ton compte avec ton e-mail et ton mot de passe.</p><PasswordAuth/></>}</div>{user&&<div className={styles.profileActions}><Link href="/communaute?onglet=profile" className={styles.secondary}><UserRound size={19}/> Mon profil auteur <ChevronRight size={16}/></Link><Link href="/securite" className={styles.secondary}><ShieldCheck size={19}/> Sécurité du compte <ChevronRight size={16}/></Link>{editorialRole&&<Link href="/admin" className={styles.primary}><ShieldCheck size={19}/>{editorialRole==="admin"?"Tableau de bord administrateur":"Espace éditorial"}<ChevronRight size={16}/></Link>}</div>}<MobileSettings/><Link href="/aide" className={styles.secondary}>Centre d’aide <ChevronRight size={16}/></Link><div className={styles.panel}><h2>Sur cet appareil</h2><p>{favorites.length} favori(s) · {drafts.length} brouillon(s)</p></div></>}
      {notice && <div className={styles.notice} role="status">{notice}</div>}
    </main>
    <nav className={styles.mobileNav} aria-label="Navigation mobile">{nav}</nav>
  </div>;
}
