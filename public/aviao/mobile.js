(()=>{
const $=id=>document.getElementById(id);
const holds=new Map();let enabled=false,instance=null,state=null,cardAction='start',mapImage=null,lastMode='';
function send(command){if(enabled&&instance){window.asasLastCommand=command;document.getElementById('unity-canvas')?.focus({preventScroll:true});instance.SendMessage('Jogo','MobileCommand',command);}}
function release(id){const held=holds.get(id);if(!held)return;holds.delete(id);if(![...holds.values()].some(h=>h.action===held.action)){held.button.classList.remove('pressed');send(held.action+':0');}}
function clear(){for(const id of [...holds.keys()])release(id);send('clear');}
function press(event,button,action){if(button.disabled||!state||!state.started||state.paused||state.map)return;event.preventDefault();holds.set(event.pointerId,{action,button});button.setPointerCapture(event.pointerId);button.classList.add('pressed');send(action+':1');}
function enable(){enabled=true;document.body.classList.add('mobile');if(instance){$('touch-ui').hidden=false;send('touch:on');}}
function arrow(ctx,x,y,yaw,size){ctx.save();ctx.translate(x,y);ctx.rotate(yaw*Math.PI/180);ctx.fillStyle='#0a2026';ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,size*1.25,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#ffd348';ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.7,size*.75);ctx.lineTo(0,size*.35);ctx.lineTo(-size*.7,size*.75);ctx.closePath();ctx.fill();ctx.restore();}
// Keep the controls and map visible when the game goes fullscreen.
$('game').appendChild($('touch-ui'));
const shore=new Image();
shore.onload=paintMap;
shore.src='barragem.png';
function paintMap(){
 const image=mapImage;
 if(!state||!image?.naturalWidth)return;
 const s=state,full=$('touch-map-canvas'),ctx=full.getContext('2d'),w=s.worldWidth,d=s.worldDepth;
 if(s.map){
  ctx.drawImage(image,0,0,full.width,full.height);
  arrow(ctx,(s.x/w+.5)*full.width,(.5-s.z/d)*full.height,s.yaw,13);
  return;
 }
 const mini=$('touch-mini-canvas'),m=mini.getContext('2d'),range=1400,depth=range*160/228;
 const cx=Math.max(-w/2+range/2,Math.min(w/2-range/2,s.x)),cz=Math.max(-d/2+depth/2,Math.min(d/2-depth/2,s.z));
 const sx=((cx-range/2)/w+.5)*image.width,sy=(.5-(cz+depth/2)/d)*image.height;
 m.drawImage(image,sx,sy,range/w*image.width,depth/d*image.height,0,0,mini.width,mini.height);
 arrow(m,(s.x-cx+range/2)/range*mini.width,(cz+depth/2-s.z)/depth*mini.height,s.yaw,7);
}
function render(s){state=s;window.asasState=s;if(!enabled)return;$('touch-card-action').disabled=false;
 const mode=[s.started,s.paused,s.map,s.phase,s.stage].join(':');
 if(lastMode&&lastMode!==mode&&holds.size){queueMicrotask(clear);}lastMode=mode;
 $('touch-title').textContent=!s.started?'Asas & Pesca':s.guide||({Flight:'Aproxime-se para pousar',Landed:'Pouso realizado',Fishing:'Pesca na barragem',Won:'Boa pescaria!',Failed:'Nova aproximação'}[s.phase]||'Asas & Pesca');
 const text=s.message||'Reduza para 30–70 km/h, baixe flaps ≥15° e desça suavemente.';
 $('touch-message').textContent=text.replaceAll('pressione Espaço','toque em Pescar').replaceAll('Pressione Espaço','Toque em Fisgar').replaceAll('Segure Espaço','Segure Recolher').replaceAll('Solte Espaço','Solte Recolher').replaceAll('R para reiniciar','Toque em ↻ para reiniciar');
 const hud=$('touch-stats');
 hud.hidden=!s.started||s.paused||s.map||!['Flight','Landed'].includes(s.phase);
 if(!hud.hidden){
  if(!hud.firstElementChild)hud.innerHTML='<div><b id="air-speed"></b> km/h</div><div>ALT <b id="air-alt"></b> m</div><div>Pot. <b id="air-power"></b><i></i></div><div>Flaps <b id="air-flaps"></b><i></i></div>';
  $('air-speed').textContent=Math.round(s.speed);
  $('air-alt').textContent=Math.round(s.altitude);
  $('air-power').textContent=Math.round(s.throttle*100)+'%';
  $('air-flaps').textContent=s.flaps+'°';
  hud.style.setProperty('--power',s.throttle*100+'%');
  hud.style.setProperty('--flaps',s.flaps/30*100+'%');
 }
 $('touch-pause').textContent=s.paused?'Continuar':'Pausa';
 for(const id of ['touch-map','touch-pause','touch-restart'])$(id).disabled=!s.started;
 $('touch-minimap').hidden=!s.started||s.map;
 $('touch-flight').hidden=!s.started||s.paused||s.map||!['Flight','Landed'].includes(s.phase);
 $('touch-flight').classList.toggle('taxiing',s.phase==='Landed');
 $('touch-map-modal').hidden=!s.map;
 const card=!s.started||s.paused||s.phase==='Failed';
 $('touch-card').hidden=!card||s.map;
 $('touch-card').classList.toggle('failed',s.started&&!s.paused&&s.phase==='Failed');
 $('touch-card-title').textContent=!s.started?'Asas & Pesca':s.paused?'Diário de bordo':'Nova aproximação';
 $('touch-card-text').textContent=!s.started?'Pilote o hidroavião, pouse no reservatório e pesque. Você pode segurar dois botões ao mesmo tempo.':s.paused?(s.logbook||'Jogo pausado'):text.replaceAll('R para reiniciar','Toque abaixo para reiniciar');
 cardAction=s.paused?'pause':'start';$('touch-card-action').textContent=s.paused?'Continuar':s.started?'Voar novamente':'Começar voo';
 const fishing=s.started&&!s.paused&&!s.map&&(s.phase==='Landed'||s.phase==='Fishing');
 $('touch-fishing').hidden=!fishing;
 const button=$('touch-fish-action');button.disabled=s.phase==='Landed'?s.speed>3:s.stage==='Waiting';
 button.textContent=s.phase==='Landed'?(s.speed>3?'Aguarde parar…':'Lançar linha'):s.stage==='Waiting'?'Espere a boia…':s.stage==='Bite'?'FISGAR!':'Segure para recolher';
 $('touch-tension').hidden=s.stage!=='Fighting'||s.phase!=='Fishing';
 $('touch-tension-fill').style.width=Math.max(0,Math.min(100,s.tension*100))+'%';
 $('touch-progress').textContent=Math.round(s.progress*100)+'% recolhido';
 const won=s.started&&!s.paused&&!s.map&&s.phase==='Won';$('touch-results').hidden=!won;
 $('touch-decision').textContent=s.decision||'Escolha guardar ou soltar o peixe.';
 $('touch-keep').hidden=$('touch-release').hidden=!!s.decision;
 $('touch-photo').disabled=!s.photoReady;$('touch-photo').textContent=s.photoReady?'Tirar foto':'Levantando peixe…';
 paintMap();
}
function media(kind,base64){if(kind==='map'){mapImage=new Image();mapImage.onload=paintMap;mapImage.src='data:image/png;base64,'+base64;}else if(kind==='photo'){queueMicrotask(clear);$('touch-photo-image').src='data:image/png;base64,'+base64;$('touch-photo-download').href=$('touch-photo-image').src;$('touch-photo-modal').hidden=false;}}
async function fullscreen(){try{if($('game').requestFullscreen)await $('game').requestFullscreen();if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape');}catch(e){/* Full viewport remains usable without fullscreen support. */}}
for(const button of document.querySelectorAll('[data-hold]')){button.addEventListener('pointerdown',e=>press(e,button,button.dataset.hold));button.addEventListener('pointerup',e=>release(e.pointerId));button.addEventListener('pointercancel',e=>release(e.pointerId));button.addEventListener('lostpointercapture',e=>release(e.pointerId));}
for(const button of document.querySelectorAll('[data-command]'))button.addEventListener('click',()=>{clear();send(button.dataset.command);});
const fish=$('touch-fish-action');fish.addEventListener('pointerdown',e=>{if(state&&state.stage==='Fighting')press(e,fish,'reel');});fish.addEventListener('click',()=>{if(state&&state.stage!=='Fighting')send('cast');});fish.addEventListener('pointerup',e=>release(e.pointerId));fish.addEventListener('pointercancel',e=>release(e.pointerId));fish.addEventListener('lostpointercapture',e=>release(e.pointerId));
window.addEventListener('pointerup',e=>release(e.pointerId));window.addEventListener('pointercancel',e=>release(e.pointerId));
function background(){if(!enabled)return;clear();if(state&&state.started&&!state.paused&&!state.map&&(state.phase==='Flight'||state.phase==='Fishing'))send('pause');}
window.addEventListener('blur',background);document.addEventListener('visibilitychange',()=>{if(document.hidden)background();});
$('touch-card-action').addEventListener('click',()=>send(cardAction));$('touch-fullscreen').addEventListener('click',fullscreen);
$('touch-photo-close').addEventListener('click',()=>{$('touch-photo-modal').hidden=true;send('photo:close');});
$('touch-ui').addEventListener('contextmenu',e=>e.preventDefault());
window.AsasMobile={get enabled(){return enabled;},enable,send,render,media,fullscreen,ready(value){instance=value;if(enabled){$('touch-ui').hidden=false;send('touch:on');}}};
if(new URLSearchParams(location.search).get('touch')==='1'||navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches)enable();
})();
