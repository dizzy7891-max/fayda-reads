import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const files=["lib/catalogue.ts","lib/public-reading.ts","components/Challenges.tsx","components/CommunityHub.tsx"];
for(const file of files){
 const source=readFileSync(new URL("../"+file,import.meta.url),"utf8");
 assert.match(source,/author:fayda_profiles!fayda_stories_author_id_fkey\(/,file);
 assert.doesNotMatch(source,/author:fayda_profiles\(/,file);
}
const migration=readFileSync(new URL("../database/install-community-v2.1.sql",import.meta.url),"utf8");
assert.match(migration,/create table public\.fayda_stories\s*\([\s\S]*?author_id uuid not null references public\.fayda_profiles\(id\)/);
console.log("OK : 4 requêtes d’auteur explicites et référence de la clé étrangère confirmée.");
