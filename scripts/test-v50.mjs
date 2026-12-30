import assert from "node:assert/strict";
import {cleanLanguage,copy,languages,languageKey} from "../lib/interface-language.ts";
import {brandCover} from "../lib/brand.ts";
assert.deepEqual(languages.map(([id])=>id),["fr","en","ar"]);
assert.equal(cleanLanguage("wo"),"fr");
assert.equal(languageKey,"fayda-interface-v47");
for(const [id] of languages){assert.equal(cleanLanguage(id),id);assert.deepEqual(Object.keys(copy[id]),Object.keys(copy.fr));}
assert.equal(new Set(Array.from({length:128},(_,i)=>brandCover("legacy","sand","archive-"+i))).size,8);
assert.equal(brandCover("community","sand","archive-0"),1);
console.log("OK V5 : langues, migration des préférences, diversité des archives.");
