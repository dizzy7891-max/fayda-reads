import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const corpus = JSON.parse(readFileSync(new URL("../imports/corpus-diwan.json",import.meta.url),"utf8"));
const poems = corpus.poems;
const verses = poems.flatMap(p=>p.verses);
assert.equal(poems.length,254);
assert.equal(verses.length,4116);
assert.equal(new Set(poems.map(p=>p.id)).size,poems.length);
assert.equal(new Set(verses.map(v=>v.id)).size,verses.length);
for(const p of poems) {
  assert.equal(p.verses.length,p.verse_count);
  assert.equal(p.editorial_status,"to_review");
  p.verses.forEach((v,i)=>{assert.equal(v.position,i+1);assert.ok(v.arabic);assert.equal(v.editorial_status,"to_review");});
}
const result = {poems:poems.length,verses:verses.length,missingPhonetic:verses.filter(v=>!v.transliteration).length,missingFR:verses.filter(v=>!v.translations.fr).length,missingEN:verses.filter(v=>!v.translations.en).length,nonSequentialSourceNumbers:poems.filter(p=>p.verses.some((v,i)=>v.source_number!==i+1)).map(p=>p.id)};
assert.equal(result.missingPhonetic,5);assert.equal(result.missingFR,2802);assert.equal(result.missingEN,2803);
console.log(JSON.stringify(result,null,2));
console.log("Corpus structure valid. No write to Supabase; editorial review still required.");
