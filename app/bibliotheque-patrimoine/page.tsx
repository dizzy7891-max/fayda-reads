import {Suspense} from "react";
import HeritageLibrary from "../../components/HeritageLibrary";
import {publicHeritageSeed,publicMetadata} from "../../lib/public-server";
export const metadata=publicMetadata("Bibliothèque du patrimoine","Recueils et ouvrages publiés du patrimoine de la Fayḍa.","/bibliotheque-patrimoine");
async function Content(){return <HeritageLibrary seed={await publicHeritageSeed()}/>;}
export default function Page(){return <Suspense fallback={<main aria-busy="true"><h1>Bibliothèque du patrimoine</h1></main>}><Content/></Suspense>;}
