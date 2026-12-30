import type {MetadataRoute} from "next";
import {siteUrl} from "../lib/site-url";
export default function sitemap():MetadataRoute.Sitemap{
 // Public landing pages only: no private routes, no unverified individual titles.
 return ["/","/bibliotheque-patrimoine","/catalogue","/patrimoine","/recherche","/explorer","/audio","/communaute","/apprendre","/intelligence","/aide"].map(path=>({url:siteUrl()+path}));
}
