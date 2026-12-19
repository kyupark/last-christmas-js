import {createWinter} from './winter.js';
import {beat} from './clock.js';
import {tracks,ids} from './mix.js';
import {cue,sourceAt,chapters,showcase,song,trimFor} from './program.js';
import {Transport} from './player.js';

const $=id=>document.getElementById(id);
const pressing=(el,value)=>el.setAttribute('aria-pressed',String(value));
const icons={
  kick:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M7 19l-3 3m13-3 3 3M12 14v7M10 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0',
  snare:'M3 9h18v10H3zM3 9l5 10 4-10 4 10 5-10M3 2l10 5m7-5-8 5',
  hats:'M12 3v18M3 9q9-6 18 0zM3 12h18l-9 2zM7 21l5-4 5 4',
  bells:'M5 12a7 7 0 1 1 14 0l3 5H2zM9 19a3 3 0 0 0 6 0M10 5V3a2 2 0 0 1 4 0v2M8 11q0-2 2-3',
  bass:'M3 15c0-7 4-7 6-5l8-7m0 0 4 4-8 7c2 3 1 7-4 7-4 0-6-2-6-6M8 16l12-12M7 15l2 2',
  keys:'M2 5h20v14H2zM7 19v-6m5 6v-6m5 6v-6M6 5v8h2V5M11 5v8h2V5M16 5v8h2V5',
  pad:'M2 8q5-6 10-1t10-2M2 13q5-6 10-1t10-2M2 18q5-6 10-1t10-2',
  hook:'M3 5h18M6 5v13m4-13v16m4-16v10m4-10v7M3 16l17-6M5 18h2m2 3h2m2-6h2m2-3h2',
  voice:'M8 6a4 4 0 1 1 8 0v5a4 4 0 0 1-8 0zM5 10q0 8 7 8t7-8M12 18v4M9 22h6',
  choir:'M9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0M5 21q1-5 7-5t7 5M6 11Q1 10 3 6t6 0M3 18q-2-5 3-5m12-2q5-1 3-5t-6 0m6 12q2-5-3-5'
};
let notification;
function notify(msg,msec=4400){
  clearTimeout(notification);
  $('notice').textContent=msg;$('notice').hidden=false;
  notification=setTimeout(()=>{$('notice').hidden=true},msec);
}
function fail(err){console.error(err);notify(err.message||err)}
const rows=tracks.map(({name,id})=>{
  const row=document.createElement('div');row.className='track';row.dataset.id=id;
  row.innerHTML='<span class="glyph"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg></span>'+
    '<span class="part">'+name+'</span><span class="meter" aria-hidden="true">'+('<i></i>'.repeat(11))+'</span>';
  const buttons={};
  for(const [kind,key] of [['mute','M'],['solo','S']]){
    const b=document.createElement('button');
    b.className='unit '+kind;
    b.textContent=key;b.title=(kind==='mute'?'Mute ':'Solo ')+name;
    b.setAttribute('aria-label',b.title);pressing(b,false);
    b.onclick=()=>player.toggle(id,kind);
    row.append(b);buttons[kind]=b;
  }
  $('tracks').append(row);
  return {id,row,buttons,leds:[...row.querySelectorAll('i')],prev:-1};
});
const player=new Transport(refresh,fail);
const draw=createWinter($('village'));
let key='',chipKey='',nextFrame,rendering=false,previousClock=-1,previousState='';
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
// Verified active ranges (s) in the full song (gaps > 2.5 s) so silent soloed parts explain when they play.
const partRanges={
  kick:[[0.4,262]],snare:[[1,261.5]],hats:[[0.4,262]],
  bells:[[54.3,77.5],[144.3,167.8],[180,262]],
  bass:[[0.4,262]],keys:[[0.4,262]],pad:[[18.3,262.3]],
  hook:[[36.4,74.3],[115.8,119.5],[126.3,127.8],[130.8,136.8],[139.8,195],[205.8,209.5],[216,217.5],[220.5,226.5],[229.5,262]],
  voice:[[4.5,53.3],[72.3,150],[159.8,259.5]],
  choir:[[36.2,54.3],[108.3,144],[198,243.5],[247.3,252.8]]
};
function silentNote(soloIds,t){
  let inNow=false,first=true,nextAt=Infinity;
  for(const id of soloIds){
    const ranges=partRanges[id]||[];
    if(ranges.some(([a,b])=>t>=a-.4&&t<=b+.4)){inNow=true;break}
    if(ranges.length&&t>ranges[0][0])first=false;
    const next=ranges.find(([a])=>a>t);
    if(next&&next[0]<nextAt)nextAt=next[0];
  }
  if(inNow)return '';
  const many=soloIds.length>1;
  if(Number.isFinite(nextAt))return (many?(first?'first sound at ':'next sound at '):(first?'enters at ':'next at '))+clock(nextAt);
  return 'done for this song';
}
const guideChapters=showcase.filter(c=>c.chapter).map(c=>({time:c.at,name:c.chapter}));
function partsList(){return player.guide?guideChapters:chapters}
function markers(){
  chipKey='';$('marks').replaceChildren();$('ticks').replaceChildren();
  const list=partsList();
  for(const [i,c] of list.entries()){
    const x=100*c.time/player.duration;
    if(i){
      const tick=document.createElement('i');tick.style.left=x+'%';
      $('ticks').append(tick);
    }
    const btn=document.createElement('button');
    btn.textContent=c.name;btn.title=c.name+' · '+clock(c.time);btn.dataset.loc=i;
    btn.style.left=x+'%';btn.style.width=((list[i+1]?.time??player.duration)-c.time)*100/player.duration+'%';
    btn.onclick=()=>player.seek(c.time);
    $('marks').append(btn);
  }
}
function visual(t,live) {
  const guide=player.guide, src=sourceAt(player.list,t);
  const c=cue(player.list,t),active=player.mask(t),list=partsList();
  const index=list.findLastIndex(v=>v.time<=t+.0001);
  const levels=player.parts.levels(src);
  // A fast attack and short, deterministic peak hold keep transients legible.
  if(live){
    for(const ago of [.075,.17,.275]){
      if(t-c.at<ago)continue;
      const past=player.parts.levels(src-ago);
      for(const id of ids)levels[id]=Math.max(levels[id],past[id]*(1-ago*2.68));
    }
    // Follow the same master release as the last scheduled Web Audio bus.
    // The display closes below -18 dB of the coda's initial level.
    const tail=guide&&c===showcase.at(-1)?Math.min(1,Math.max(0,(c.until-t)/.74)):1;
    const displayGain=Math.max(0,(tail-.13)/.87);
    for(const id of ids)levels[id]=Math.min(1,levels[id]*trimFor(c,id)**.81)*displayGain;
  }
  const solo=player.solo.size,endedGuide=guide&&player.guideEnded&&!live;
  const note=!guide&&solo>0?silentNote([...player.solo],t):'';
  const identity=[index,c.at,guide,live,endedGuide,note,[...player.mute].join(),[...player.solo].join()].join('|');
  if(key!==identity) {
    key=identity;
    $('mode').textContent=guide?(c.active.length===ids.length?'FULL MIX':c.active.length===1?'SOLO':c.active.length+' PARTS')
      :solo?solo+' SOLO':player.mute.size?player.mute.size+' MUTED':'FULL MIX';
    $('tag').hidden=!(guide||solo>0);
    $('tagtext').textContent=guide?c.label:tracks.filter(v=>active[v.id]).map(v=>v.name).join(' + ');
    if(!guide&&solo>3)$('tagtext').textContent=solo+' parts soloed';
    if(note)$('tagtext').textContent=solo>1?solo+' parts · '+note:$('tagtext').textContent+' · '+note;
    $('tag').classList.toggle('opening',guide&&c===showcase[0]&&!endedGuide);
    const soloIndex=guide&&c.active.length===1?showcase.indexOf(c):0;
    $('where').textContent=endedGuide?'Done':soloIndex?'Solo · '+c.label:(list[index]?.name||'Intro');
    if(guide){
      const chorus=c===showcase.at(-3)||c===showcase.at(-2);
      $('studio').dataset.cue=endedGuide?'done':soloIndex?'solo':chorus?'chorus':c===showcase[0]?'intro':c===showcase.at(-1)?'outro':'build';
      $('mode').textContent=endedGuide?'DONE':chorus?'CHORUS':soloIndex?'SOLO':c===showcase[0]?'INTRO':c===showcase.at(-1)?'ENDING':'BUILD';
      $('tagtext').textContent=endedGuide?'Mix complete · press Full song':soloIndex?(c.active[0]==='bells'?'Only the sleigh bells':c.label+' solo'):c.label;
    }
    for(const el of $('marks').children)el.classList.toggle('on',Number(el.dataset.loc)===index);
    const strip=$('marks'),chip=strip.children[index],spot=guide+'|'+index;
    if(chip&&spot!==chipKey){chipKey=spot;if(strip.scrollWidth>strip.clientWidth+1)strip.scrollTo({left:chip.offsetLeft-(strip.clientWidth-chip.offsetWidth)/2,behavior:'smooth'})}
    for(const {id,row,buttons} of rows){
      row.classList.toggle('off',!active[id]);
      const focus=guide?c.active.length<ids.length&&active[id]:player.solo.has(id);
      row.classList.toggle('focus',focus);
      pressing(buttons.solo,focus);pressing(buttons.mute,player.mute.has(id));
    }
  }
  for (const row of rows){
    const {id,leds}=row;
    if(!active[id]||!live)levels[id]=0;
    const n=Math.round(levels[id]*leds.length);
    row.row.classList.toggle('sounding',n>0);
    if(n!==row.prev) {
      for(let i=0;i<leds.length;i++)leds[i].classList.toggle('on',i<n);
      row.prev=n;
    }
  }
  $('studio').style.setProperty('--position',(100*t/player.duration)+'%');
  $('elapsed').textContent=clock(t);$('seek').value=t;
  $('progress').style.width=(100*t/player.duration).toFixed(3)+'%';
  // A shallow push on the drum hits, a wide view for the pads, and a
  // close look at the tiny top strand for the chimes. No extra camera in stills.
  const part=guide&&c.active.length===1?c.active[0]:'';
  const shot=rendering&&!document.body.dataset.still?{
    bass:[1.30,50,75],kick:[1.43,50,82],keys:[1.12,64,60],snare:[1.30,50,73],
    pad:[1.02,42,50],hats:[1.60,50,26],hook:[2.05,50,20],choir:[1.40,50,17]
  }[part]:null;
  const viewport=$('village');
  if(shot){
    const [z,x,y]=shot,u=(t-c.at)/(c.until-c.at);
    viewport.style.transformOrigin=x+'% '+y+'%';
    viewport.style.transform='scale('+(z+.07*u+.032*levels[part])+')';
  }else if(!document.body.dataset.still){
    viewport.style.removeProperty('transform');viewport.style.removeProperty('transform-origin');
  }
  draw({time:t,beat:beat(src),levels,active,playing:live});
}
function frame() {
  if(rendering)return;
  if(player.playing || player.time!==previousClock || previousState!==player.state){
    previousClock=player.time;previousState=player.state;
    visual(previousClock,player.playing);
  }
  nextFrame=requestAnimationFrame(frame);
}
function refresh(){
  const live=player.playing||player.busy||rendering;
  $('triangle').toggleAttribute('hidden',live);$('pause').toggleAttribute('hidden',!live);
  $('play').setAttribute('aria-label',live?'Pause':'Play');
  $('tour').querySelector('span').textContent=player.guide?'Full song':'Build the mix';
  pressing($('tour'),player.guide);
  $('total').textContent=clock(player.duration);$('seek').max=player.duration;
  if($('marks').dataset.mode!==String(player.guide)){
    $('marks').dataset.mode=String(player.guide);
    markers();
  }
  key='';visual(player.time,live);
}
function size(){
  const canvas=$('village'),box=canvas.getBoundingClientRect();
  if(!box.width||!box.height)return;
  const scale=Math.min(2,window.devicePixelRatio||1);
  const w=Math.max(1,Math.round(box.width*scale)),h=Math.max(1,Math.round(box.height*scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  if(!rendering)refresh();
}
function togglePlay(){if(player.playing||player.busy)player.pause();else player.play()}
$('play').onclick=togglePlay;
$('stop').onclick=()=>player.stop();
$('tour').onclick=()=>player.switchMode(!player.guide);
$('clear').onclick=()=>{if(player.guide)player.switchMode(false,true);else player.clear()};
$('seek').oninput=ev=>{
  const position=Number(ev.target.value);
  if(player.playing||player.busy){player.seekAfter=true;player.pause()}
  player.guideEnded=false;player.offset=position;visual(position,false);
};
$('seek').onchange=()=>{if(player.seekAfter){player.seekAfter=false;player.play()}else player.seek(player.offset)};
let oldVol=.85;
function volume(v){
  player.setVolume(v);$('volume').value=v;
  $('volume').style.setProperty('--value',100*v+'%');
  $('waves').style.display=v?'':'none';
  $('sound').setAttribute('aria-label',v?'Mute all audio':'Restore volume');
}
$('volume').oninput=e=>volume(+e.target.value);
$('sound').onclick=()=>{if(player.volume){oldVol=player.volume;volume(0)}else volume(oldVol)};
window.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();togglePlay()}
  if(e.code==='Escape')player.stop();
  if(e.target.tagName!=='INPUT'&&['ArrowRight','ArrowLeft'].includes(e.code)){
    e.preventDefault();player.seek(player.time+(e.code==='ArrowRight'?5:-5));
  }
});
const ro=new ResizeObserver(size);ro.observe($('village'));
// After a rotation or window resize the section chips line up again with the current section.
window.addEventListener('resize',()=>{chipKey=''});
size();frame();
