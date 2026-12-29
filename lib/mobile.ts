export const dataSaverKey="fayda_v31_data_saver";
export function defaultDataSaver(stored:string|null,connectionSaveData:boolean){return stored==="on"||(stored!=="off"&&connectionSaveData);}
export function shareUrl(bookId:string,passageId:string|undefined,origin:string){
 const sep=bookId.indexOf(":");if(sep<1)return null;const type=bookId.slice(0,sep),id=bookId.slice(sep+1);if(!id)return null;
 const root=new URL(origin);if(!["https:","http:"].includes(root.protocol))return null;
 let url:URL;
 if(type==="heritage")url=new URL("/read/"+encodeURIComponent(id),root.origin);
 else if(type==="editorial"||type==="community"){url=new URL(type==="editorial"?"/patrimoine":"/communaute",root.origin);url.searchParams.set("oeuvre",id);}
 else return null;
 if(passageId)url.searchParams.set("passage",passageId);
 return url.toString();
}
export const whatsAppShare=(title:string,url:string)=>"https://wa.me/?text="+encodeURIComponent(title+" — FayḍaReads\n"+url);
