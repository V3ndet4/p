import {indoorGuides} from "./indoor-guides.js";
import {patioGuides} from "./patio-guides.js";

export const guides = {
  peace: {name:"Peace lily", scientific:"Spathiphyllum", color:"#aabd96", days:3,
    about:"Look for glossy leaves and a white, sail-shaped spathe around a central spike of tiny flowers. An older spathe can naturally turn green.",
    test:"Feel the top layer of potting mix. Is it starting to dry while the mix beneath still feels lightly moist?",
    water:"Moisten the potting mix evenly and let excess water drain. Empty the saucer.",
    light:"Keep in indirect light, away from direct sun.", source:"https://plants.ces.ncsu.edu/plants/spathiphyllum/"},
  orchid: {name:"Moth orchid", scientific:"Phalaenopsis", color:"#cfa3bd", days:4,
    about:"Look for broad, thick leaves at the base and moth-shaped flowers along an arching spike. Roots growing out of the pot are common in these orchids.",
    test:"Check inside the pot. Has the bark or moss partly dried since the last watering?",
    water:"Run room-temperature water through the growing medium. Keep water out of the crown and let the pot drain.",
    light:"An east-facing window or filtered light works well.", source:"https://plants.ces.ncsu.edu/plants/phalaenopsis/"},
  violet: {name:"African violet", scientific:"Streptocarpus ionanthus", color:"#ad9ec6", days:2,
    about:"Soft, fuzzy leaves grow in a rosette. Flowers can be purple, pink, white, or multicolored, so flower color alone is a poor identifier.",
    test:"Touch the mix near the edge. Is the surface beginning to dry while the root zone still holds a little moisture?",
    water:"Use room-temperature water on the mix, keeping the fuzzy leaves dry. Let excess water drain.",
    light:"Give bright, indirect light and keep leaves clear of hot window glass.", source:"https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/african-violets"},
  kalanchoe: {name:"Florist’s kalanchoe", scientific:"Kalanchoe blossfeldiana", color:"#e0a382", days:5,
    about:"Look for fleshy leaves with scalloped edges and tight clusters of small flowers. This plant stores water in its leaves.",
    test:"Feel below the surface or lift the pot. Has the mix dried through and the pot become light?",
    water:"Once the mix has dried, water deeply and let it drain. Empty the saucer.",
    light:"Give this succulent bright light in a well-drained pot.", source:"https://plants.ces.ncsu.edu/plants/kalanchoe-blossfeldiana/"},
  jade: {name:"Jade plant (succulent)", scientific:"Crassula ovata", color:"#87a58f", days:7,
    about:"Thick oval leaves grow in opposite pairs on branching stems. A red edge can be normal on leaves grown in bright light.",
    test:"Check below the surface. Has the potting mix dried through since the last watering?",
    water:"When the mix is dry, water until excess runs from the drainage holes and empty the saucer. The mix usually dries more slowly in winter.",
    light:"Choose a bright window with several hours of sun. Introduce stronger sunlight gradually to protect the leaves.", source:"https://plants.ces.ncsu.edu/plants/crassula-ovata/"},
  christmas: {name:"Holiday cactus", scientific:"Schlumbergera", color:"#c38e9d", days:4,
    about:"The flat, joined green pieces are stems. Flowers form at their tips. The guide covers both Thanksgiving and Christmas cactus.",
    test:"Check the mix beneath the surface. Has it dried since the last watering?",
    water:"Water the mix thoroughly and let the pot drain freely. Check again sooner while the plant is in bloom.",
    light:"Give bright, filtered light and shelter from hot afternoon sun.", source:"https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/holiday-cacti"},
  poinsettia: {name:"Poinsettia", scientific:"Euphorbia pulcherrima", color:"#ca8f81", days:2,
    about:"The colorful parts are modified leaves called bracts. Look for the small flower structures clustered at their center. Red bracts are natural coloration.",
    test:"Touch the potting mix. Has the surface just begun to feel dry?",
    water:"Slip off the decorative foil, water the mix thoroughly, and let the pot drain before replacing the cover.",
    light:"Place in bright light, away from cold drafts.", source:"https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/poinsettia"},
  ...indoorGuides,
  ...patioGuides,
  other: {name:"Unidentified plant", scientific:"", color:"#aabd96", days:3,
    test:"Does the potting mix meet the watering condition on your plant’s care label?",
    water:"Follow the watering directions on the plant’s label. You can keep a watering history while you confirm the species.",
    light:"Check your plant label for its preferred light.", source:null}
};

export const catalog = Object.entries(guides)
  .filter(([,guide])=>guide.source)
  .sort(([,a],[,b])=>a.name.localeCompare(b.name,"en"));

export const day = 86400000;
export const latestWater = p => p.events.find(e => e.type === "water");
export const ordered = p => [...p.events].sort((a,b) => b.at - a.at);
export function checkPlan(p){
  const last=ordered(p)[0];
  let at=p.created, reason="First soil check since this plant was added.";
  if(last?.type==="ready"){
    at=last.at; reason="Your last soil check was marked ready for water.";
  }else if(last?.type==="damp"){
    at=last.at+day; reason="The mix was still damp at your last check.";
  }else if(last){
    const learned=observedDryingDays(p);
    const days=Math.round(learned ?? guides[p.species].days);
    at=last.at+days*day;
    reason=learned==null ? "Based on the care guide while this pot builds a history." :
      `Past checks found this pot ready about ${days} days after watering.`;
  }
  return p.deferUntil>at && (!last || last.at<=p.deferredAt) ? {at:p.deferUntil,reason:"You postponed this soil check."} : {at,reason};
}
export const nextCheck=p=>checkPlan(p).at;

export function observedDryingDays(p) {
  const reset = Math.max(0,...(p.milestones || []).filter(m=>["Growing location changed","Light exposure changed","Repotted","Identification corrected"].includes(m.title)).map(m=>m.at));
  const events = ordered(p).filter(e=>e.at>=reset);
  const samples = [];
  let water;
  for (const e of [...events].reverse()) {
    if (e.type === "water") water = e;
    if (e.type === "ready" && water) {
      const interval = (e.at - water.at) / day;
      if (interval >= 1 && interval <= 30) samples.push(interval);
      water = null;
    }
  }
  const recent = samples.slice(-3).sort((a,b) => a-b);
  if(recent.length<2)return null;
  return recent.length===2 ? (recent[0]+recent[1])/2 : recent[1];
}
