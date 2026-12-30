import assert from "node:assert/strict";
import {brandCover,palette} from "../lib/brand.ts";
assert.equal(brandCover("editorial",null,"Recueil"),0);
assert.equal(brandCover("legacy",null,"Recueil"),1);
assert.ok([2,3].includes(brandCover("community","auto","Récit")));
assert.equal(brandCover("community","auto","Récit"),brandCover("community",null,"Re\u0301cit"));
for (const [i,style] of ["forest","sand","ink","olive"].entries())assert.equal(brandCover("community",style,"Récit"),i);
function lum(hex){const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]}
function contrast(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
for(const [a,b] of [[palette.gold,palette.deep],[palette.ink,palette.ivory],["#FFFFFF",palette.forest],[palette.deep,palette.gold]])assert.ok(contrast(a,b)>=4.5);
console.log("OK : correspondance des couvertures et contrastes de base.");
