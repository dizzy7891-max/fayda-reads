import type {MetadataRoute} from "next";
import {siteUrl} from "../lib/site-url";
import {publicIndexPaths} from "../lib/public-server";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 return [...new Set(["/","/bibliotheque-patrimoine","/catalogue","/recherche","/explorer","/audio","/communaute","/apprendre","/aide",...await publicIndexPaths()])].map(path=>({url:siteUrl()+path}));
}
