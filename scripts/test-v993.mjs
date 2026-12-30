import assert from "node:assert/strict";
import {editorialTitle,editorialDisplay} from "../lib/editorial-display.ts";
for(const range of ["(1–10)","(1-10)","(1—10)","(١–١٠)","(۱−۱۰)","\u200f(1–10)\u200f"]){
 const original="روح الأدب "+range;
 assert.equal(editorialTitle(original),"روح الأدب");
 assert.deepEqual(editorialDisplay(original).excerpt,{start:1,end:10});
 assert.equal(original,"روح الأدب "+range);
}
for(const title of ["Traité (2024)","Traité (édition critique)","Traité (10–1)","Traité (0–10)","(1–10)","روح الأدب"])assert.equal(editorialTitle(title),title);
assert.equal(editorialTitle("Traité (édition critique) (1–10)"),"Traité (édition critique)");
console.log("V9.9.3 : titres éditoriaux propres, chiffres arabes, métadonnées et parenthèses utiles préservés.");
