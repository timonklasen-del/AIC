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
  <h2>Alarme</h2><div class="cells">${Object.entries(ALARMS).map(([n,[c]])=>`<button class="cell" data-a="${n}" style="background:${c}">${n}</button>`).join('')}</div>
  <h2>Knöpfe</h2><div class="cells">${Object.keys(EXTRAS).map(n=>`<button class="cell alt" data-x="${n}">${n}</button>`).join('')}</div><h2>Unbekannt</h2><p>Bei eingeschaltetem Sensor glitcht die App zufällig alle 25 bis 65 Sekunden.</p><button id="ano" class="alt">Anomalie-Sensor ${localStorage.anomaly?'ausschalten':'einschalten'}</button><button id="back" class="alt">Zurück zu den Modulen</button>`);
  extrasPanel();on('mis',mission);on('lock',lockdown);on('power',blackout);on('nope',destruct);on('back',()=>go('mod'));
  app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>alarm(b.dataset.a));app.querySelectorAll('[data-x]').forEach(b=>b.onclick=EXTRAS[b.dataset.x]);
  on('ano',()=>{localStorage.anomaly=localStorage.anomaly?'':'1';ops()});
}
function lockdown(){
  setDoors(new Set());beep(520,5,.25);
  const o=overlay('lock','<h2>LOCKDOWN</h2><p>Alle Zellen verriegelt. PIN zum Aufheben:</p><input type="password" inputmode="numeric" maxlength="4"><button>Aufheben</button><button class="alt card-off">Mit Mastercard aufheben</button>');
  o.querySelector('.card-off').onclick=()=>scanCard(['Mastercard'],()=>o.remove());
  o.querySelector('button').onclick=async()=>{const u=await wait(store('users').get(user));o.querySelector('input').value===u.pin?o.remove():beep(150,1,.5)};
}
function blackout(){
  const o=overlay('dark','<p>STROMAUSFALL. Leuchte mit dem Finger.<br>Irgendwo ist der Schalter.</p><button class="sw">⏻</button>'),b=o.querySelector('.sw');
  b.style.left=10+Math.random()*70+'%';b.style.top=20+Math.random()*65+'%';
  o.onpointermove=o.onpointerdown=e=>{o.style.setProperty('--x',e.clientX+'px');o.style.setProperty('--y',e.clientY+'px')};
  b.onclick=()=>{beep(990,2);o.remove()};
}
function destruct(){
  let n=10;const o=overlay('red','<p>SELBSTZERSTÖRUNG IN</p><h2>10</h2><p class="st">Reaktor wird überladen …</p><button>ABBRECHEN</button>');
  const t=setInterval(()=>{n--;o.querySelector('h2').textContent=n;beep(500+(10-n)*90,n<4?3:1,.08);
    o.style.setProperty('--s',(10-n)+'px');o.classList.add('shake');
    if(n===6)o.querySelector('.st').textContent='Sicherheitsventile versagen …';
    if(n===3)o.querySelector('.st').textContent='LETZTE WARNUNG';
    if(!n){clearInterval(t);boom(o)}},1000);
  o.querySelector('button').onclick=()=>{clearInterval(t);beep(500,2);o.remove()};
}
function boom(o){
  o.className='ov space';beep(60,6,.3);
  o.innerHTML='<div class="wave"></div>'+Array.from({length:40},(_,i)=>`<i class="bit" style="--a:${i*9}deg;--d:${30+Math.random()*60}vmax"></i>`).join('');
  setTimeout(()=>{o.innerHTML='<div class="crt"></div>'},1800);
  setTimeout(()=>{o.innerHTML='<p>…</p><h2>ÄTSCH.</h2><p>Zerstörung fehlgeschlagen. Der Hausmeister hat den Stecker gezogen.</p><button>Terminal neu starten</button>';
    o.querySelector('button').onclick=()=>{o.remove();beep(990,2)}},3200);
}
const ALARMS={Feuer:['#b33a00',950,'Feuer in Sektor 4. Bitte sofort evakuieren.'],Eindringling:['#4a1d6b',600,'Unbefugte Person erkannt. Sicherheitsteam ausrücken.'],
  Strahlung:['#5c6b00',1300,'Strahlungswarnung. Schutzanzüge anlegen.'],Evakuierung:['#00456b',750,'Standort wird evakuiert. Folgen Sie den Notausgängen.']};
function say(t,p=.6,r=.9){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';u.rate=r;u.pitch=p;speechSynthesis.speak(u)}catch{}}
function alarm(name){
  const [c,f,text]=ALARMS[name],o=overlay('pulse',`<h2 style="font-size:min(11vw,4rem)">${name.toUpperCase()}</h2><p>${text}</p><button>Alarm beenden</button>`);
  o.style.background=c;say(text);const run=()=>beep(f,3,.2),t=setInterval(run,1600);run();
  o.querySelector('button').onclick=()=>{clearInterval(t);try{speechSynthesis.cancel()}catch{}o.remove()};
}
function show(cls,inner,ms,after){const o=overlay(cls,inner);setTimeout(()=>{o.innerHTML=after+'<button>Zurück</button>';o.querySelector('button').onclick=()=>o.remove();beep(880,2)},ms)}
const pick=a=>a[Math.floor(Math.random()*a.length)];
const EXTRAS={
 'Dekontamination':()=>{beep(200,6,.3);show('fog','<p>Dekontamination läuft. Augen zu!</p>',3500,'<h2>SAUBER</h2><p>Riecht jetzt nach Zitrone.</p>')},
 'Augenscan':()=>{beep(1400,4,.05);show('scan','<p style="font-size:6rem">👁</p><p>Nicht blinzeln …</p>',3000,`<h2>${pick(['ERKANNT','VERDÄCHTIG','KEIN MENSCH?'])}</h2>`)},
 'Durchsage':()=>say(pick(['Achtung. Wer hat schon wieder in Zelle drei das Licht angelassen?','Die Kantine schließt in fünf Minuten.','Bitte füttern Sie die Anomalien nicht.','Doktor Braun, bitte melden Sie sich. Ihre Akte bewegt sich.'])),
 'D-Klasse rufen':()=>{beep(300,2,.3);show('dark solid','<p>Rufe D-Klasse …</p>',2500,`<p>${pick(['D-9341 versteckt sich im Schrank.','Niemand meldet sich. Verständlich.','D-1204: „Ich habe Urlaub.“'])}</p>`)},
 'Glitch jetzt':()=>glitch()
};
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
function glitch(){
  document.body.classList.add('glitch');beep(90,3,.12);
  setTimeout(()=>{document.body.classList.remove('glitch');const o=overlay('dark solid',`<img class="logo" src="logo.jpg" alt=""><p>${pick(WEIRD)}</p><button>Ignorieren</button>`);o.querySelector('button').onclick=()=>o.remove()},900);
}
function anomaly(){if(localStorage.anomaly&&user&&!document.querySelector('.ov,#breachbox,#off'))glitch()}
(function next(){setTimeout(()=>{anomaly();next()},25000+Math.random()*40000)})();
