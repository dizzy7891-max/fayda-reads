import FaydaHome from "@/components/FaydaHome";
import {Suspense} from "react";
import {publicCatalogueSeed,publicMetadata} from "@/lib/public-server";
export const metadata=publicMetadata("Lire, écrire et transmettre","Le patrimoine de Cheikh Ibrahima Niass et les écrits de ses condisciples.","/");
async function Home(){return <FaydaHome seed={await publicCatalogueSeed(18)}/>;}
export default function Page(){return <Suspense fallback={<main aria-busy="true"><h1>FaydaReads</h1><p>Lire, écrire et transmettre.</p></main>}><Home/></Suspense>;}
