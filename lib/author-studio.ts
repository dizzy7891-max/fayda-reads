export const coverOptions=[["auto","Automatique"],["forest","Vert forêt"],["sand","Terre et or"],["ink","Bleu nuit"],["olive","Olivier"]] as const;
export type CoverStyle=typeof coverOptions[number][0];
export function coverIndex(value:unknown,fallback=0){const i=coverOptions.findIndex(([key])=>key===value);return i>0?i-1:Math.abs(fallback)%4;}
export function wordCount(value:string){return value.trim().split(/\s+/u).filter(Boolean).length;}
export const draftKey=(id:string)=>"fayda_v30_author_draft:"+id;
export function readDraft<T>(id:string):{edit:T;savedAt:number}|null{try{const r=JSON.parse(localStorage.getItem(draftKey(id))||"null");if(!r||typeof r.savedAt!=="number"||!r.edit||typeof r.edit.title!=="string"||!Array.isArray(r.edit.chapters)||r.edit.chapters.length<1||r.edit.chapters.length>30||r.edit.chapters.some((c:unknown)=>!c||typeof c!=="object"||!("title" in c)||!("text" in c)||typeof c.title!=="string"||typeof c.text!=="string"))return null;return r;}catch{return null;}}
export function saveDraft<T>(id:string,edit:T){try{localStorage.setItem(draftKey(id),JSON.stringify({edit,savedAt:Date.now()}));return true;}catch{return false;}}
export function clearDraft(id:string){try{localStorage.removeItem(draftKey(id));return true;}catch{return false;}}
export function dakarDate(value:string|null){return value?new Intl.DateTimeFormat("fr-SN",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Dakar"}).format(new Date(value)):"Dès validation et publication manuelle";}
export function dateToInput(value:string|null){return value?new Date(value).toISOString().slice(0,16):"";}
export function dakarInputToIso(value:string){if(!value)return null;if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw Error("Date invalide");return new Date(value+":00Z").toISOString();}
