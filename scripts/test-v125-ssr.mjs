// Run against a local production build started with the test fixture (see README).
import assert from "node:assert/strict";
const base=process.env.TEST_URL||"http://127.0.0.1:3316";
const id="11111111-1111-4111-8111-111111111111";
const book="22222222-2222-4222-8222-222222222222";
async function html(path){const r=await fetch(base+path,{headers:{"user-agent":"Googlebot"}});return {status:r.status,body:await r.text(),headers:r.headers};}
const catalogue=await html("/catalogue");
assert.match(catalogue.body,/Poème SSR témoin/);
assert.match(catalogue.body,new RegExp("/texte/"+id));
const title=await html("/texte/"+id);
assert.match(title.body,/مِثَالٌ لِلاخْتِبَارِ/);
assert.match(title.body,/<link rel="canonical" href="https:\/\/[^"]+\/texte\/11111111-1111-4111-8111-111111111111"/);
assert.match(title.body,/og:title/);
const old=await html("/patrimoine?oeuvre="+id);
assert.match(old.body,/مِثَالٌ لِلاخْتِبَارِ/);
const index=await html("/ouvrage/"+book);
assert.match(index.body,/Ouvrage SSR témoin/);
const sitemap=await html("/sitemap.xml");
assert.match(sitemap.body,new RegExp("/texte/"+id));
assert.match(sitemap.body,new RegExp("/ouvrage/"+book));
assert.doesNotMatch(sitemap.body,/\/admin|\/publish|\/relecture/);
const missing=await html("/texte/33333333-3333-4333-8333-333333333333");
assert.match(missing.body,/noindex/);
assert.doesNotMatch(missing.body,/مِثَالٌ لِلاخْتِبَارِ/);
console.log("SSR catalogue/texte/ancien lien/ouvrage, canonical, OG, sitemap et contenu absent : OK.");
const heritage=await html("/bibliotheque-patrimoine");
assert.match(heritage.body,/Ouvrage SSR témoin/);
assert.match(heritage.body,new RegExp("/ouvrage/"+book));
console.log("V13 : bibliothèque patrimoniale rendue côté serveur : OK.");
