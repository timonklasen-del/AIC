// Foundation-Module und Extras
const MODS={
 pers:{t:'Personalakten',f:{title:'Name',role:['Rolle','Forscher','Agent','D-Klasse','Leitung'],level:['Freigabestufe','0','1','2','3','4','5'],scp:'Zugewiesene AICs',text:'Notizen*'},photo:1},
 inc:{t:'Vorfallberichte',f:{title:'Titel',date:'Datum#',place:'Ort',scp:'Beteiligtes AIC',text:'Verlauf*'}},
 exp:{t:'Versuchsprotokolle',f:{title:'Titel',scp:'AIC',setup:'Aufbau*',run:'Durchführung*',text:'Ergebnis*'}},
 site:{t:'Standorte',f:{title:'Standort',text:'Zellen und Belegung*'}},
 mtf:{t:'Eingreiftruppen',f:{title:'Name der MTF',members:'Mitglieder*',text:'Auftrag*',status:['Status','Bereit','Im Einsatz','Außer Dienst']}},
 proto:{t:'Notfallprotokolle',f:{title:'Titel',level:['Alarmstufe','Grün','Gelb','Orange','Rot'],text:'Anweisung*'}}
};
const label=d=>(Array.isArray(d)?d[0]:d).replace(/[*#]$/,'');
const recs=async()=>await wait(store('recs').index('user').getAll(user));
const head=t=>{scrollTo(0,0);app.innerHTML=`<h1>${t}</h1>`};
const html=h=>app.insertAdjacentHTML('beforeend',h);

async function modules(scps){
  head('Module');const all=await recs();
  html(`<div class="grid">${Object.entries(MODS).map(([k,m])=>`<button class="card" data-m="${k}"><b>${m.t}</b><br><small>${all.filter(r=>r.type===k).length} Einträge</small></button>`).join('')}<button class="card" id="alarm"><b>Alarmzentrale</b><br><small>Alarmstufe und Breach</small></button></div>`);
  app.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>modList(b.dataset.m));on('alarm',alarmCenter);
  $('.grid').insertAdjacentHTML('afterbegin','<button class="card" id="cel"><b>Zellenkontrolle</b><br><small>Türen steuern</small></button><button class="card" id="op"><b>Einsatzzentrale</b><br><small>Einsätze und Sicherheitsmodus</small></button>');on('cel',()=>scanCard(['Mastercard','Security'],cells));on('op',ops);
  $('.grid').insertAdjacentHTML('beforeend',[['desk','Durchsage-Pult','Eigene Sätze und Funk'],['bld','Alarm-Baukasten','Eigene Alarme'],['ver','Verhörraum','Sprich mit der Anomalie']].map(([i,t,s])=>`<button class="card" id="${i}"><b>${t}</b><br><small>${s}</small></button>`).join(''));on('desk',desk);on('bld',builder);on('ver',interrogation);
}
async function modList(k){
  const m=MODS[k],all=(await recs()).filter(r=>r.type===k).reverse();
  head(m.t);html(`<button id="add">Neuer Eintrag</button><input id="q" type="search" placeholder="Suchen"><div id="res" class="grid"></div><button id="back" class="alt">Zurück zu den Modulen</button>`);
  const draw=()=>{const q=$('#q').value.toLowerCase();
    $('#res').innerHTML=all.filter(r=>Object.keys(m.f).some(f=>String(r[f]).toLowerCase().includes(q))).map(r=>`<button class="card" data-r="${r.id}">${r.photo?`<img class="thumb" src="${esc(r.photo)}" alt="">`:''}<b>${esc(r.title)}</b><br><small>${esc(r.role||r.scp||r.status||r.level||'')}</small></button>`).join('')||'<p>Keine Einträge.</p>';
    $('#res').querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>modView(all.find(r=>r.id==b.dataset.r)))};
  $('#q').oninput=draw;draw();on('add',()=>modForm({type:k}));on('back',()=>go('mod'));
}
function modView(r){
  const m=MODS[r.type];head(esc(r.title));
  html((r.photo?`<img class="photo" src="${esc(r.photo)}" alt="Foto">`:'')+'<dl>'+Object.entries(m.f).slice(1).map(([f,d])=>`<dt>${label(d)}</dt><dd class="val">${esc(r[f])||'Keine Angaben.'}</dd>`).join('')+`</dl><button id="edit">Bearbeiten</button><button id="del" class="alt">Löschen</button><button id="back" class="alt">Zurück</button>`);
  on('edit',()=>modForm(r));on('back',()=>modList(r.type));
  on('del',async()=>{if(confirm('Eintrag endgültig löschen?')){await wait(store('recs','readwrite').delete(r.id));modList(r.type)}});
}
function shrink(file){return new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(file);
  i.onload=()=>{const s=Math.min(1,700/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.8))};i.onerror=no;i.src=u})}
async function modForm(r){
  const m=MODS[r.type],scps=await mine();let photo=r.photo||'';
  head(r.id?'Bearbeiten':m.t);
  html(Object.entries(m.f).map(([f,d])=>{const v=esc(r[f]),a=`id="f_${f}"`;
    return `<label>${label(d)}${Array.isArray(d)?`<select ${a}>${d.slice(1).map(o=>`<option${o===r[f]?' selected':''}>${o}</option>`).join('')}</select>`:d.endsWith('*')?`<textarea ${a}>${v}</textarea>`:`<input ${a} value="${v}" ${d.endsWith('#')?'type="date"':''} ${f==='scp'?'list="scps"':''}>`}</label>`}).join('')+
  `<datalist id="scps">${scps.map(e=>`<option value="${esc(e.num)}">`).join('')}</datalist>`+(m.photo?`<label>Foto<input id="ph" type="file" accept="image/*"></label><img id="pv" class="photo" alt="Foto" ${photo?`src="${esc(photo)}"`:'hidden'}><button id="nop" class="alt">Foto entfernen</button>`:'')+`<button id="save">Speichern</button><button id="cancel" class="alt">Abbrechen</button>`);
  if(m.photo){$('#ph').onchange=async e=>{try{photo=await shrink(e.target.files[0]);$('#pv').src=photo;$('#pv').hidden=false}catch{alert('Dieses Bild kann nicht gelesen werden.')}};
    on('nop',()=>{photo='';$('#pv').hidden=true;$('#ph').value=''})}
  on('cancel',()=>r.id?modView(r):modList(r.type));
  on('save',async()=>{const d={...r,user,photo};for(const f in m.f)d[f]=$('#f_'+f).value.trim();
    if(!d.title)return alert('Bitte das erste Feld ausfüllen.');
    d.id=await wait(store('recs','readwrite').put(d));modView(d)});
}
async function importRecs(list=[]){
  const key=r=>JSON.stringify([r.type,r.photo,...Object.keys(MODS[r.type].f).map(f=>r[f])]),have=new Set((await recs()).map(key));let n=0;
  for(const x of list){if(!MODS[x.type])continue;
    const d={user,type:x.type,photo:String(x.photo||'').startsWith('data:image/')?x.photo:''};
    for(const f in MODS[x.type].f)d[f]=String(x[f]??'');
    if(!have.has(key(d))){await wait(store('recs','readwrite').add(d));have.add(key(d));n++}}
  return n;
}

const LEVELS={'Grün':'#1d6b2f','Gelb':'#8a7400','Orange':'#a84b00','Rot':'#C00000'};
function alarmCenter(){
  head('Alarmzentrale');const cur=localStorage['level_'+user]||'Grün';
  html(`<div class="card" style="border-left-color:${LEVELS[cur]}">Aktuelle Alarmstufe<br><b style="font-size:2rem">${cur}</b></div><div class="row">${Object.entries(LEVELS).map(([l,c])=>`<button data-l="${l}" style="background:${c}">${l}</button>`).join('')}</div>
  <button id="breach" class="big">CONTAINMENT BREACH</button><button id="pro" class="alt">Notfallprotokolle</button><button id="back" class="alt">Zurück zu den Modulen</button>`);
  app.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{localStorage['level_'+user]=b.dataset.l;alarmCenter()});
  on('breach',breach);on('pro',()=>modList('proto'));on('back',()=>go('mod'));
}
let audio;
function breach(){
  const o=document.createElement('div');o.id='breachbox';
  o.innerHTML='<h2>CONTAINMENT<br>BREACH</h2><p>Alle Einheiten: Eindämmung wiederherstellen.</p><button>Alarm deaktivieren</button>';
  document.body.append(o);
  try{if(navigator.audioSession)navigator.audioSession.type='playback';
    audio=new (window.AudioContext||window.webkitAudioContext)();audio.resume();
    const s=audio.createOscillator(),l=audio.createOscillator(),lg=audio.createGain(),g=audio.createGain();
    s.type='sawtooth';s.frequency.value=700;l.frequency.value=.6;lg.gain.value=300;g.gain.value=.2;
    l.connect(lg).connect(s.frequency);s.connect(g).connect(audio.destination);s.start();l.start()}catch{}
  o.querySelector('button').onclick=()=>{audio?.close();audio=null;o.remove()};
}
function shutdown(){
  const o=document.createElement('div');o.id='off';document.body.append(o);
  const lines=['AIC-TERMINAL WIRD HERUNTERGEFAHREN','Sitzung wird gesperrt …','Archive werden versiegelt …','Eindämmungsprotokolle aktiv.','System offline.'];
  lines.forEach((t,i)=>setTimeout(()=>o.insertAdjacentHTML('beforeend',`<p>${t}</p>`),i*450));
  setTimeout(()=>{o.insertAdjacentHTML('beforeend','<button>System neu starten</button>');
    o.querySelector('button').onclick=()=>{o.remove();sessionStorage.clear();user=null;splash();login()}},2400);
}
function redaction(){
  localStorage.redact=localStorage.redact?'':'1';document.body.classList.toggle('redact',!!localStorage.redact);go('set');
}
