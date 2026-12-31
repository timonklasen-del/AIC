// Kartenscan: nur Mastercard und Security-Karte
const KEYS={'AIC-KEY:MASTER-7Qx2':'Mastercard','AIC-KEY:SECURITY-m9Lp':'Security'};
function scanCard(allowed,done){
  const o=overlay('solid scanbox','<p>Karte vor die Kamera halten</p><video playsinline muted></video><p class="st"></p><button class="flip alt">Kamera wechseln</button><button class="quit">Abbrechen</button>');
  const v=o.querySelector('video'),st=o.querySelector('.st'),c=document.createElement('canvas');
  let stream,raf,face='environment',closed=false;
  const stop=()=>stream?.getTracks().forEach(t=>t.stop());
  const close=()=>{closed=true;cancelAnimationFrame(raf);stop();o.remove()};
  async function start(){stop();
    try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:face}});if(closed)return stop();v.srcObject=stream;await v.play()}
    catch{st.textContent='Keine Kamera. Bitte den Kamerazugriff erlauben.'}}
  function tick(){
    if(closed)return;
    if(v.videoWidth){const x=c.getContext('2d',{willReadFrequently:true}),s=Math.min(1,800/v.videoWidth);c.width=v.videoWidth*s;c.height=v.videoHeight*s;x.drawImage(v,0,0,c.width,c.height);
      const hit=jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height),who=hit&&KEYS[hit.data];
      if(who&&allowed.includes(who)){close();beep(990,3,.08);say('Zugriff gewährt. '+who,.5,.9);return done(who)}
      if(hit)st.textContent='ZUGRIFF VERWEIGERT'}
    raf=requestAnimationFrame(tick);
  }
  o.querySelector('.quit').onclick=close;o.querySelector('.flip').onclick=()=>{face=face==='user'?'environment':'user';start()};
  start();tick();
}
