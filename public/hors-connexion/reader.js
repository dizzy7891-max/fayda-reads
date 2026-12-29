"use strict";
const $=id=>document.getElementById(id),PREFS="fayda_v23_prefs",PROGRESS="fayda_v23_progress",OLD_POSITIONS="fayda_v28_offline_positions";
let db,books=[],book,index=0,shelfRender=0;
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)||"null")??fallback;}catch{return fallback;}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
function openDb(){return new Promise((resolve,reject)=>{const r=indexedDB.open("fayda-offline-v28",1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains("books"))r.result.createObjectStore("books",{keyPath:"id"});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("Stockage bloqué"));});}
function all(){return new Promise((resolve,reject)=>{const r=db.transaction("books").objectStore("books").getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function node(tag,text,cls){const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;}
function status(s){$("status").textContent=s;}
const normalize=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").replace(/ـ/g,"").toLowerCase();
const formatBytes=n=>n>=1024*1024?(n/1024/1024).toFixed(1).replace(".",",")+" Mo":Math.max(1,Math.round(n/1024))+" Ko";
function position(b){const current=read(PROGRESS,{})[b.id];const previous=read(OLD_POSITIONS,{})[b.id];const i=b.passages.findIndex(p=>p.id===current?.passageId);if(i>=0)return i;const j=b.passages.findIndex(p=>p.id===previous);return j>=0?j:0;}
function renderShelf(){
 $("shelf").replaceChildren();
 const q=normalize($("search").value);
 const visible=books.filter(b=>normalize(b.title+" "+b.author).includes(q)).sort((a,b)=>$("sort").value==="title"?a.title.localeCompare(b.title,"fr"):b.savedAt-a.savedAt);
 const total=books.reduce((n,b)=>n+(Number(b.bytes)||new Blob([JSON.stringify(b)]).size),0);
 $("summary").textContent=books.length+" texte(s) · environ "+formatBytes(total)+" · "+visible.length+" résultat(s)";
 if(!visible.length){$("shelf").append(node("p",books.length?"Aucun titre ou auteur correspondant.":"Aucun texte enregistré. Depuis le site en ligne, ouvre un texte et choisis Enregistrer sur cet appareil."));return;}
 for(const b of visible){
  const row=node("div","","row"),info=node("div",""),actions=node("div","","rowActions"),at=position(b);
  info.append(node("strong",b.title),node("p",b.author,"muted"),node("small",b.passages.length+" passage(s) · "+formatBytes(Number(b.bytes)||new Blob([JSON.stringify(b)]).size)+" · "+new Date(b.savedAt).toLocaleDateString("fr-FR")));
  if(at>0){const progress=node("progress","");progress.max=b.passages.length;progress.value=at+1;progress.setAttribute("aria-label","Position de lecture");info.append(progress,node("small","Passage "+(at+1)+" / "+b.passages.length));}
  const readButton=node("button",at>0?"Reprendre":"Lire"),remove=node("button","Supprimer");
  readButton.onclick=()=>open(b);
  remove.onclick=async()=>{if(!confirm("Supprimer cette copie locale ?"))return;try{await new Promise((resolve,reject)=>{const tx=db.transaction("books","readwrite");tx.objectStore("books").delete(b.id);tx.oncomplete=resolve;tx.onerror=reject;tx.onabort=reject;});await showShelf();status("Copie supprimée.");}catch{status("Suppression impossible.");}};
  actions.append(readButton,remove);row.append(info,actions);$("shelf").append(row);
 }
}
async function showShelf(){book=null;$("read").hidden=true;$("library").hidden=false;const render=++shelfRender;try{const values=await all();if(render!==shelfRender)return;books=values.map(b=>({...b,bytes:Number(b.bytes)||new Blob([JSON.stringify(b)]).size}));renderShelf();}catch{status("Impossible de lire la bibliothèque locale.");}}
function loadPrefs(){const p=read(PREFS,{});$("ar").checked=p.arabic!==false;$("phon").checked=p.phonetic!==false;$("lang").value=["fr","en","none"].includes(p.translation)?p.translation:"fr";$("theme").value=["paper","sepia","night"].includes(p.theme)?p.theme:"sepia";$("size").value=Number.isInteger(p.size)&&p.size>=0&&p.size<=4?String(p.size):"2";applyPrefs();}
function applyPrefs(){document.body.dataset.theme=$("theme").value;document.body.dataset.size=$("size").value;}
function savePrefs(){applyPrefs();const old=read(PREFS,{});write(PREFS,{...old,arabic:$("ar").checked,phonetic:$("phon").checked,translation:$("lang").value,theme:$("theme").value,size:Number($("size").value)});render();}
function open(b){book=b;index=position(b);$("library").hidden=true;$("read").hidden=false;$("title").textContent=b.title;$("author").textContent=b.author;$("passage").replaceChildren(...b.passages.map((p,i)=>{const o=node("option",(i+1)+". "+p.label);o.value=String(i);return o;}));render();window.scrollTo(0,0);}
function render(){
 if(!book||!book.passages[index])return;
 const p=book.passages[index];$("passage").value=String(index);$("position").textContent=(index+1)+" / "+book.passages.length;$("previous").disabled=index===0;$("next").disabled=index===book.passages.length-1;
 const a=$("content");a.replaceChildren(node("h3",p.label));
 function line(value,lang){if(value){const el=node("p",value);el.lang=lang;el.dir=lang==="ar"?"rtl":"auto";a.append(el);}}
 if($("ar").checked)line(p.arabic,"ar");if($("phon").checked)line(p.phonetic,"fr");if($("lang").value!=="none")line(p[$("lang").value],$("lang").value);line(p.text,["ar","fr","en","wo"].includes(p.language)?p.language:"fr");
 if(p.verified===false)a.append(node("small","Texte ou traduction à relire."));
 const positions=read(PROGRESS,{});positions[book.id]={passageId:p.id,updated:Date.now(),title:book.title,index,total:book.passages.length};write(PROGRESS,positions);
 const old=read(OLD_POSITIONS,{});old[book.id]=p.id;write(OLD_POSITIONS,old);
}
$("back").onclick=()=>void showShelf();$("previous").onclick=()=>{if(index>0){index--;render();}};$("next").onclick=()=>{if(book&&index<book.passages.length-1){index++;render();}};$("passage").onchange=()=>{index=Number($("passage").value);render();};for(const id of ["ar","phon","lang","theme","size"])$(id).onchange=savePrefs;
$("search").oninput=renderShelf;$("sort").onchange=renderShelf;
(async()=>{loadPrefs();try{db=await openDb();await showShelf();if("serviceWorker" in navigator&&navigator.onLine)void navigator.serviceWorker.register("/hors-connexion/sw.js",{scope:"/hors-connexion/"}).catch(()=>{});}catch{status("Stockage local indisponible. Utilise le fichier HTML téléchargé.");}})();
