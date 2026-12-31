"use client";
import ReportsQueue,{ReportStory} from "./CommunityReportsV8";
import {brandCover} from "../lib/brand";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import Link from "./SmartLink";
import { ArrowLeft, Bell, Bookmark, ChartNoAxesColumn, TrendingUp, BookOpen, Check, ChevronRight, CircleUserRound, House, LibraryBig, Compass, Ellipsis, Feather, Heart, Plus, Search, ShieldCheck, Users } from "lucide-react";
import styles from "./CommunityHub.module.css";
import ReadingStudio from "./ReadingStudio";
import {communityBook,fetchPublicCommunity} from "../lib/public-reading";
import {Rankings,Collections,Inbox,AuthorStats,ChapterStats,ReaderTools,ReportQueue} from "./CommunityPlus";
import {AuthorDirectory,SocialDiscovery,FollowingFeed} from "./SocialDiscovery";
import Challenges from "./Challenges";
import ReadingClubs from "./ReadingClubs";
import ChapterDiscussion from "./ChapterDiscussion";
import AuthorReleases from "./AuthorReleases";
import DeviceAlerts,{showDeviceAlert} from "./DeviceAlerts";
import FeaturedStories from "./FeaturedStories";
import WelcomeGuide from "./WelcomeGuide";
import ChapterEditor,{RichChapter} from "./RichChapter";
import {moveItem} from "../lib/upgrade";
import AvatarEditor,{ProfileAvatar} from "./ProfileAvatar";
import {downloadBlob,filename} from "../lib/reading";
import {coverOptions,wordCount,readDraft,saveDraft,clearDraft,type CoverStyle} from "../lib/author-studio";
import type {Challenge} from "../lib/social";
import {parseDraft,publicationChecklist} from "../lib/community-import";
import {searchKey} from "../lib/search-text";

type Chapter = {title:string;text:string};
type Profile = {id:string;display_name:string;bio:string};
type Story = {id:string;cover_style?:CoverStyle;challenge_id?:string|null;author_id:string;title:string;synopsis:string;category:string;language:string;status:"draft"|"pending"|"published"|"rejected";chapters?:Chapter[];published_at:string|null;updated_at:string;author:Pick<Profile,"display_name"|"bio">|null};
type Editor = {id?:string;updatedAt?:string;coverStyle?:CoverStyle;challengeId?:string|null;challengeTitle?:string;title:string;synopsis:string;category:string;language:string;chapters:Chapter[]};
type Tab = "discover"|"works"|"profile"|"following"|"moderation"|"reader"|"author"|"rankings"|"collections"|"inbox"|"stats"|"authors"|"challenges"|"clubs";
const categories=["Poésie spirituelle","Méditation","Témoignage","Enseignement","Récit"];
const langs=[["fr","Français"],["ar","Arabe"],["wo","Wolof"],["en","Anglais"]];
import {configured} from "../lib/supabase-config";
const summary="id,author_id,title,synopsis,category,language,status,published_at,updated_at,cover_style,challenge_id,author:fayda_profiles!fayda_stories_author_id_fkey(display_name,bio)";
const statusLabel={draft:"Brouillon",pending:"En attente de validation",published:"Publié",rejected:"À réviser"};
const fresh=():Editor=>({coverStyle:"auto",title:"",synopsis:"",category:categories[0],language:"fr",chapters:[{title:"Chapitre 1",text:""}]});
const readLocal=():Editor[]=>{try{return (JSON.parse(localStorage.getItem("fayda_v2_drafts")||"[]") as Editor[]).filter(d=>Array.isArray(d.chapters));}catch{return [];}};
function date(x:string|null){return x?new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium"}).format(new Date(x)):"";}
const norm=(v:string)=>v.normalize("NFD").replace(/\p{M}/gu,"").replace(/ـ/g,"").toLowerCase();
function message(error:unknown){return error instanceof Error?error.message:"Cette action n’a pas pu être enregistrée. Réessaie.";}

export default function CommunityHub(){
  const [db,setDb]=useState<SupabaseClient|null>(null);
  const [user,setUser]=useState<User|null>(null);
  const [authReady,setAuthReady]=useState(!configured);
  const [storedProfile,setProfile]=useState<Profile|null>(null);
  const [moderatorId,setModerator]=useState<string|null>(null);
  const [principalId,setPrincipal]=useState<string|null>(null);
  const [tab,setTab]=useState<Tab>("discover");
  const [more,setMore]=useState(false);
  const [feed,setFeed]=useState<Story[]>([]);
  const [feedOrder,setFeedOrder]=useState("recent"),[followOnly,setFollowOnly]=useState(false),[feedMore,setFeedMore]=useState(false),[moreBusy,setMoreBusy]=useState(false),[feedPage,setFeedPage]=useState(0),[shown,setShown]=useState(12);
  const [storedStories,setMyStories]=useState<Story[]>([]);
  const [pending,setPending]=useState<Story[]>([]);
  const [followed,setFollowed]=useState<string[]>([]);
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("Toutes");
  const [contentLanguage,setContentLanguage]=useState("all");
  const [selected,setSelected]=useState<string|null>(null);
  const [story,setStory]=useState<Story|null>(null);
  const [authorId,setAuthorId]=useState<string|null>(null);
  const [authorProfile,setAuthorProfile]=useState<Profile|null>(null);
  const [authorStories,setAuthorStories]=useState<Story[]>([]);
  const [authorFilter,setAuthorFilter]=useState("Toutes");
  const [chapter,setChapter]=useState(0);
  const readingBook=useMemo(()=>story?.status==="published"?communityBook(story):null,[story]);
  const [likes,setLikes]=useState(0);
  const [liked,setLiked]=useState(false);
  const [edit,setEdit]=useState<Editor|null>(null);
  const [recovery,setRecovery]=useState<{edit:Editor;savedAt:number}|null>(null);
  const [autoSave,setAutoSave]=useState("");
  const [editorStep,setEditorStep]=useState(0);
  const [chapterIndex,setChapterIndex]=useState(0);
  const [workFilter,setWorkFilter]=useState<Story["status"]|"all">("all");
  const [localDrafts,setLocalDrafts]=useState<Editor[]>([]);
  const [preview,setPreview]=useState(false);
  const [name,setName]=useState("");
  const [bio,setBio]=useState("");
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(configured);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [interests,setInterests]=useState<string[]>([]);
  const [unread,setUnread]=useState<number|null>(null);

  const identity=useRef<string|null>(null);
  const storyRequest=useRef(0);
  const invalidateStory=useCallback(()=>{storyRequest.current+=1;return storyRequest.current;},[]);

  useEffect(()=>{
    const timer=window.setTimeout(()=>{
      setLocalDrafts(readLocal());
      restoreRoute();
    },0);
    function restoreRoute(){const params=new URLSearchParams(location.search);const id=params.get("oeuvre"),author=params.get("auteur"),t=params.get("onglet");setSelected(id);if(id)setTab("reader");else if(author){setAuthorId(author);setTab("author");}else if(t&&["works","profile","following","rankings","collections","inbox","stats","authors","challenges","clubs"].includes(t))setTab(t as Tab);else setTab("discover");}
    const onPop=restoreRoute;
    window.addEventListener("popstate",onPop);
    return()=>{clearTimeout(timer);window.removeEventListener("popstate",onPop);};
  },[]);
  useEffect(()=>{
    if(!configured)return;
    let disposed=false;let clean:(()=>void)|undefined;
    void import("../lib/supabase").then(({getSupabase})=>{const supabase=getSupabase();
      if(disposed)return;
      setDb(supabase);
      const {data:{subscription}}=supabase.auth.onAuthStateChange((_event, session)=>{
        if(!disposed){const id=session?.user.id??null;if(identity.current!==id){identity.current=id;setInterests([]);setUnread(null);setProfile(null);setModerator(null);setPrincipal(null);setMyStories([]);setPending([]);setFollowed([]);setEdit(null);setRecovery(null);setAutoSave("");setWorkFilter("all");setName("");setBio("");setStory(null);invalidateStory();}setUser(session?.user??null);setAuthReady(true);}
      });
      clean=()=>subscription.unsubscribe();
    }).catch(()=>{if(!disposed){setAuthReady(true);setLoading(false);setError("Impossible de connecter Supabase.");}});
    return()=>{disposed=true;clean?.();};
  },[invalidateStory]);
  const userId=user?.id??null;
  const [suspension,setSuspension]=useState<{id:string;reason:string}|null>(null);
  const suspended=suspension?.id===userId?suspension:null;
  useEffect(()=>{if(!db||!userId)return;let active=true;
    const check=()=>void db.from("fayda_suspensions").select("reason").eq("user_id",userId).maybeSingle().then(r=>{if(active&&!r.error)setSuspension(r.data?{id:userId,reason:r.data.reason}:null);});
    const t=setTimeout(check,0);window.addEventListener("focus",check);
    return()=>{active=false;clearTimeout(t);window.removeEventListener("focus",check);};
  },[db,userId,tab]);
  const profile=storedProfile?.id===userId?storedProfile:null;
  const isPrincipal=Boolean(userId&&principalId===userId);
  const isModerator=isPrincipal||Boolean(userId&&moderatorId===userId);
  const myStories=storedStories.filter(s=>s.author_id===userId);
  useEffect(()=>{if(!userId)return;const t=setTimeout(()=>setRecovery(readDraft<Editor>(userId)),0);return()=>clearTimeout(t);},[userId]);
  useEffect(()=>{if(!userId||!edit)return;const t=setTimeout(()=>{if(saveDraft(userId,edit)){setAutoSave("Brouillon local sauvegardé");setRecovery(readDraft<Editor>(userId));}else setAutoSave("Sauvegarde locale indisponible : enregistre dans ton compte.");},0);return()=>{clearTimeout(t);};},[userId,edit]);
  useEffect(()=>{if(!edit||!userId)return;const flush=()=>{if(identity.current===userId)saveDraft(userId,edit);};window.addEventListener("pagehide",flush);return()=>window.removeEventListener("pagehide",flush);},[edit,userId]);
  function closeEditor(){setEditorStep(0);setChapterIndex(0);if(edit&&userId){if(!saveDraft(userId,edit)&&!confirm("Sauvegarde locale impossible. Fermer sans sauvegarder ?"))return;setRecovery(readDraft<Editor>(userId));}setEdit(null);setPreview(false);}

  const refresh=useCallback(async()=>{
    if(!db)return;
    setLoading(true);setError("");
    try{
      const publicList=await db.from("fayda_stories").select(summary).eq("status","published").order("published_at",{ascending:false}).order("id").limit(100);
      if(publicList.error)throw new Error("Le module communautaire n’est pas installé ou le catalogue est indisponible.");
      setFeed((publicList.data||[]) as unknown as Story[]);setFeedPage(0);setFeedMore(publicList.data?.length===100);setShown(12);
      if(userId){
        const [p,own,follows,role,adminRole]=await Promise.all([
          db.from("fayda_profiles").select("id,display_name,bio").eq("id",userId).maybeSingle(),
          db.from("fayda_stories").select(summary).eq("author_id",userId).order("updated_at",{ascending:false}),
          db.from("fayda_follows").select("author_id").eq("follower_id",userId),
          db.from("fayda_moderators").select("user_id").eq("user_id",userId).maybeSingle(),
          db.rpc("fayda_is_admin")
        ]);
        if(p.error||own.error||follows.error||role.error)throw new Error("Impossible de charger ton espace. Vérifie les permissions du module.");
        if(identity.current!==userId)return;setProfile(p.data);setName(p.data?.display_name??"");setBio(p.data?.bio??"");setMyStories((own.data||[]) as unknown as Story[]);setFollowed((follows.data||[]).map(x=>x.author_id));setModerator(role.data?userId:null);setPrincipal(!adminRole.error&&adminRole.data===true?userId:null);
        if(role.data||(!adminRole.error&&adminRole.data===true)){const items=await db.from("fayda_stories").select(summary).eq("status","pending").order("updated_at",{ascending:true});if(items.error)throw items.error;if(identity.current===userId)setPending((items.data||[]) as unknown as Story[]);}else setPending([]);
      }else if(!identity.current){setProfile(null);setMyStories([]);setFollowed([]);setModerator(null);setPrincipal(null);setPending([]);}
    }catch(e){setError(message(e));}finally{setLoading(false);}
  },[db,userId]);
  useEffect(()=>{if(!db||!authReady)return;const timer=window.setTimeout(()=>void refresh(),0);return()=>clearTimeout(timer);},[db,authReady,refresh]);

  const loadStory=useCallback(async(id:string)=>{
    if(!db)return;
    const request=invalidateStory();
    setStory(null);setChapter(0);setLikes(0);setLiked(false);setError("");
    const r=await db.from("fayda_stories").select(summary+",chapters").eq("id",id).maybeSingle();
    if(request!==storyRequest.current)return;
    if(r.error||!r.data){setError("Cette œuvre n’est pas disponible ou n’est pas encore publiée.");return;}
    const result=r.data as unknown as Story;
    setStory(result);
    if(result.status!=="published")return;
    const [l,me]=await Promise.all([
      db.from("fayda_likes").select("story_id",{count:"exact",head:true}).eq("story_id",id),
      userId?db.from("fayda_likes").select("story_id").eq("story_id",id).eq("user_id",userId).maybeSingle():Promise.resolve({data:null,error:null})
    ]);
    if(request!==storyRequest.current)return;
    if(l.error||me.error){setError("Certaines interactions ne peuvent pas être chargées.");return;}
    setLikes(l.count||0);setLiked(Boolean(me.data));
  },[db,userId,invalidateStory]);
  useEffect(()=>{if(tab!=="reader"||!selected||!db||!authReady)return;const timer=window.setTimeout(()=>void loadStory(selected),0);return()=>clearTimeout(timer);},[tab,selected,db,authReady,loadStory]);

  function go(t:Tab){setMore(false);setTab(t);setNotice("");setError("");if(t!=="reader"){setSelected(null);history.pushState(null,"",t==="discover"?"/communaute":"/communaute?onglet="+encodeURIComponent(t));}if(t==="works")setPreview(false);if(t==="profile"){setName(profile?.display_name??"");setBio(profile?.bio??"");}}
  function open(id:string){setMore(false);setNotice("");setError("");setStory(null);setSelected(id);setTab("reader");history.pushState(null,"","/communaute?oeuvre="+encodeURIComponent(id));}
  function authorView(id:string){setAuthorFilter("Toutes");setNotice("");setError("");setAuthorId(id);setAuthorProfile(null);setAuthorStories([]);setTab("author");setSelected(null);history.pushState(null,"","/communaute?auteur="+encodeURIComponent(id));}
  useEffect(()=>{if(!db||tab!=="author"||!authorId)return;let active=true;const t=setTimeout(()=>{setAuthorProfile(null);setAuthorStories([]);void Promise.all([db.from("fayda_profiles").select("id,display_name,bio").eq("id",authorId).maybeSingle(),db.from("fayda_stories").select(summary).eq("author_id",authorId).eq("status","published").order("published_at",{ascending:false}).limit(100)]).then(([p,s])=>{if(!active)return;if(p.error||s.error||!p.data)setError("Profil indisponible.");else{setAuthorProfile(p.data);setAuthorStories((s.data||[]) as unknown as Story[]);}});},0);return()=>{active=false;clearTimeout(t);};},[db,tab,authorId]);
  useEffect(()=>{if(!db||!userId||!profile)return;let active=true;let pending=false;const check=()=>{if(pending||document.visibilityState!=="visible")return;pending=true;void Promise.all([db.rpc("fayda_inbox"),db.from("fayda_inbox_seen").select("seen_at").eq("user_id",userId).maybeSingle()]).then(([r,s])=>{if(!active)return;if(r.error||s.error)setUnread(null);else {const events=(r.data||[]).filter((e:{occurred_at:string})=>!s.data?.seen_at||Date.parse(e.occurred_at)>Date.parse(s.data.seen_at));setUnread(events.length);const latest=events.map((e:{occurred_at:string})=>e.occurred_at).sort((a:string,b:string)=>Date.parse(b)-Date.parse(a))[0];if(latest&&identity.current===userId)void showDeviceAlert(userId,latest);}}).finally(()=>{pending=false;});};const t=setTimeout(check,0);const timer=setInterval(check,60000);window.addEventListener("focus",check);return()=>{active=false;clearTimeout(t);clearInterval(timer);window.removeEventListener("focus",check);};},[db,userId,profile,tab]);
  function participate(c:Challenge){if(!needProfile()||recovery&&!confirm("Commencer cette participation remplacera la copie automatique locale existante. Continuer ?"))return;go("works");setEdit({...fresh(),challengeId:c.id,challengeTitle:c.title});setPreview(false);}
  async function doAction(fn:()=>Promise<void>){setBusy(true);setNotice("");setError("");try{await fn();}catch(e){setError(message(e));}finally{setBusy(false);}}
  async function loadMoreFeed(){if(!db||moreBusy||loading||!feedMore)return;setMoreBusy(true);setError("");try{const offset=(feedPage+1)*100;const r=await db.from("fayda_stories").select(summary).eq("status","published").order("published_at",{ascending:false}).order("id").range(offset,offset+99);if(r.error)throw Error("Impossible de charger davantage de publications.");const rows=(r.data||[]) as unknown as Story[];setFeed(old=>[...new Map([...old,...rows].map(s=>[s.id,s])).values()]);setFeedPage(v=>v+1);setFeedMore(rows.length===100);setShown(n=>n+12);}catch(e){setError(message(e));}finally{setMoreBusy(false);}}
  async function importDraft(file:File){if(!needProfile()||!userId)return;const owner=userId;if(file.size>2_000_000){setError("Fichier trop volumineux (2 Mo maximum).");return;}try{const imported=parseDraft(await file.text());if(identity.current!==owner)return;if((recovery||edit)&&!confirm("Remplacer le brouillon automatique de cet appareil ? Aucun brouillon en ligne ne sera supprimé."))return;setEdit({...fresh(),...imported});setEditorStep(0);setChapterIndex(0);setPreview(false);setNotice("Brouillon importé localement. Vérifie le contenu avant de l’enregistrer ou de le soumettre.");setError("");}catch(e){setError(message(e));}}
  function needProfile(){if(suspended){setNotice("Tes contributions sont suspendues. La lecture reste accessible.");return false;}if(!userId||!profile||!db){setNotice("Connecte-toi et complète ton profil public pour participer.");return false;}return true;}
  async function saveProfile(e:React.FormEvent){e.preventDefault();if(!db||!userId)return;await doAction(async()=>{const payload={display_name:name.trim(),bio:bio.trim()};const q=profile?db.from("fayda_profiles").update(payload).eq("id",userId):db.from("fayda_profiles").insert({id:userId,...payload});const r=await q.select("id,display_name,bio").single();if(r.error||!r.data)throw new Error("Le profil n’a pas pu être enregistré.");setProfile(r.data);setNotice("Profil public enregistré.");});}
  async function saveStory(submit:boolean){if(!needProfile()||!edit||!db||!userId)return;
    if(!edit.title.trim()||edit.title.length>160||edit.synopsis.length>1200||edit.chapters.some(c=>!c.title.trim()||c.title.length>160||c.text.length>30000)||(submit&&!publicationChecklist({...edit,coverStyle:edit.coverStyle||"auto"}).every(c=>c.ok))){setError("Renseigne le titre, les titres des chapitres et, pour soumettre, tous les textes.");return;}
    await doAction(async()=>{
      const payload={title:edit.title.trim(),synopsis:edit.synopsis.trim(),category:edit.category,language:edit.language,cover_style:edit.coverStyle||"auto",chapters:edit.chapters.map(c=>({title:c.title.trim(),text:c.text})),status:submit?"pending":"draft",...(edit.challengeId!==undefined?{challenge_id:edit.challengeId}:{})};
      const q=edit.id?db.from("fayda_stories").update(payload).eq("id",edit.id).eq("updated_at",edit.updatedAt||"1970-01-01T00:00:00Z"):db.from("fayda_stories").insert({author_id:userId,...payload});
      const r=await q.select("id,status").single();if(r.error||!r.data)throw new Error("Enregistrement refusé. Vérifie l’état de l’œuvre, la connexion et, pour un défi, sa date de clôture ou une participation existante.");
      clearDraft(userId);setRecovery(null);setEdit(null);setPreview(false);await refresh();setNotice(submit?"Œuvre soumise à la validation. Elle n’est pas encore publique.":"Brouillon enregistré dans ton compte.");
    });
  }
  async function editStory(id:string){if(!db)return;if(recovery&&!confirm("Ouvrir le brouillon en ligne remplacera la copie automatique locale existante. Continuer ?"))return;await doAction(async()=>{const r=await db.from("fayda_stories").select("id,title,synopsis,category,language,chapters,status,author_id,challenge_id,cover_style,updated_at").eq("id",id).single();if(r.error||!r.data||r.data.author_id!==userId||!["draft","rejected"].includes(r.data.status))throw new Error("Cette œuvre n’est plus modifiable.");setEdit({id:r.data.id,updatedAt:r.data.updated_at,coverStyle:r.data.cover_style,title:r.data.title,synopsis:r.data.synopsis,category:r.data.category,language:r.data.language,chapters:r.data.chapters,challengeId:r.data.challenge_id});setEditorStep(0);setChapterIndex(0);setPreview(false);setTab("works");});}
  async function like(){if(!needProfile()||!db||!story||!userId)return;await doAction(async()=>{const r=liked?await db.from("fayda_likes").delete().eq("story_id",story.id).eq("user_id",userId).select("story_id"):await db.from("fayda_likes").insert({story_id:story.id,user_id:userId}).select("story_id");if(r.error||!r.data?.length)throw new Error("Impossible d’enregistrer l’appréciation.");setLiked(!liked);setLikes(n=>Math.max(0,n+(liked?-1:1)));});}
  async function follow(id:string){if(!needProfile()||!db||!userId||id===userId)return;const has=followed.includes(id);await doAction(async()=>{const r=has?await db.from("fayda_follows").delete().eq("follower_id",userId).eq("author_id",id).select("author_id"):await db.from("fayda_follows").insert({follower_id:userId,author_id:id}).select("author_id");if(r.error||!r.data?.length)throw new Error("Impossible de modifier l’abonnement.");setFollowed(old=>has?old.filter(x=>x!==id):[...old,id]);});}
  async function moderate(id:string,status:"published"|"rejected"){if(!db||!isPrincipal)return;if(!confirm(status==="published"?"Confirmer la publication publique ?":"Renvoyer cette œuvre à correction ?"))return;await doAction(async()=>{const r=await db.from("fayda_stories").update({status}).eq("id",id).select("id,status").single();if(r.error||!r.data)throw new Error("Transition de modération refusée.");await refresh();if(status==="rejected")go("moderation");else if(tab==="reader")await loadStory(id);setNotice(status==="published"?"Œuvre publiée.":"Œuvre renvoyée à l’auteur.");});}
  async function deleteDraft(id:string){if(!db||!confirm("Supprimer définitivement ce brouillon en ligne ?"))return;await doAction(async()=>{const r=await db.from("fayda_stories").delete().eq("id",id).select("id");if(r.error||!r.data?.length)throw new Error("Suppression refusée.");await refresh();setNotice("Brouillon supprimé.");});}

  const filtered=feed.filter(s=>(!followOnly||!userId||followed.includes(s.author_id))&&(contentLanguage==="all"||s.language===contentLanguage)&&(category==="Toutes"||s.category===category)&&searchKey(s.title+" "+s.synopsis+" "+(s.author?.display_name||"")).includes(searchKey(query))).sort((a,b)=>feedOrder==="title"?a.title.localeCompare(b.title,"fr"):Date.parse(b.published_at||"")-Date.parse(a.published_at||"")||a.id.localeCompare(b.id));
  const card=(s:Story)=><button key={s.id} className={styles.card} onClick={()=>open(s.id)}><div className={`${styles.cover} ${styles["cover"+brandCover("community",s.cover_style,s.id)]}`}><span>{s.category}</span><strong dir="auto">{s.title}</strong><small>{s.author?.display_name||"Auteur"}</small></div><h3 dir="auto">{s.title}</h3><p>{s.author?.display_name||"Auteur"}</p><small>{statusLabel[s.status]}</small></button>;
  const empty=(text:string)=><div className={styles.empty}>{text}</div>;
  const login=<div className={styles.panel}><h2>Rejoins la communauté</h2><p>Connecte-toi ou crée ton compte FaydaReads pour participer.</p><Link className={styles.primary} href="/#profil">Se connecter <ChevronRight size={17}/></Link></div>;
  const incomplete=<div className={styles.panel}><h2>Crée ton profil auteur</h2><p>Ton nom public et ta biographie seront visibles par les lecteurs.</p><button className={styles.primary} onClick={()=>go("profile")}>Compléter mon profil</button></div>;
  const navItems=[{id:"discover" as Tab,label:"Découvrir",icon:Compass},{id:"authors" as Tab,label:"Auteurs",icon:CircleUserRound},{id:"challenges" as Tab,label:"Défis",icon:BookOpen},{id:"clubs" as Tab,label:"Clubs",icon:Users},{id:"works" as Tab,label:"Mes œuvres",icon:Feather},{id:"following" as Tab,label:"Abonnements",icon:Users},{id:"rankings" as Tab,label:"Classements",icon:TrendingUp},{id:"collections" as Tab,label:"Collections",icon:Bookmark},{id:"inbox" as Tab,label:"Notifications",icon:Bell},{id:"stats" as Tab,label:"Statistiques",icon:ChartNoAxesColumn},{id:"profile" as Tab,label:"Profil",icon:CircleUserRound},...(isModerator?[{id:"moderation" as Tab,label:"Modération",icon:ShieldCheck}]:[])];
  const plusProps={db,userId,hasProfile:Boolean(profile),open};
  const socialProps={...plusProps,followed,openAuthor:authorView,follow:(id:string)=>void follow(id),busy};
  return <main className={styles.root} data-reading={tab==="reader"}>
    <header className={styles.header}><Link href="/" className={styles.brand}><span className="fayda-mark" aria-hidden="true"/><div>FaydaReads<small>Communauté</small></div></Link><Link className={styles.back} href="/"><ArrowLeft size={16}/> Bibliothèque</Link></header>
    <nav className={styles.nav} aria-label="Espace communautaire">{navItems.map(({id,label,icon:Icon})=><button key={id} onClick={()=>go(id)} aria-current={tab===id?"page":undefined} className={tab===id?styles.active:""}><Icon size={18}/>{label}{id==="inbox"&&userId&&profile&&unread!==null&&unread>0&&<span className={styles.unreadBadge} aria-label={unread+" notifications non lues"}>{unread}</span>}</button>)}</nav>
    {tab!=="reader"&&<><nav className={styles.communityMobileNav} aria-label="Navigation mobile"><Link href="/"><House size={20}/><span>Accueil</span></Link><Link href="/explorer"><Compass size={20}/><span>Découvrir</span></Link><button aria-current={tab==="works"?"page":undefined} className={tab==="works"?styles.active:""} onClick={()=>go("works")}><Feather size={20}/><span>Écrire</span></button><Link href="/#bibliotheque"><LibraryBig size={20}/><span>Bibliothèque</span></Link><Link href="/#profil"><CircleUserRound size={20}/><span>Profil</span></Link></nav><button className={styles.communityMenuToggle+" "+styles.secondary} aria-expanded={more} aria-controls="community-more" onClick={()=>setMore(!more)}><Ellipsis size={20}/> Menu communauté{unread!==null&&unread>0?" · "+unread:""}</button>{more&&<div id="community-more" className={styles.communityMore}><div className={styles.heading}><strong>Plus de fonctionnalités</strong><button className={styles.secondary} onClick={()=>setMore(false)}>Fermer</button></div>{navItems.map(({id,label,icon:Icon})=><button key={id} className={tab===id?styles.active:""} aria-current={tab===id?"page":undefined} onClick={()=>go(id)}><Icon size={19}/>{label}</button>)}</div>}</>}
    {!configured&&<div className={styles.info}>Aperçu local : configure le projet Supabase et installe le script SQL V2.1 pour activer les comptes et les publications.</div>}
    {suspended&&<div className={styles.info} role="status"><strong>Contributions suspendues.</strong> La lecture reste disponible. Motif : {suspended.reason}</div>}
    {error&&<div className={styles.error} role="alert">{error}</div>}
    {notice&&<div className={styles.info} role="status">{notice}</div>}
    {tab==="discover"&&<><section className={styles.hero}><div><h1>Les voix de la Fayḍa.</h1><p>Découvre les poèmes, récits et méditations des condisciples.</p><button className={styles.primary} onClick={()=>go("works")}>Écrire une œuvre <Feather size={17}/></button></div><BookOpen size={75}/></section><div className={styles.search}><Search size={19}/><input aria-label="Rechercher une œuvre ou un auteur" placeholder="Rechercher une œuvre ou un auteur" value={query} onChange={e=>{setQuery(e.target.value);setShown(12);}}/></div><div className={styles.filters}>{["Toutes",...categories].map(c=><button key={c} aria-pressed={category===c} className={category===c?styles.selected:""} onClick={()=>{setCategory(c);setShown(12);}}>{c}</button>)}</div><label>Langue des publications<select aria-label="Langue des publications" value={contentLanguage} onChange={e=>{setContentLanguage(e.target.value);setShown(12);}}><option value="all">Toutes les langues</option>{langs.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><div className={styles.formGrid}><label>Trier les publications<select value={feedOrder} onChange={e=>{setFeedOrder(e.target.value);setShown(12);}}><option value="recent">Plus récentes</option><option value="title">Titre A à Z</option></select></label>{userId&&<label className={styles.followFilter}><input type="checkbox" checked={followOnly} onChange={e=>{setFollowOnly(e.target.checked);setShown(12);}}/> Auteurs que je suis</label>}</div>{!query&&category==="Toutes"&&contentLanguage==="all"&&!followOnly&&<><FeaturedStories db={db} open={open}/><WelcomeGuide key={userId||"guest"} userId={userId} onChange={setInterests} authors={()=>go("authors")} write={()=>go("works")}/><SocialDiscovery interests={interests} key={userId||"guest"} {...socialProps} recent={feed} onAuthors={()=>go("authors")}/></>}<div className={styles.heading}><h2>Publications</h2><small>{filtered.length} résultat(s) chargé(s)</small></div>{loading?empty("Chargement…"):filtered.length?<div className={styles.grid}>{filtered.slice(0,shown).map(card)}</div>:empty(!configured?"Catalogue communautaire non connecté.":error?"Catalogue indisponible.":"Aucune œuvre chargée ne correspond.")}{shown<filtered.length&&<button className={styles.secondary} onClick={()=>setShown(n=>n+12)}>Afficher plus</button>}{feedMore&&<><p className={styles.muted}>La recherche et les filtres portent sur les publications chargées. Charge la suite pour explorer davantage.</p><button className={styles.secondary} disabled={moreBusy||loading} onClick={()=>void loadMoreFeed()}>{moreBusy?"Chargement…":"Charger 100 publications supplémentaires"}</button></>}</>}
    {tab==="authors"&&<AuthorDirectory key={userId||"guest"} {...socialProps}/>}
    {tab==="challenges"&&<Challenges key={userId||"guest"} db={db} userId={userId} hasProfile={Boolean(profile)} participate={participate} open={open} editParticipation={id=>{go("works");void editStory(id);}} onProfile={()=>go("profile")}/>}
    {tab==="clubs"&&<ReadingClubs key={userId||"guest"} {...plusProps} moderator={isModerator} works={feed} onProfile={()=>go("profile")}/>}
    {tab==="rankings"&&<Rankings key={userId||"guest"} {...plusProps} followed={followed}/>}
    {tab==="collections"&&<Collections key={userId||"guest"} {...plusProps}/>}
    {tab==="inbox"&&<><Inbox key={userId||"guest"} {...plusProps} onUnread={setUnread}/>{userId&&<DeviceAlerts key={userId} userId={userId}/>}</>}
    {tab==="stats"&&<><AuthorStats key={userId||"guest"} {...plusProps}/><ChapterStats key={"chapters:"+userId} {...plusProps}/></>}
    {tab==="profile"&&<><h1>Mon profil auteur</h1>{!authReady?empty("Vérification de la connexion…"):!userId?login:<>{profile&&db&&<AvatarEditor key={profile.id} db={db} id={profile.id} name={profile.display_name}/>}<form className={styles.panel} onSubmit={saveProfile}><h2>Identité publique</h2><p>Ton e-mail de connexion n’est pas affiché aux lecteurs.</p><label>Nom public<input required minLength={2} maxLength={70} value={name} onChange={e=>setName(e.target.value)} placeholder="Ton nom ou pseudonyme"/></label><label>Biographie<textarea maxLength={500} rows={4} value={bio} onChange={e=>setBio(e.target.value)} placeholder="Présente ton parcours et tes écrits…"/></label><button className={styles.primary} disabled={busy}>Enregistrer le profil</button>{profile&&<button type="button" className={styles.secondary} onClick={()=>void authorView(profile.id)}>Voir mon profil public</button>}</form></>}</>}
    {tab==="works"&&<><div className={styles.heading}><h1>Mes œuvres</h1>{userId&&profile&&!edit&&<button className={styles.primary} onClick={()=>{if(!recovery||confirm("Un brouillon local existe. Commencer une nouvelle œuvre remplacera cette copie locale. Continuer ?")){setEditorStep(0);setChapterIndex(0);setEdit(fresh());setPreview(false);}}}><Plus size={17}/> Nouvelle œuvre</button>}</div>{!authReady?empty("Vérification de la connexion…"):!userId?login:!profile?incomplete:edit?<div className={styles.panel}><div className={styles.heading}><h2>{preview?"Prévisualisation":"Atelier d’écriture"}</h2><button className={styles.secondary} onClick={closeEditor}>Fermer</button></div><p className={styles.muted} role="status">{autoSave||"Sauvegarde locale automatique"} · Sur cet appareil. Sur un appareil partagé, efface la copie locale après usage.</p>{edit.challengeId&&<div className={styles.info}>Participation au défi {edit.challengeTitle||""}<button className={styles.secondary} onClick={()=>setEdit({...edit,challengeId:null,challengeTitle:undefined})}>Écrire hors défi</button></div>}<nav className={styles.editorSteps} aria-label="Étapes de création">{["Informations","Couverture","Rédaction","Publication"].map((label,i)=><button key={label} type="button" aria-current={editorStep===i?"step":undefined} onClick={()=>{setEditorStep(i);setPreview(i===3);}}>{i+1}. {label}</button>)}</nav>{preview?<div className={styles.preview}><section className={styles.publishChecklist}><h3>Vérification avant soumission</h3>{publicationChecklist({...edit,coverStyle:edit.coverStyle||"auto"}).map(c=><p key={c.label}>{c.ok?"✓":"○"} {c.label}</p>)}<p className={styles.muted}>La publication reste soumise à l’administrateur principal.</p></section><h2 dir="auto">{edit.title||"Sans titre"}</h2><p dir="auto">{edit.synopsis}</p>{edit.chapters.map((c,i)=><article key={i} lang={edit.language} dir={edit.language==="ar"?"rtl":"auto"}><h3>{c.title}</h3><p><RichChapter text={c.text}/></p></article>)}</div>:<>{editorStep===0&&<><label>Titre<input maxLength={160} value={edit.title} onChange={e=>setEdit({...edit,title:e.target.value})} placeholder="Titre de ton œuvre"/></label><label>Résumé<textarea rows={3} maxLength={1200} value={edit.synopsis} onChange={e=>setEdit({...edit,synopsis:e.target.value})}/></label><div className={styles.formGrid}><label>Catégorie<select value={edit.category} onChange={e=>setEdit({...edit,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Langue<select value={edit.language} onChange={e=>setEdit({...edit,language:e.target.value})}>{langs.map(([id,t])=><option key={id} value={id}>{t}</option>)}</select></label></div></>}{editorStep===1&&<div className={styles.authorCover}><label>Couverture<select aria-label="Couverture" value={edit.coverStyle||"auto"} onChange={e=>setEdit({...edit,coverStyle:e.target.value as CoverStyle})}>{coverOptions.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label><div className={`${styles.cover} ${styles["cover"+brandCover("community",edit.coverStyle,edit.id||edit.title)]}`}><strong dir="auto">{edit.title||"Titre de l’œuvre"}</strong><small>{profile.display_name}</small></div></div>}{editorStep===2&&<><label>Chapitre à modifier<select aria-label="Chapitre à modifier" value={Math.min(chapterIndex,edit.chapters.length-1)} onChange={e=>setChapterIndex(+e.target.value)}>{edit.chapters.map((c,i)=><option key={i} value={i}>{i+1}. {c.title}</option>)}</select></label>{edit.chapters.map((c,i)=>i===Math.min(chapterIndex,edit.chapters.length-1)?<div key={i} className={styles.chapter}><label>Titre du chapitre {i+1}<input maxLength={160} value={c.title} onChange={e=>setEdit({...edit,chapters:edit.chapters.map((old,k)=>k===i?{...old,title:e.target.value}:old)})}/></label><ChapterEditor index={i} language={edit.language} text={c.text} onChange={text=>setEdit({...edit,chapters:edit.chapters.map((old,k)=>k===i?{...old,text}:old)})}/><div className={styles.actions}><button className={styles.secondary} disabled={i===0} onClick={()=>{setEdit({...edit,chapters:moveItem(edit.chapters,i,i-1)});setChapterIndex(i-1);}}>Monter</button><button className={styles.secondary} disabled={i===edit.chapters.length-1} onClick={()=>{setEdit({...edit,chapters:moveItem(edit.chapters,i,i+1)});setChapterIndex(i+1);}}>Descendre</button></div>{edit.chapters.length>1&&<button className={styles.secondary} onClick={()=>{if(confirm("Retirer ce chapitre du brouillon ?")){setEdit({...edit,chapters:edit.chapters.filter((_,k)=>k!==i)});setChapterIndex(Math.max(0,i-1));}}}>Retirer le chapitre</button>}</div>:null)}<p className={styles.muted}>{edit.chapters.length} chapitre(s) · {wordCount(edit.chapters.map(c=>c.text).join(" "))} mots</p><button className={styles.secondary} disabled={edit.chapters.length>=30} onClick={()=>{setChapterIndex(edit.chapters.length);setEdit({...edit,chapters:[...edit.chapters,{title:`Chapitre ${edit.chapters.length+1}`,text:""}]});}}><Plus size={17}/> Ajouter un chapitre</button></>}</>}<div className={styles.editorActions}>{editorStep>0&&<button className={styles.secondary} onClick={()=>{setEditorStep(editorStep-1);setPreview(false);}}>Précédent</button>}{editorStep<3&&<button className={styles.primary} onClick={()=>{setEditorStep(editorStep+1);setPreview(editorStep===2);}}>Continuer</button>}<button className={styles.secondary} onClick={()=>downloadBlob(new Blob([JSON.stringify({title:edit.title,synopsis:edit.synopsis,language:edit.language,category:edit.category,chapters:edit.chapters,coverStyle:edit.coverStyle},null,2)],{type:"application/json"}),filename(edit.title)+".json")}>Télécharger le brouillon</button><button className={styles.secondary} disabled={busy} onClick={()=>void saveStory(false)}>Enregistrer le brouillon</button>{editorStep===3&&<button className={styles.primary} disabled={busy||!publicationChecklist({...edit,coverStyle:edit.coverStyle||"auto"}).every(c=>c.ok)} onClick={()=>void saveStory(true)}>Soumettre à validation</button>}</div></div>:<><div className={styles.panel}><h2>Importer un brouillon JSON</h2><p className={styles.muted}>Réutilise un export de ton atelier. Il sera ouvert en brouillon privé, sans publication automatique.</p><label>Choisir un fichier<input type="file" accept=".json,application/json" disabled={busy||!!suspended} onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void importDraft(f);}}/></label></div><p className={styles.muted}>Seules les œuvres validées deviennent publiques. Un texte soumis est verrouillé jusqu’à décision.</p><div className={styles.authorMetrics}>{([["all","Toutes"],["draft","Brouillons"],["pending","En validation"],["published","Publiées"],["rejected","À corriger"]] as const).map(([key,label])=><button key={key} aria-pressed={workFilter===key} onClick={()=>setWorkFilter(key)}><strong>{myStories.filter(s=>key==="all"||s.status===key).length}</strong><small>{label}</small></button>)}</div>{recovery&&<div className={styles.panel}><h2>Brouillon automatique</h2><p dir="auto">{recovery.edit.title||"Sans titre"}</p><small>Enregistré sur cet appareil : {new Date(recovery.savedAt).toLocaleString("fr-FR")}</small><div className={styles.actions}><button className={styles.primary} onClick={()=>{setEditorStep(0);setChapterIndex(0);setEdit(recovery.edit);setPreview(false);}}>Reprendre le brouillon automatique</button><button className={styles.secondary} onClick={()=>{if(userId&&confirm("Effacer la copie locale ? Le brouillon en ligne, s’il existe, sera conservé.")){clearDraft(userId);setRecovery(null);}}}>Effacer la copie locale</button></div></div>}<AuthorReleases key={userId||"guest"} db={db} userId={userId} mode="author" works={myStories}/>{localDrafts.length>0&&<div className={styles.panel}><h2>Reprendre un brouillon local</h2>{localDrafts.map((d,i)=><button key={i} className={styles.row} onClick={()=>{if(recovery&&!confirm("Une copie automatique existe déjà. Reprendre ce brouillon local à sa place ?"))return;setEdit({...fresh(),title:d.title,category:d.category,chapters:d.chapters.map(c=>({title:c.title,text:c.text}))});setPreview(false);}}>{d.title||"Sans titre"} <ChevronRight size={16}/></button>)}</div>}{myStories.filter(s=>workFilter==="all"||s.status===workFilter).length?myStories.filter(s=>workFilter==="all"||s.status===workFilter).map(s=><article className={styles.panel} key={s.id}><div className={styles.heading}><h2 dir="auto">{s.title}</h2><span className={styles.badge}>{statusLabel[s.status]}</span></div><p>{s.category}</p><div className={styles.actions}><button className={styles.secondary} onClick={()=>open(s.id)}>Lire</button>{["draft","rejected"].includes(s.status)&&<><button className={styles.secondary} onClick={()=>void editStory(s.id)}>Modifier</button><button className={styles.secondary} disabled={busy} onClick={()=>void deleteDraft(s.id)}>Supprimer</button></>}</div></article>):empty("Aucune œuvre dans ton espace.")}</>}</>}
    {tab==="following"&&<FollowingFeed key={userId||"guest"} {...socialProps} openAuthors={()=>go("authors")}/>}
    {tab==="author"&&<>{authorProfile?<><div className={styles.panel}><div className={styles.heading}><div><ProfileAvatar key={authorProfile.id} db={db} id={authorProfile.id} name={authorProfile.display_name}/><h1>{authorProfile.display_name}</h1><p dir="auto">{authorProfile.bio||"Aucune biographie."}</p><div className={styles.authorFacts}><span><strong>{authorStories.length}{authorStories.length===100?"+":""}</strong> œuvres publiées affichées</span>{authorStories[0]?.published_at&&<span>Dernière publication : {date(authorStories[0].published_at)}</span>}</div></div>{userId!==authorId&&authorId&&<button className={styles.primary} disabled={busy} onClick={()=>void follow(authorId)}>{followed.includes(authorId)?"Ne plus suivre":"Suivre"}</button>}</div></div><div className={styles.heading}><h2>Œuvres publiées</h2><button className={styles.secondary} onClick={()=>{if(navigator.clipboard)void navigator.clipboard.writeText(location.origin+"/communaute?auteur="+encodeURIComponent(authorProfile.id)).then(()=>setNotice("Lien du profil copié.")).catch(()=>setNotice("Copie indisponible : utilise l’adresse de cette page."));else setNotice("Copie indisponible : utilise l’adresse de cette page.");}}>Partager le profil</button></div>{authorStories.length>0&&<div className={styles.filters}>{["Toutes",...new Set(authorStories.map(s=>s.category))].map(c=><button key={c} aria-pressed={authorFilter===c} className={authorFilter===c?styles.selected:""} onClick={()=>setAuthorFilter(c)}>{c}</button>)}</div>}{authorStories.length?<div className={styles.grid}>{authorStories.filter(s=>authorFilter==="Toutes"||s.category===authorFilter).map(card)}</div>:empty("Aucune œuvre publiée.")}</>:empty(error?"Profil indisponible.":"Chargement du profil…")}</>}
    {tab==="moderation"&&isModerator&&<>{db&&userId&&<ReportsQueue key={userId} db={db} userId={userId} canWithdraw={isPrincipal}/>}<h1>Validation éditoriale</h1><p className={styles.muted}>Consulte chaque œuvre. Seul l’administrateur principal décide de la validation et de la publication.</p>{pending.length?pending.map(s=><div className={styles.panel} key={s.id}><h2>{s.title}</h2><p>{s.author?.display_name||"Auteur"} · {s.category}</p><button className={styles.primary} onClick={()=>open(s.id)}>Lire avant décision</button></div>):empty("Aucune œuvre en attente.")}{isPrincipal&&<AuthorReleases key={userId||"guest"} db={db} userId={userId} mode="moderator" onPublished={()=>void refresh()}/>}<ReportQueue key={userId||"guest"} {...plusProps}/></>}
    {tab==="reader"&&<><button className={styles.back} onClick={()=>go("discover")}><ArrowLeft size={16}/> Retour aux œuvres</button>{story&&story.id===selected&&(story.status==="published"||story.author_id===userId||(isModerator&&story.status==="pending"))?<><div className={styles.readerHead}><div className={styles.badge}>{statusLabel[story.status]} · {story.category}</div><h1 dir="auto">{story.title}</h1><button className={styles.authorLink} onClick={()=>void authorView(story.author_id)}>{story.author?.display_name||"Auteur"}</button><p dir="auto">{story.synopsis}</p><small>{date(story.published_at)}</small>{story.status==="published"&&<div className={styles.actions}><button className={`${styles.secondary} ${liked?styles.selected:""}`} disabled={busy} aria-pressed={liked} onClick={()=>void like()}><Heart size={18} fill={liked?"currentColor":"none"}/> {likes} appréciation(s)</button>{story.author_id!==userId&&<button className={styles.secondary} disabled={busy} onClick={()=>void follow(story.author_id)}>{followed.includes(story.author_id)?"Ne plus suivre":"Suivre l’auteur"}</button>}</div>}{story.status==="published"&&<ReportStory key={story.id+":"+userId} db={db} userId={userId} storyId={story.id} authorId={story.author_id}/>}{story.status==="published"&&<ReaderTools key={story.id+":"+userId} db={db} userId={userId} hasProfile={Boolean(profile)} storyId={story.id}/>}</div>{readingBook?<ReadingStudio key={readingBook.id} book={readingBook} publicBook={()=>fetchPublicCommunity(story.id)} onPassageChange={setChapter}/>:<div className={styles.panel}><label>Chapitre<select value={chapter} onChange={e=>setChapter(+e.target.value)}>{(story.chapters||[]).map((c,i)=><option key={i} value={i}>{i+1}. {c.title}</option>)}</select></label>{story.chapters?.[chapter]&&<article className={styles.readText} lang={story.language} dir={story.language==="ar"?"rtl":"auto"}><h2>{story.chapters[chapter].title}</h2><p>{story.chapters[chapter].text}</p></article>}<div className={styles.heading}><button className={styles.secondary} disabled={chapter===0} onClick={()=>setChapter(c=>c-1)}>Précédent</button><button className={styles.secondary} disabled={chapter>=(story.chapters?.length||1)-1} onClick={()=>setChapter(c=>c+1)}>Suivant</button></div></div>}{isPrincipal&&(["pending","published"].includes(story.status)||(story.author_id===userId&&["draft","rejected"].includes(story.status)))&&<div className={styles.panel}><h2>Décision de modération</h2><div className={styles.actions}>{story.status!=="published"&&<button disabled={busy} className={styles.primary} onClick={()=>void moderate(story.id,"published")}><Check size={17}/> Valider et publier</button>}{["pending","published"].includes(story.status)&&<button disabled={busy} className={styles.secondary} onClick={()=>void moderate(story.id,"rejected")}>Renvoyer à l’auteur</button>}</div></div>}{story.status==="published"&&story.published_at&&<ChapterDiscussion key={story.id+":"+userId+":"+story.published_at} db={db} storyId={story.id} edition={story.published_at} chapter={chapter} chapterTitle={story.chapters?.[chapter]?.title||"Chapitre"} userId={userId} hasProfile={Boolean(profile)} moderator={isModerator} suspended={Boolean(suspended)} openAuthor={authorView}/>}</>:empty(!configured?"Supabase non configuré.":error?"Œuvre indisponible.":"Chargement de l’œuvre…")}</>}
  </main>;
}
