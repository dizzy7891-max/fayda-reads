import type {MetadataRoute} from "next";
import {siteUrl} from "../lib/site-url";
export default function robots():MetadataRoute.Robots{
 return {sitemap:siteUrl()+"/sitemap.xml",rules:[{userAgent:"*",allow:"/",disallow:["/admin","/auth","/api","/publish","/relecture","/securite","/espace","/synchronisation","/revisions-sync","/signalements","/beta","/hors-connexion/"]}]};
}
