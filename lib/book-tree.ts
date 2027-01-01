import type {PublicBookRow} from "./public-reading";
import {orderedSections,type LibrarySection} from "./library-structure";

export type ContentsGroup={key:string;label:string;rows:PublicBookRow[]};
export type ContentsNode={key:string;title:string;arabic?:string;position?:number;kind?:LibrarySection["kind"];count:number;rows:PublicBookRow[];children:ContentsNode[]};

// Use the existing public index and counts. Keep every legacy/unclassified text reachable.
export function contentsTree(sections:LibrarySection[],groups:ContentsGroup[],counts:Map<string,number>):ContentsNode[]{
 const roots:ContentsNode[]=[],nodes=new Map<string,ContentsNode>();
 const byGroup=new Map(groups.map(g=>[g.key,g]));
 for(const {section:s} of orderedSections(sections.filter(s=>s.status==="published"))){
  const count=counts.get(s.id)||0;
  if(!count)continue;
  const key="section:"+s.id;
  const node:ContentsNode={key,title:s.title,arabic:s.title_ar||undefined,position:s.position,kind:s.kind,count,rows:byGroup.get(key)?.rows||[],children:[]};
  nodes.set(key,node);
  const parent=s.parent_id?nodes.get("section:"+s.parent_id):undefined;
  if(parent)parent.children.push(node);else roots.push(node);
 }
 for(const g of groups)if(!nodes.has(g.key))roots.push({key:g.key,title:g.label,count:g.rows.length,rows:g.rows,children:[]});
 return roots;
}
export function branchPath(nodes:ContentsNode[],match:(n:ContentsNode)=>boolean):string[]{
 for(const n of nodes){
  if(match(n))return [n.key];
  const nested=branchPath(n.children,match);
  if(nested.length)return [n.key,...nested];
 }
 return [];
}
export function toggleBranch(current:string[],path:string[]):string[]{
 if(!path.length)return current;
 const open=path.every((key,i)=>current[i]===key);
 return open?path.slice(0,-1):path;
}
export const contentsPageSize=12;
export function contentsPage(rows:PublicBookRow[],page:number,all:boolean){
 const pages=Math.max(1,Math.ceil(rows.length/contentsPageSize));
 const current=Math.max(0,Math.min(pages-1,page));
 return {pages,current,items:all?rows:rows.slice(current*contentsPageSize,(current+1)*contentsPageSize)};
}
