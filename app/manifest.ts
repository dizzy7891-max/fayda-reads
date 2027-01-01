import type {MetadataRoute} from "next";
export default function manifest():MetadataRoute.Manifest{
 return {id:"/",name:"FaydaReads — Lire, écrire et transmettre",short_name:"FaydaReads",description:"Bibliothèque spirituelle et littéraire des condisciples de la Fayḍa.",lang:"fr",start_url:"/",scope:"/",display:"standalone",background_color:"#F1ECE4",theme_color:"#272D50",icons:[
 {src:"/icons/icon-192.png",sizes:"192x192",type:"image/png",purpose:"any"},
 {src:"/icons/icon-512.png",sizes:"512x512",type:"image/png",purpose:"any"},
 {src:"/icons/icon-maskable-512.png",sizes:"512x512",type:"image/png",purpose:"maskable"}],
 shortcuts:[{name:"Bibliothèque hors connexion",short_name:"Hors connexion",url:"/hors-connexion/index.html",icons:[{src:"/icons/icon-192.png",sizes:"192x192"}]},{name:"Découvrir",url:"/catalogue"}]};
}
