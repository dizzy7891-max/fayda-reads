import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {shareUrl,whatsAppShare,defaultDataSaver} from "../lib/mobile.ts";
let checks=0;function eq(a,b){assert.equal(a,b);checks++;}
eq(defaultDataSaver("on",false),true);eq(defaultDataSaver("off",true),false);eq(defaultDataSaver(null,true),true);eq(defaultDataSaver(null,false),false);
const origin="https://example.invalid";
eq(shareUrl("editorial:abc","v1",origin),origin+"/patrimoine?oeuvre=abc&passage=v1");
eq(shareUrl("community:abc","0",origin),origin+"/communaute?oeuvre=abc&passage=0");
eq(shareUrl("heritage:mon-titre",undefined,origin),origin+"/read/mon-titre");
eq(shareUrl("private:abc","v1",origin),null);eq(shareUrl("community:","v1",origin),null);
const link=new URL(whatsAppShare("Titre arabe ف",origin+"/patrimoine?oeuvre=abc&passage=v1"));eq(link.hostname,"wa.me");eq(link.searchParams.get("text"),"Titre arabe ف — FayḍaReads\n"+origin+"/patrimoine?oeuvre=abc&passage=v1");
const handlers={};let networkFails=false;
const context={URL,Response,Request,Promise,fetch:async()=>{if(networkFails)throw Error("Offline");return "network";},caches:{open:async()=>({match:async()=> "static"}),match:async()=> "offline shell"},self:{location:{origin},addEventListener:(k,h)=>handlers[k]=h}};
vm.runInNewContext(await readFile(new URL("../public/sw.js",import.meta.url),"utf8"),context);
function intercept(path,mode="navigate",method="GET"){let p;handlers.fetch({request:{url:new URL(path,origin).href,mode,method},respondWith:x=>p=x});return p;}
eq(intercept("/api/verify-admin"),undefined);eq(intercept("/_next/data/page"),undefined);eq(intercept("https://another.invalid/rest/v1/fayda_stories"),undefined);eq(intercept("/admin","navigate","POST"),undefined);eq(intercept("/admin","cors"),undefined);eq(await intercept("/admin"),"network");
networkFails=true;eq(await intercept("/admin"),"offline shell");eq(await intercept("/hors-connexion/reader.js","no-cors"),"static");eq(intercept("/hors-connexion/reader.js?private=1","no-cors"),undefined);
console.log("OK : "+checks+" vérifications de partage, préférences et politique de cache PWA.");
