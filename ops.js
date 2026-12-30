// Zellenkontrolle, Sicherheitsmodus, Anomalien, Einsätze
const WINGS={A:'Gefährlich',B:'Mittel',C:'Ungefährlich'};
const wingOf=d=>/extrem|hoch/i.test(d)?'A':/niedrig|ungef/i.test(d)?'C':'B';
const cellId=(w,i)=>w+'-'+String(i).padStart(2,'0');
const freeCell=(w,used)=>{let i=1;while(used.has(cellId(w,i)))i++;return cellId(w,i)};
const usedCells=(all,skip)=>new Set(all.filter(e=>e.id!==skip&&!e.archived&&e.cell).map(e=>e.cell));
const doors=()=>new Set(JSON.parse(localStorage['doors_'+user]||'[]'));
const setDoors=s=>localStorage['doors_'+user]=JSON.stringify([...s]);
let ac;
function beep(f=660,n=3,len=.18){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();
  for(let i=0;i<n;i++){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*len*1.6;o.type='square';o.frequency.value=f;g.gain.value=.12;o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len)}}catch{}}
function overlay(cls,inner){const o=document.createElement('div');o.className='ov '+cls;o.innerHTML=inner;document.body.append(o);return o}

async function cells(){
  const all=await mine();
  for(const e of all)if(!e.archived&&!e.cell){e.cell=freeCell(wingOf(e.danger),usedCells(all));await wait(store('scps','readwrite').put(e))}
  head('Zellenkontrolle');const open=doors(),live=all.filter(e=>!e.archived);
  html('<button id="seal">Alle Türen verriegeln</button>'+Object.entries(WINGS).map(([w,t])=>{
    const ids=new Set([1,2,3,4,5,6].map(i=>cellId(w,i)));live.forEach(e=>e.cell.startsWith(w+'-')&&ids.add(e.cell));
    return `<h2>Trakt ${w}: ${t}</h2><div class="cells">${[...ids].sort().map(id=>{const e=live.find(x=>x.cell===id);
      return `<button class="cell ${e?'':'alt'} ${open.has(id)?'open':''}" data-c="${esc(id)}" ${e?'':'disabled'}><b>${esc(id)}</b><br>${e?esc(e.num):'leer'}<br><small>${e?(open.has(id)?'OFFEN':'ZU'):''}</small></button>`}).join('')}</div>`}).join('')+'<button id="back" class="alt">Zurück zu den Modulen</button>');
  on('back',()=>go('mod'));on('seal',()=>{setDoors(new Set());beep(330,2,.3);cells()});
  app.querySelectorAll('.cell').forEach(b=>b.onclick=()=>{const id=b.dataset.c,e=live.find(x=>x.cell===id),s=doors();
    if(s.has(id)){s.delete(id);beep(440,2)}else{
      if(wingOf(e.danger)==='A'&&!confirm(`WARNUNG: ${e.num} ${e.name} ist gefährlich.\nTür ${id} wirklich öffnen?`))return;
      s.add(id);beep(880,wingOf(e.danger)==='A'?6:3)}
    setDoors(s);cells()});
}

function ops(){
  head('Einsatzzentrale');
  html(`<h2>Einsatz</h2><button id="mis">Eindämmungseinsatz starten</button><p>Erfolgreiche Einsätze: ${+localStorage['wins_'+user]||0}</p>
  <h2>Sicherheitsmodus</h2><button id="lock">Standort-Lockdown</button><button id="power" class="alt">Stromausfall</button><button id="nope" class="big">NICHT DRÜCKEN</button>
  <h2>Unbekannt</h2><button id="ano" class="alt">Anomalie-Sensor ${localStorage.anomaly?'ausschalten':'einschalten'}</button><button id="back" class="alt">Zurück zu den Modulen</button>`);
  on('mis',mission);on('lock',lockdown);on('power',blackout);on('nope',destruct);on('back',()=>go('mod'));
  on('ano',()=>{localStorage.anomaly=localStorage.anomaly?'':'1';ops()});
}
function lockdown(){
  setDoors(new Set());beep(520,5,.25);
  const o=overlay('lock','<h2>LOCKDOWN</h2><p>Alle Zellen verriegelt. PIN zum Aufheben:</p><input type="password" inputmode="numeric" maxlength="4"><button>Aufheben</button>');
  o.querySelector('button').onclick=async()=>{const u=await wait(store('users').get(user));o.querySelector('input').value===u.pin?o.remove():beep(150,1,.5)};
}
function blackout(){
  const o=overlay('dark','<p>STROMAUSFALL. Leuchte mit dem Finger.<br>Irgendwo ist der Schalter.</p><button class="sw">⏻</button>'),b=o.querySelector('.sw');
  b.style.left=10+Math.random()*70+'%';b.style.top=20+Math.random()*65+'%';
  o.onpointermove=o.onpointerdown=e=>{o.style.setProperty('--x',e.clientX+'px');o.style.setProperty('--y',e.clientY+'px')};
  b.onclick=()=>{beep(990,2);o.remove()};
}
function destruct(){
  let n=10;const o=overlay('red','<p>SELBSTZERSTÖRUNG IN</p><h2>10</h2><button>ABBRECHEN</button>');
  const t=setInterval(()=>{n--;o.querySelector('h2').textContent=n;beep(n<4?1200:800,1,.1);
    if(!n){clearInterval(t);o.innerHTML='<h2>…</h2><p>Glück gehabt. Der Sprengkopf wurde nie geliefert.</p><button>Zurück</button>';o.querySelector('button').onclick=()=>o.remove()}},1000);
  o.querySelector('button').onclick=()=>{clearInterval(t);beep(500,2);o.remove()};
}
async function mission(){
  const list=(await mine()).filter(e=>!e.archived),e=list[Math.floor(Math.random()*list.length)]||{num:'AIC-???',name:'Unbekanntes Objekt',danger:'Mittel'};
  const w=wingOf(e.danger),need=w==='A'?10:w==='B'?7:5;let hits=0,time=20;
  const o=overlay('hunt',`<p><b>${esc(e.num)} ${esc(e.name)}</b> ist ausgebrochen!<br>Triff es ${need}-mal.</p><p class="info"></p><button class="target">👁</button><button class="quit">Abbrechen</button>`);
  const t=o.querySelector('.target'),info=()=>o.querySelector('.info').textContent=`Treffer ${hits}/${need} · ${time} s`;
  const move=()=>{t.style.left=5+Math.random()*75+'%';t.style.top=22+Math.random()*55+'%'};
  const m=setInterval(move,w==='A'?650:w==='B'?900:1200),c=setInterval(()=>{time--;info();if(!time)end(false)},1000);
  const stop=()=>{clearInterval(m);clearInterval(c)};
  function end(win){stop();if(win)localStorage['wins_'+user]=(+localStorage['wins_'+user]||0)+1;beep(win?1000:180,win?3:2,.25);
    o.innerHTML=`<h2>${win?'EINGEDÄMMT':'ENTKOMMEN'}</h2><button>Zurück</button>`;o.querySelector('button').onclick=()=>{o.remove();ops()}}
  t.onclick=()=>{hits++;beep(700,1,.06);info();hits>=need?end(true):move()};
  o.querySelector('.quit').onclick=()=>{stop();o.remove()};info();move();
}
const WEIRD=['Es steht hinter dir.','AIC-??? hat deine Akte geöffnet.','Zelle C-03 meldet Klopfzeichen. Sie ist leer.','NICHT BLINZELN.','Wer hat sich gerade mit deinem PIN angemeldet?'];
function anomaly(){
  if(!localStorage.anomaly||!user||document.querySelector('.ov,#breachbox,#off'))return;
  document.body.classList.add('glitch');beep(90,3,.12);
  setTimeout(()=>{document.body.classList.remove('glitch');const o=overlay('dark solid',`<img class="logo" src="logo.jpg" alt=""><p>${WEIRD[Math.floor(Math.random()*WEIRD.length)]}</p><button>Ignorieren</button>`);o.querySelector('button').onclick=()=>o.remove()},900);
}
(function next(){setTimeout(()=>{anomaly();next()},25000+Math.random()*40000)})();
