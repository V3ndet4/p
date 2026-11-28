import {guides} from "./guides.js?v=4";

const object=v=>v!==null && typeof v==="object" && !Array.isArray(v);
const text=v=>typeof v==="string";
const id=v=>text(v) && /^[a-zA-Z0-9_-]+$/.test(v);
const optional=(v,test)=>v==null || test(v);
const photo=v=>v==="" || (text(v) && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v));
const health=v=>object(v) && Number.isInteger(v.total) && Number.isInteger(v.healthy) && optional(v.at,Number.isFinite);
const strings=(v,keys)=>keys.every(k=>optional(v[k],text));
function validPlant(p){
  return object(p) && id(p.id) && text(p.name) && Number.isFinite(p.created) &&
    text(p.species) && Object.hasOwn(guides,p.species) && optional(p.ended,Number.isFinite) && optional(p.deferUntil,Number.isFinite) && optional(p.deferredAt,Number.isFinite) &&
    strings(p,["location","spaceName","exposure"]) && (!p.spaceId || id(p.spaceId)) &&
    optional(p.photo,photo) && optional(p.health,health) && Array.isArray(p.events) &&
    p.events.every(e=>object(e) && id(e.id) && ["water","damp","ready"].includes(e.type) &&
      Number.isFinite(e.at) && optional(e.ml,Number.isFinite) && optional(e.batch,id)) &&
    optional(p.members,ms=>Array.isArray(ms) && ms.every(m=>object(m) && text(m.name) &&
      text(m.scientific) && strings(m,["key","source","taxonId","rank"]))) &&
    optional(p.milestones,ms=>Array.isArray(ms) && ms.every(m=>object(m) && m.type===undefined && text(m.title) &&
      optional(m.at,Number.isFinite) && optional(m.followAt,Number.isFinite) && optional(m.followId,id) && optional(m.reviewed,x=>typeof x==="boolean") && optional(m.note,text) && optional(m.photo,photo) && optional(m.health,health)));
}
function validSpace(s){
  return object(s) && id(s.id) && text(s.name) && text(s.location) && text(s.exposure);
}
function uniqueRecords(rows,test){
  return Array.isArray(rows) && rows.every(test) && new Set(rows.map(row=>row.id)).size===rows.length;
}
export function readBackup(source){
  const data=JSON.parse(source);
  if(!object(data) || data.format!=="petal-journal" || data.version!==1 ||
     !uniqueRecords(data.plants,validPlant) || !uniqueRecords(data.spaces,validSpace)){
    throw new Error("Invalid garden backup");
  }
  return data;
}
