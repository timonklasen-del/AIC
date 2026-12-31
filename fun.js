// Durchsagen, Alarm-Baukasten, Verhör, Rang, Tagesbefehl, Geheimcodes
const load=k=>JSON.parse(localStorage[k+'_'+user]||'[]'),save=(k,v)=>localStorage[k+'_'+user]=JSON.stringify(v);
const VOICES={Normal:[1,.95],Tief:[.2,.8],Roboter:[1.8,1.15],Funk:[.9,1.1]};
const opts=a=>a.map(x=>`<option>${x}</option>`).join('');
function announce(text,voice){
  const [p,r]=VOICES[voice]||VOICES.Normal;
  if(voice==='Funk'){beep(1800,2,.05);say('Achtung, Funk. '+text+' Over.',p,r)}else{beep(660,1,.25);setTimeout(()=>beep(520,1,.35),300);say(text,p,r)}
}
function desk(){
  head('Durchsage-Pult');const list=load('says');
  html(`<textarea id="st" placeholder="Dein Satz …"></textarea><select id="sv">${opts(Object.keys(VOICES))}</select><button id="go">Durchsagen</button><button id="keep" class="alt">Satz speichern</button>`
   +list.map((t,i)=>`<div class="row"><button class="alt" data-p="${i}">▶ ${esc(t)}</button><button class="alt x" data-d="${i}">✕</button></div>`).join('')+'<button id="back" class="alt">Zurück</button>');
  on('go',()=>$('#st').value.trim()&&announce($('#st').value,$('#sv').value));
  on('keep',()=>{const t=$('#st').value.trim();if(t){save('says',[...list,t]);desk()}});
  app.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>announce(list[b.dataset.p],$('#sv').value));
  app.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{list.splice(b.dataset.d,1);save('says',list);desk()});
  on('back',()=>go('mod'));
}
const COLORS={Rot:'#8B0000',Orange:'#b33a00',Gelb:'#6b5a00',Grün:'#1d5b2f',Blau:'#00456b',Lila:'#4a1d6b'},TONES={Tief:300,Mittel:700,Hoch:1400};
function builder(){
  head('Alarm-Baukasten');const list=load('alarms');
  html(`<input id="an" placeholder="Name des Alarms" maxlength="24"><textarea id="at" placeholder="Durchsage"></textarea><select id="ac">${opts(Object.keys(COLORS))}</select><select id="af">${opts(Object.keys(TONES))}</select><button id="add">Alarm speichern</button>`
   +list.map((a,i)=>`<div class="row"><button data-p="${i}" style="background:${COLORS[a.c]}">${esc(a.n)}</button><button class="alt x" data-d="${i}">✕</button></div>`).join('')+'<button id="back" class="alt">Zurück</button>');
  on('add',()=>{const n=$('#an').value.trim();if(!n)return alert('Bitte einen Namen eingeben.');save('alarms',[...list,{n,t:$('#at').value.trim(),c:$('#ac').value,f:$('#af').value}]);builder()});
  app.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const a=list[b.dataset.p];
    const o=overlay('pulse',`<h2 style="font-size:min(11vw,4rem);overflow-wrap:anywhere">${esc(a.n)}</h2><p>${esc(a.t)}</p><button>Alarm beenden</button>`);o.style.background=COLORS[a.c];
    const run=()=>beep(TONES[a.f],3,.2),t=setInterval(run,1600);run();say(a.t||a.n);
    o.querySelector('button').onclick=()=>{clearInterval(t);try{speechSynthesis.cancel()}catch{}o.remove()}});
  app.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{list.splice(b.dataset.d,1);save('alarms',list);builder()});
  on('back',()=>go('mod'));
}
async function interrogation(){
  const list=(await mine()).filter(e=>!e.archived);
  head('Verhörraum');
  html((list.length?list:[{num:'AIC-???',name:'Unbekannt'}]).map((e,i)=>`<button class="card" data-i="${i}"><b>${esc(e.num)}</b> ${esc(e.name)}<br><small>Zum Verhör vorführen</small></button>`).join('')+'<button id="back" class="alt">Zurück</button>');
  on('back',()=>go('mod'));
  app.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>room(list[b.dataset.i]||{num:'AIC-???',name:'Unbekannt'}));
}
// Antworten aus der Akte
const MOODS={friendly:{p:1.3,r:.95,pre:['Oh, Besuch!','Gern.','Hm, lass mich überlegen.'],end:['Bleibst du noch?','Du bist nett.']},
 calm:{p:.7,r:.85,pre:['…','Na gut.','Du schon wieder.'],end:['Mehr sage ich nicht.','War das alles?']},
 hostile:{p:.1,r:.75,pre:['Kleiner Mensch.','Komm näher.','Du wagst es?'],end:['Ich merke mir dein Gesicht.','Die Tür hält nicht ewig.']}};
const moodOf=e=>/extrem|hoch/i.test(e.danger)||/aggressiv|feindselig|angreif|greift/i.test(e.beh)?'hostile':/niedrig|ungef/i.test(e.danger)||/freundlich|friedlich|harmlos|zutraulich/i.test(e.beh+e.desc)?'friendly':'calm';
const short=t=>String(t||'').split(/(?<=[.!?])\s/)[0].slice(0,140);
function reply(e,i,inc){
  const m=MOODS[moodOf(e)],q=(t,none)=>t?`In meiner Akte steht: „${short(t)}“ `:none+' ';
  const a=[
    e.name?`Ihr nennt mich ${e.name}. ${e.num} klingt so kalt.`:'Ihr habt mir nicht einmal einen Namen gegeben.',
    q(e.desc,'Niemand hat aufgeschrieben, was ich bin.')+pick(['Ungefähr stimmt das.','Ihr habt etwas vergessen.']),
    q(e.abil,'Ihr wisst nicht, was ich kann.')+(moodOf(e)==='hostile'?'Soll ich es dir zeigen?':'Aber nicht alles.'),
    q(e.beh,'Ihr habt mich nie richtig beobachtet.')+'Würdest du anders handeln?',
    e.cell?`Zelle ${e.cell}. `+(e.cont?q(e.cont,'')+(moodOf(e)==='friendly'?'Ein Kissen wäre schön.':'Glaubst du, das reicht?'):'Ohne Regeln für meine Eindämmung? Interessant.'):'Ich habe gar keine Zelle. Merkst du was?',
    inc.length?`Du meinst „${inc[0].title}“? Das war nicht nur meine Schuld.`:'Ein Vorfall? Noch keiner. Noch.'];
  return `${pick(m.pre)} ${a[i]} ${pick(m.end)}`;
}
const ASK=['Wie heißt du?','Was bist du?','Was kannst du?','Wie verhältst du dich?','Gefällt dir deine Zelle?','Erinnerst du dich an einen Vorfall?'];
async function room(e){
  const inc=(await recs()).filter(r=>r.type==='inc'&&r.scp&&normNum(r.scp)===e.num).reverse();
  const o=overlay('room',`<svg viewBox="0 0 400 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="400" height="420" fill="#0c0d0e"/><rect x="50" y="70" width="300" height="140" fill="#14181b" stroke="#303030" stroke-width="6"/>
  <g class="shadow"><ellipse cx="200" cy="140" rx="30" ry="36" fill="#000"/><path d="M135 270q10-90 65-90t65 90z" fill="#000"/><g class="eyes" fill="#C00000"><circle cx="189" cy="136" r="4"/><circle cx="211" cy="136" r="4"/></g></g>
  <g class="lamp"><path d="M200 0v34" stroke="#555" stroke-width="3"/><path d="M175 58q4-26 25-26t25 26z" fill="#444"/><path d="M178 58L40 330H360L222 58z" fill="#ffe9b0" opacity=".13"/></g>
  <path d="M55 255H345L400 370H0Z" fill="#3b2b20"/><path d="M0 370H400V392H0Z" fill="#241a13"/>
  <ellipse cx="200" cy="335" rx="46" ry="11" fill="#111"/><path d="M200 333V276" stroke="#999" stroke-width="7"/>
  <rect x="180" y="222" width="40" height="66" rx="20" fill="#777" stroke="#222" stroke-width="3"/><path d="M184 238h32M182 250h36M182 262h36M186 274h28" stroke="#222" stroke-width="3"/>
  <g class="waves" fill="none" stroke="#C00000" stroke-width="4"><path d="M165 235q-14 18 0 38M148 225q-24 29 0 58M235 235q14 18 0 38M252 225q24 29 0 58"/></g>
  <circle class="rec" cx="28" cy="28" r="8" fill="#C00000"/><text x="44" y="34" fill="#F2F2F2" font-size="17">REC · ${esc(e.num)}</text></svg>
  <p class="say" aria-live="polite">Das Mikrofon läuft. Stell deine Frage.</p><div class="qs">${ASK.map((q,i)=>`<button data-q="${i}">${q}</button>`).join('')}<button class="quit">Verhör beenden</button></div>`);
  if(moodOf(e)==='hostile')o.classList.add('wake');let n=0,timer;const out=o.querySelector('.say');
  o.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{
    clearInterval(timer);n++;let text=reply(e,+b.dataset.q,inc),i=0;
    if(n===4&&moodOf(e)!=='friendly'){text='… Warum fragst du nicht, wer hinter dir sitzt?';o.classList.add('wake');beep(70,4,.3)}
    beep(1200,1,.04);o.classList.add('talk');say(text,MOODS[moodOf(e)].p,MOODS[moodOf(e)].r);out.textContent='';
    timer=setInterval(()=>{out.textContent=text.slice(0,++i);if(i>=text.length){clearInterval(timer);o.classList.remove('talk')}},45)});
  o.querySelector('.quit').onclick=()=>{clearInterval(timer);try{speechSynthesis.cancel()}catch{}o.remove()};
}
const TASKS=['Kontrolliere Zelle A-01.','Gewinne einen Eindämmungseinsatz.','Verhöre ein Objekt.','Schreibe einen Vorfallbericht.','Halte eine Durchsage.'];
function extrasPanel(){
  const wins=+localStorage['wins_'+user]||0,done=+localStorage['done_'+user]||0,pts=wins*10+done*5,today=new Date().toDateString(),ok=localStorage['day_'+user]===today;
  app.querySelector('h1').insertAdjacentHTML('afterend',`<div class="card">Freigabestufe <b>${Math.min(5,Math.floor(pts/30))}</b> · ${pts} Punkte<br><small>Alle 30 Punkte eine Stufe</small></div>
  <div class="card">Tagesbefehl: ${TASKS[new Date().getDate()%TASKS.length]}<button id="day" ${ok?'disabled':''}>${ok?'Erledigt':'Als erledigt melden'}</button></div><input id="code" placeholder="Geheimcode eingeben" autocapitalize="characters"><button id="try" class="alt">Code prüfen</button>`);
  on('day',()=>{localStorage['day_'+user]=today;localStorage['done_'+user]=done+1;beep(990,3,.1);ops()});
  on('try',()=>{const f={BLINZELN:glitch,SCHATTEN:blackout,OMEGA:destruct,WRAITH:()=>{say('Willkommen, M T F Wraith.',.3,.85);show('dark solid','<p>Verschlüsselter Kanal …</p>',1500,'<h2>MTF WRAITH</h2><p>Sonderfreigabe bestätigt.</p>')}}[$('#code').value.trim().toUpperCase()];f?f():beep(150,2,.2)});
}
