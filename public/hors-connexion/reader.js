"use strict";
const $=id=>document.getElementById(id),PREFS="fayda_v23_prefs",PROGRESS="fayda_v23_progress",OLD_POSITIONS="fayda_v28_offline_positions",COMPLETED="fayda_v35_completed",FAVS="fayda_v35_passage_favorites",NOTES="fayda_v23_notes",DAILY="fayda_v23_daily";
let db,books=[],book,index=0,shelfRender=0,searchTimer;
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)||"null")??fallback;}catch{return fallback;}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
function openDb(){return new Promise((resolve,reject)=>{const r=indexedDB.open("fayda-offline-v28",1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains("books"))r.result.createObjectStore("books",{keyPath:"id"});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("Stockage bloqué"));});}
function all(){return new Promise((resolve,reject)=>{const r=db.transaction("books").objectStore("books").getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function node(tag,text,cls){const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;}
function status(s){$("status").textContent=s;}
const normalize=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").replace(/ـ/g,"").replace(/ى/g,"ي").toLowerCase().trim();
const formatBytes=n=>n>=1024*1024?(n/1024/1024).toFixed(1).replace(".",",")+" Mo":Math.max(1,Math.round(n/1024))+" Ko";
function position(b){const current=read(PROGRESS,{})[b.id];const previous=read(OLD_POSITIONS,{})[b.id];const i=b.passages.findIndex(p=>p.id===current?.passageId);if(i>=0)return i;const j=b.passages.findIndex(p=>p.id===previous);return j>=0?j:0;}
function renderShelf(){
 $("shelf").replaceChildren();
 const q=normalize($("search").value);
 const scope=$("scope").value;const matches=new Map();
 const visible=books.filter(b=>{if(!q)return true;if(["all","title"].includes(scope)&&normalize(b.title+" "+b.author).includes(q))return true;if(scope==="title")return false;const at=b.passages.findIndex(p=>(scope==="all"?[p.arabic,p.phonetic,p.fr,p.en,p.text]:[p[scope==="ar"?"arabic":scope]]).some(v=>v&&normalize(v).includes(q)));if(at>=0)matches.set(b.id,at);return at>=0;}).sort((a,b)=>$("sort").value==="title"?a.title.localeCompare(b.title,"fr"):b.savedAt-a.savedAt);
 const total=books.reduce((n,b)=>n+(Number(b.bytes)||new Blob([JSON.stringify(b)]).size),0);
 $("summary").textContent=books.length+" texte(s) · environ "+formatBytes(total)+" · "+visible.length+" résultat(s)";
 if(!visible.length){$("shelf").append(node("p",books.length?"Aucun résultat dans les copies téléchargées.":"Aucun texte enregistré. Depuis le site en ligne, ouvre un texte et choisis Enregistrer sur cet appareil."));return;}
 for(const b of visible){
  const row=node("div","","row"),info=node("div",""),actions=node("div","","rowActions"),at=position(b);
  info.append(node("strong",b.title),node("p",b.author,"muted"),node("small",b.passages.length+" passage(s) · "+formatBytes(Number(b.bytes)||new Blob([JSON.stringify(b)]).size)+" · "+new Date(b.savedAt).toLocaleDateString("fr-FR")));
  if(at>0){const progress=node("progress","");progress.max=b.passages.length;progress.value=at+1;progress.setAttribute("aria-label","Position de lecture");info.append(progress,node("small","Passage "+(at+1)+" / "+b.passages.length));}
  const match=matches.get(b.id);if(match!==undefined)info.append(node("small","Correspondance au passage "+(match+1)));
  const readButton=node("button",match!==undefined?"Lire le passage":at>0?"Reprendre":"Lire"),remove=node("button","Supprimer");
  readButton.onclick=()=>open(b,match);
  remove.onclick=async()=>{if(!confirm("Supprimer cette copie locale ?"))return;try{await new Promise((resolve,reject)=>{const tx=db.transaction("books","readwrite");tx.objectStore("books").delete(b.id);tx.oncomplete=resolve;tx.onerror=reject;tx.onabort=reject;});await showShelf();status("Copie supprimée.");}catch{status("Suppression impossible.");}};
  actions.append(readButton,remove);row.append(info,actions);$("shelf").append(row);
 }
}
async function showShelf(){book=null;$("read").hidden=true;$("library").hidden=false;const render=++shelfRender;try{const values=await all();if(render!==shelfRender)return;books=values.map(b=>({...b,bytes:Number(b.bytes)||new Blob([JSON.stringify(b)]).size}));renderShelf();}catch{status("Impossible de lire la bibliothèque locale.");}}
function loadPrefs(){const p=read(PREFS,{});$("ar").checked=p.arabic!==false;$("phon").checked=p.phonetic!==false;$("lang").value=["fr","en","both","none"].includes(p.translation)?p.translation:"fr";$("theme").value=["paper","sepia","night"].includes(p.theme)?p.theme:"sepia";$("size").value=Number.isInteger(p.size)&&p.size>=0&&p.size<=4?String(p.size):"2";$("arabic-size").value=Number.isInteger(p.arabicSize)&&p.arabicSize>=0&&p.arabicSize<=4?String(p.arabicSize):$("size").value;$("spacing").value=["compact","normal","relaxed"].includes(p.spacing)?p.spacing:"normal";$("typeface").value=p.typeface==="serif"?"serif":"sans";applyPrefs();}
function applyPrefs(){document.body.dataset.theme=$("theme").value;document.body.dataset.size=$("size").value;document.body.dataset.arabicSize=$("arabic-size").value;document.body.dataset.spacing=$("spacing").value;document.body.dataset.typeface=$("typeface").value;}
function savePrefs(){applyPrefs();const old=read(PREFS,{});write(PREFS,{...old,arabic:$("ar").checked,phonetic:$("phon").checked,translation:$("lang").value,theme:$("theme").value,size:Number($("size").value),arabicSize:Number($("arabic-size").value),spacing:$("spacing").value,typeface:$("typeface").value});render();}
function open(b,match){book=b;index=match??position(b);$("library").hidden=true;$("read").hidden=false;$("title").textContent=b.title;$("author").textContent=b.author;$("passage").replaceChildren(...b.passages.map((p,i)=>{const o=node("option",(i+1)+". "+p.label);o.value=String(i);return o;}));render();window.scrollTo(0,0);}
function render(){
 if(!book||!book.passages[index])return;
 const p=book.passages[index];const ids=completedIds();$("completed").textContent=ids.length+" / "+book.passages.length+" passages marqués lus";const fav=Boolean(read(FAVS,{})[book.id]?.[p.id]);$("favorite").setAttribute("aria-pressed",String(fav));$("favorite").textContent=fav?"Retirer des favoris":"Ajouter aux favoris";const n=read(NOTES,{})[book.id]?.[p.id];$("note").value=n?.note||"";$("note-panel").hidden=true;$("toggle-note").setAttribute("aria-expanded","false");$("passage").value=String(index);$("position").textContent=(index+1)+" / "+book.passages.length;$("previous").disabled=index===0;$("next").disabled=index===book.passages.length-1;
 const a=$("content");a.replaceChildren(node("h3",p.label));
 function line(value,lang){if(value){const el=node("p",value);el.lang=lang;el.dir=lang==="ar"?"rtl":"auto";a.append(el);}}
 if($("ar").checked)line(p.arabic,"ar");if($("phon").checked)line(p.phonetic,"fr");if(book.passages.some(v=>v.arabic||v.fr||v.en)){for(const lang of ($("lang").value==="both"?["fr","en"]:$("lang").value==="none"?[]:[$("lang").value])){a.append(node("small",lang==="fr"?"Traduction française":"Traduction anglaise"));line(p[lang]||"Traduction non disponible.",p[lang]?lang:"fr");}}line(p.text,["ar","fr","en","wo"].includes(p.language)?p.language:"fr");
 if(n?.note){a.append(node("small","Note personnelle"),node("p",n.note));}if(p.verified===false)a.append(node("small","Texte ou traduction à relire."));
 const positions=read(PROGRESS,{});positions[book.id]={passageId:p.id,updated:Date.now(),title:book.title,index,total:book.passages.length};write(PROGRESS,positions);
 const old=read(OLD_POSITIONS,{});old[book.id]=p.id;write(OLD_POSITIONS,old);
}
$("back").onclick=()=>void showShelf();$("previous").onclick=()=>{if(index>0){index--;render();}};$("next").onclick=()=>{if(book&&index<book.passages.length-1){index++;render();}};$("passage").onchange=()=>{index=Number($("passage").value);render();};for(const id of ["ar","phon","lang","theme","size","arabic-size","spacing","typeface"])$(id).onchange=savePrefs;

function completedIds(){if(!book)return [];const old=new Set(read(COMPLETED,{})[book.id]||[]);const marks=new Set(Object.values(read(DAILY,{})).filter(Array.isArray).flat());return book.passages.filter(p=>old.has(p.id)||marks.has(book.id+":"+p.id)).map(p=>p.id);}
$("mark").onclick=()=>{if(!book)return;const p=book.passages[index],all=read(COMPLETED,{});all[book.id]=[...new Set([...(all[book.id]||[]),...completedIds(),p.id])];if(!write(COMPLETED,all)){status("Progression non enregistrée.");return;}const d=new Date(),day=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"),daily=read(DAILY,{});daily[day]=[...new Set([...(daily[day]||[]),book.id+":"+p.id])];for(const k of Object.keys(daily).sort().slice(0,-90))delete daily[k];if(!write(DAILY,daily))status("Progression enregistrée ; objectif du jour indisponible.");else status("Passage marqué lu.");if(index<book.passages.length-1)index++;render();};
$("favorite").onclick=()=>{if(!book)return;const p=book.passages[index],all=read(FAVS,{}),items=all[book.id]||{};if(items[p.id])delete items[p.id];else items[p.id]={label:p.label,title:book.title,added:Date.now()};all[book.id]=items;if(write(FAVS,all)){render();status("Favoris mis à jour.");}else status("Favori non enregistré.");};
$("toggle-note").onclick=()=>{const hidden=$("note-panel").hidden;$("note-panel").hidden=!hidden;$("toggle-note").setAttribute("aria-expanded",String(hidden));};
$("save-note").onclick=()=>{if(!book)return;const p=book.passages[index],all=read(NOTES,{}),items=all[book.id]||{},note=$("note").value.trim(),highlight=Boolean(items[p.id]?.highlight);if(note||highlight)items[p.id]={note,highlight,label:p.label};else delete items[p.id];all[book.id]=items;if(write(NOTES,all)){render();status("Note enregistrée sur cet appareil.");}else status("Note non enregistrée.");};
$("cancel-note").onclick=()=>render();
$("search").oninput=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(renderShelf,180);};$("scope").onchange=renderShelf;$("sort").onchange=renderShelf;
(async()=>{loadPrefs();try{db=await openDb();await showShelf();if("serviceWorker" in navigator&&navigator.onLine)void navigator.serviceWorker.register("/hors-connexion/sw.js",{scope:"/hors-connexion/"}).catch(()=>{});}catch{status("Stockage local indisponible. Utilise le fichier HTML téléchargé.");}})();
