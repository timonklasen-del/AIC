// Regelbasierte Erkennung, ohne KI
const FIELDS={num:'AIC-Nummer',name:'Name',cls:'Objektklasse',desc:'Beschreibung',abil:'Fähigkeiten',beh:'Verhalten',danger:'Gefahrenstufe',cont:'Eindämmungsmaßnahmen',misc:'Sonstiges',cell:'Zelle (leer = automatisch)'};
const CLASSES=['Safe','Euclid','Keter','Thaumiel','Apollyon','Neutralized'];
const normNum=s=>{const m=String(s).match(/(?:(?:AIC|SCP)[\s\-–]*)?(\d+(?:\.\d+)*)/i);return m?'AIC-'+m[1]:''};
function parseAIC(text){
  const r={};for(const k in FIELDS)r[k]='';
  const add=(k,v)=>r[k]+=(r[k]?' ':'')+v;
  const n=text.match(/(?:AIC|SCP)[\s\-–]*\d+(?:\.\d+)*/i);
  if(n){r.num=normNum(n[0]);text=text.replace(n[0],'')}
  const c=text.match(new RegExp('\\b('+CLASSES.join('|')+'|Neutralisiert)\\b','i'));
  if(c)r.cls=/^neutr/i.test(c[1])?'Neutralized':CLASSES.find(x=>x.toLowerCase()===c[1].toLowerCase());
  if(/ungefährlich|harmlos|nicht gefährlich/i.test(text))r.danger='Niedrig';
  else if(/(extrem|äußerst|höchst)\s+gefährlich|lebensgefährlich|tödlich/i.test(text))r.danger='Extrem';
  else if(/gefährlich|aggressiv|feindselig/i.test(text))r.danger='Hoch';
  const labels={name:'name',objektklasse:'cls',klasse:'cls',beschreibung:'desc','fähigkeiten':'abil',verhalten:'beh',gefahrenstufe:'danger','eindämmung':'cont','eindämmungsmaßnahmen':'cont',sonstiges:'misc'};
  const parts=text.split(/\n+|(?<=[.!?])\s+/).map(s=>s.replace(/^[\s.,:;–\-]+/,'').trim()).filter(Boolean);
  let first=true;
  for(const s of parts){
    const l=s.match(/^([A-Za-zÄÖÜäöüß]+)\s*:\s*(.+)$/),key=l&&labels[l[1].toLowerCase()];
    if(key){const v=l[2].trim();if(key==='cls'||key==='danger'||key==='name')r[key]=v.replace(/\.$/,'');else add(key,v);first=false;continue}
    const words=s.split(/\s+/).length;
    if(/^(objekt)?klasse\b/i.test(s)||(words<=3&&(c&&s.includes(c[1])||/gefährlich|harmlos|tödlich/i.test(s))))continue;
    if(first&&!r.name&&words<=4&&/^[A-ZÄÖÜ]/.test(s)&&!/\b(ist|kann|wird)\b/i.test(s)){r.name=s.replace(/[.!?]$/,'');add('desc',s);first=false;continue}
    first=false;
    let hit=false;const put=k=>{add(k,s);hit=true};
    if(/eindämm|verwahr|zelle\b|behälter|eingeschlossen|gesichert|bewach|muss .*(werden|sein)|darf (nicht|nur)/i.test(s)){put('cont');continue}
    if(/\bkann\b|fähig|teleport|regener|unsterblich|unzerstörbar|telepath|bewegt|verwandel|heilt|erzeugt/i.test(s))put('abil');
    if(/\bwenn\b|sobald|falls|reagiert|verhält|greift|angreif|flieht|aggressiv|feindselig|beobacht/i.test(s))put('beh');
    if(!hit&&/anomal|wesen|objekt|kreatur|entität|besteht|sieht|ähnelt|^(ein|eine|es ist|er ist|sie ist)\b/i.test(s))put('desc');
    if(!hit)add('misc',s);
  }
  if(!r.name){const m=text.match(/\b[Ee]in(?:e|er)?\s+(?:[a-zäöüß]+(?:es|er|e)\s+)?([A-ZÄÖÜ][A-Za-zÄÖÜäöüß\-]+)/);if(m)r.name=m[1]}
  return r;
}
if(typeof module!=='undefined')module.exports={parseAIC,normNum};
