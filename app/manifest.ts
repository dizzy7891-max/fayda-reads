import type {MetadataRoute} from "next";
export default function manifest():MetadataRoute.Manifest{
 return {id:"/",name:"FayḍaReads — Lire, écrire et transmettre",short_name:"FayḍaReads",description:"Bibliothèque spirituelle et littéraire des condisciples de la Fayḍa.",lang:"fr",start_url:"/",scope:"/",display:"standalone",background_color:"#f8f6ef",theme_color:"#23563f",icons:[
 {src:"/icons/icon-192.png",sizes:"192x192",type:"image/png",purpose:"any"},
 {src:"/icons/icon-512.png",sizes:"512x512",type:"image/png",purpose:"any"},
 {src:"/icons/icon-maskable-512.png",sizes:"512x512",type:"image/png",purpose:"maskable"}],
 shortcuts:[{name:"Bibliothèque hors connexion",short_name:"Hors connexion",url:"/hors-connexion/index.html",icons:[{src:"/icons/icon-192.png",sizes:"192x192"}]},{name:"Découvrir",url:"/catalogue"}]};
}
