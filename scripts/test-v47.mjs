import assert from "node:assert/strict";
import {cleanAudioIds,audioKey} from "../lib/audio-sync.ts";
import {cleanLanguage,copy,languages} from "../lib/interface-language.ts";
const id="00000000-0000-4000-8000-000000000001";
assert.deepEqual(cleanAudioIds([id,id,null,"invalid"]),[id]);
assert.notEqual(audioKey("list",id),audioKey("list",null));
assert.equal(cleanLanguage("ar"),"ar");assert.equal(cleanLanguage("invalid"),"fr");
for(const [lang] of languages)assert.deepEqual(Object.keys(copy[lang]),Object.keys(copy.fr));
console.log("OK : isolation des listes par compte, normalisation et cohérence des libellés de navigation.");
