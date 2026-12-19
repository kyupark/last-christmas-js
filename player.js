import {tracks,ids,master,measure,RATE,CHUNK,MASTER} from './mix.js';
import {slices,song,showcase,sourceAt,cue,trimFor} from './program.js';
// iPhone and iPad silence Web Audio while the ring/silent switch is set to silent, unless the page asks for a
// playback session. Call from a user gesture. Systems without the Audio Session API get a looping silent clip.
let silentLoop;
function playbackSession(){
  const nav=globalThis.navigator;
  if(!nav)return;
  if(nav.audioSession){try{nav.audioSession.type='playback'}catch{}return}
  const apple=/iP(hone|ad|od)/.test(nav.userAgent)||nav.platform==='MacIntel'&&nav.maxTouchPoints>1;
  if(!apple||silentLoop||!globalThis.document)return;
  silentLoop=document.createElement('audio');
  silentLoop.src='data:audio/mpeg;base64,//sQxAADwAABpAAAACAAADSAAAAETEFNRTQuMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjBVVVX/+xLEKYPAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjBVVVX/+xDEU4PAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMFVVVf/7EsR9A8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMFVVVf/7EMSnA8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4wVVVV//sSxNCDwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4wVVVV//sQxNYDwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjBVVVX/+xLE1YPAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xDE1gPAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EsTVg8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EMTWA8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sSxNWDwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQxNYDwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=';
  silentLoop.loop=true;silentLoop.setAttribute('playsinline','');
  silentLoop.play().catch(()=>{silentLoop=undefined});
}

export class Parts {
  constructor(){
    this.cache=new Map();
    this.pending=new Map();
    this.queue=[];
    this.workers=Array.from({length:Math.min(3,Math.max(1,(navigator.hardwareConcurrency||4)-1))},()=>{
      const w=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
      w.onmessage=({data})=>this.done(w,data);
      w.onerror=ev=>this.done(w,{error:ev.message||'The synth worker could not start.',index:w.key});
      return w;
    });
  }
  done(w,row){
    const d=this.pending.get(row.index);
    w.key=undefined;
    if(d) {
      this.pending.delete(row.index);
      if(row.error)d.reject(Error(row.error));
      else {
        this.cache.set(row.index,row);
        while(this.cache.size>10) this.cache.delete(this.cache.keys().next().value);
        d.resolve(row);
      }
    }
    this.dispatch();
  }
  dispatch(){
    for(const w of this.workers) {
      if(!this.queue.length) break;
      if(w.key!==undefined) continue;
      w.key=this.queue.shift();
      w.postMessage(w.key);
    }
  }
  get(index,urgent=false){
    if(this.cache.has(index)){
      const row=this.cache.get(index);
      this.cache.delete(index);this.cache.set(index,row);
      return Promise.resolve(row);
    }
    if(!this.pending.has(index)) {
      let resolve,reject;
      const promise=new Promise((ok,bad)=>{resolve=ok;reject=bad});
      this.pending.set(index,{promise,resolve,reject});
      if(urgent)this.queue.unshift(index);else this.queue.push(index);
      this.dispatch();
    }
    return this.pending.get(index).promise;
  }
  levels(t){
    const index=Math.floor(t/CHUNK), block=this.cache.get(index), values={};
    const local=Math.round((t-index*CHUNK)*RATE);
    for(const {id,meter} of tracks) {
      const rms=block?measure(block.parts[id],local):0;
      values[id]=Math.min(1,Math.pow(rms/meter,.81));
    }
    return values;
  }
}

function glide(param,value,time){
  param.cancelScheduledValues(time);
  param.setTargetAtTime(value,time,.008);
}
export class Rack {
  constructor(ctx,volume=1) {
    this.ctx=ctx;
    const sum=ctx.createGain();sum.gain.value=MASTER;
    this.channels=Object.fromEntries(ids.map(id=>{
      const g=ctx.createGain();g.connect(sum);return [id,g];
    }));
    const soft=ctx.createWaveShaper();
    // Wide input domain by attenuating before operating on [-1,1].
    const trim=ctx.createGain();trim.gain.value=.36;
    soft.curve=Float32Array.from({length:8193},(_,i)=>master((i/4096-1)/.36));
    sum.connect(trim).connect(soft);
    this.out=ctx.createGain();this.out.gain.value=volume;
    soft.connect(this.out);
    this.out.connect(ctx.destination);
    this.sources=new Set();
  }
  assign(mask,instant=false){
    for(const id of ids) {
      const param=this.channels[id].gain;
      if(instant) param.value=mask[id]?1:0;
      else glide(param,mask[id]?1:0,this.ctx.currentTime);
    }
  }
  stop(){
    for(const s of this.sources){try{s.stop()}catch{}}
    this.sources.clear();
    this.out.disconnect();
  }
  source(buffer,node,time,offset,dur){
    const s=this.ctx.createBufferSource();s.buffer=buffer;
    s.connect(node);
    this.sources.add(s);
    s.onended=()=>{s.disconnect();this.sources.delete(s)};
    s.start(time,offset,dur);
  }
  schedule(row,s,list,clock,offset,now=0){
    const {item,i}=s;
    const begin=Math.max(s.at,offset,now-clock),end=s.until;
    if(end-begin<=.00001)return;
    const hasPrev=i>0 && Math.abs(list[i-1].to-item.from)<.00001;
    const hasNext=i<list.length-1 && Math.abs(item.to-list[i+1].from)<.00001;
    for(const id of item.active){
      const pcm=row.parts[id], b=this.ctx.createBuffer(pcm.length,row.length,RATE);
      pcm.forEach((v,i)=>b.copyToChannel(v,i));
      const bus=this.ctx.createGain(),g=bus.gain;
      const a=clock+begin,z=clock+end,n=Math.min(.008,(z-a)/3);
      const fadeIn=(begin===offset)||(s.head&&!(hasPrev&&list[i-1].active.includes(id)));
      const fadeOut=s.tail&&!(hasNext&&list[i+1].active.includes(id));
      const trim=trimFor(item,id);
      const from=fadeIn?0:s.head&&list[i-1]?trimFor(list[i-1],id):trim;
      g.setValueAtTime(from,a);
      g.linearRampToValueAtTime(trim,a+n);
      if(fadeOut){
        const len=list===showcase&&i===list.length-1?Math.min(.74,(z-a)*.91):n;
        g.setValueAtTime(trim,z-len);g.linearRampToValueAtTime(0,z);
      }
      bus.connect(this.channels[id]);
      this.source(b,bus,a,s.offset+begin-s.at,end-begin);
    }
  }
}

export class Transport {
  constructor(update,fail){
    this.parts=new Parts();
    this.update=update;this.fail=fail;
    this.volume=.85;this.mute=new Set();this.solo=new Set();
    this.serial=0;this.state='paused';this.offset=0;this.list=song;this.guideEnded=false;
    this.parts.get(0).catch(fail);
  }
  get playing(){return this.state==='playing'}
  get busy(){return this.state==='loading'}
  get duration(){return this.list.at(-1).until}
  get guide(){return this.list===showcase}
  get time(){return this.playing?Math.min(this.duration,Math.max(this.offset,this.ctx.currentTime-this.clock)):this.offset}
  mask(t=this.time){
    const live=cue(this.list,t).active;
    return Object.fromEntries(ids.map(id=>[id,live.includes(id)&&!this.mute.has(id)&&(!this.solo.size||this.solo.has(id))]));
  }
  manual(){
    const map=Object.fromEntries(ids.map(id=>[id,!this.mute.has(id)&&(!this.solo.size||this.solo.has(id))]));
    this.rack?.assign(map);this.update();
    return map;
  }
  setVolume(v){this.volume=v;if(this.rack)glide(this.rack.out.gain,v,this.ctx.currentTime)}
  toggle(id,kind) {
    if(this.guide)this.switchMode(false,true);
    const set=kind==='mute'?this.mute:this.solo;
    if(set.has(id))set.delete(id);
    else {
      set.add(id);
      if(kind==='solo')this.mute.delete(id);
      else this.solo.delete(id);
    }
    this.manual();
  }
  clear(){this.mute.clear();this.solo.clear();this.manual()}
  switchMode(on,stay=false){
    const pos=stay?sourceAt(this.list,this.time):0,resume=this.playing||this.busy||(!on&&!stay&&this.guideEnded);
    this.halt();this.list=on?showcase:song;
    this.offset=pos;this.clear();
    if(resume||on)this.play();
  }
  async resume(){
    playbackSession();
    if(!this.ctx)this.ctx=new AudioContext({sampleRate:RATE,latencyHint:'interactive'});
    if(this.ctx.state!=='running')await this.ctx.resume();
    return this.ctx;
  }
  halt(){
    this.offset=this.time;
    this.serial++;clearInterval(this.timer);
    this.state='paused';this.guideEnded=false;this.rack?.stop();this.rack=null;
  }
  pause(){this.halt();this.update()}
  stop(){this.halt();this.offset=0;this.update()}
  seek(t){
    const resume=this.playing||this.busy;
    this.halt();this.offset=Math.max(0,Math.min(this.duration,t));this.update();
    if(resume)this.play();
    else if(this.offset<this.duration)this.parts.get(Math.floor(sourceAt(this.list,this.offset)/CHUNK),true).catch(this.fail);
  }
  async play(){
    if(this.playing||this.busy)return;
    const serial=++this.serial;
    if(this.offset>=this.duration-.02)this.offset=0;
    this.state='loading';this.guideEnded=false;this.update();
    try{
      const ctx=await this.resume();
      const playhead=this.offset;
      const chunks=slices(this.list).filter(v=>v.until>playhead);
      const first=chunks.filter(v=>v.at<playhead+2.5);
      await Promise.all(first.map(s=>this.parts.get(s.block,true)));
      if(serial!==this.serial)return;
      const rack=this.rack=new Rack(ctx,this.volume);
      rack.assign(this.manual(),true);
      const clock=this.clock=ctx.currentTime+.08-playhead;
      let k=0;
      this.state='playing';
      const pump=()=>{
        if(serial!==this.serial)return;
        const t=this.time;
        if(t>=this.duration){const finished=this.guide;this.stop();this.guideEnded=finished;this.update();return}
        while(k<chunks.length&&chunks[k].at<t+9) {
          const s=chunks[k++];
          this.parts.get(s.block).then(row=>{
            if(serial!==this.serial)return;
            if(s.at>=playhead && clock+s.at<ctx.currentTime-.03){
              this.underruns=(this.underruns||0)+1;
              this.seek(t);
              return;
            }
            rack.schedule(row,s,this.list,clock,playhead,ctx.currentTime);
          }).catch(err=>{if(serial===this.serial){this.pause();this.fail(err)}});
        }
      };
      pump();this.timer=setInterval(pump,200);this.update();
    } catch(err){if(serial===this.serial){this.pause();this.fail(err)}}
  }
}
