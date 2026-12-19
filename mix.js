// The musician's desk. Only numbers, oscillators and noise go into this module.
import {context, duration} from './clock.js';
import {render as drums} from './patches/drums.js';
import {render as bass} from './patches/bass.js';
import {render as keys} from './patches/keys.js';
import {render as voice} from './patches/voice.js';

export const tracks = [
  // id       name             generator, trim,  space, pan,  meter
  ['kick',   'Kick',           drums,     .92,  .00,   0,     .27],
  ['snare',  'Snare',          drums,     .76,  .00,   0,     .23],
  ['hats',   'Hi-hat',         drums,     .91,  .00,  -.10,   .045],
  ['bells',  'Sleigh bells',   drums,     .94,  .00,   .08,   .053],
  ['bass',   'Synth bass',     bass,      .84,  .00,   0,     .12],
  ['keys',   'Synth keys',     keys,     1.36,  .16,  -.07,   .11],
  ['pad',    'Strings',        keys,     1.10,  .26,   .08,   .076],
  ['hook',   'Chimes',         keys,     1.14,  .16,   .04,   .10],
  ['voice',  'Synth voice',    voice,    1.04,  .14,   0,     .13],
  ['choir',  'Backing vocals', voice,    1.15,  .19,   0,     .073],
].map(([id,name,generate,gain,room,pan,meter])=>({id,name,generate,gain,room,pan,meter}));
export const ids = tracks.map(v=>v.id);
export const byId = Object.fromEntries(tracks.map(t=>[t.id,t]));
export const RATE = 44100;
export const CHUNK = 4;

export function fade(t) {
  if (t < 251) return 1;
  if (t >= duration) return 0;
  // Fitted to the record's RMS decline. The last seconds fall much faster.
  const u=t-251;
  const z=1.45*u+.34*Math.max(0,u-6)**2+2.4*Math.max(0,u-11)**2;
  return 10**(-z/20)*Math.min(1,duration-t);
}

// Short decorrelated, bandwidth-limited reflections. Render the lead-in, then
// crop it on exact sample boundaries, so rebuilding after a seek stays in phase.
const echoes = [
  [.0293,.41,.35], [.0537,.33,-.32], [.0713,-.26,.39], [.1191,.40,.32],
  [.1427,-.24,.22], [.1743,.15,.22], [.2097,.24,.19], [.2431,-.17,.21],
  [.2877,.23,.14], [.3193,.14,.17], [.3639,-.12,.12], [.4017,.12,.087],
  [.4621,.11,.07], [.4973,.061,.081], [.5601,.059,.048], [.6191,.03,.026],
];
export function makePart(id,start,length,rate=RATE){
  const {generate,room,gain,pan} = byId[id];
  const pre = room ? Math.min(Math.round(start*rate),Math.round(.65*rate)) : 0;
  const ctx = context((Math.round(start*rate)-pre)/rate, length+pre,rate);
  const raw = generate(id,ctx), stereo=Array.isArray(raw);
  const l=stereo?raw[0]:raw, r=stereo?raw[1]:raw;
  if(l.length!==ctx.length || r.length!==ctx.length) throw Error('Invalid patch length '+id);
  let L=l.subarray(pre), R=l===r?L:r.subarray(pre);
  if (room) {
    const mono = new Float32Array(ctx.length);
    let prev=0;
    for(let n=0;n<mono.length;n++) mono[n]=prev+=((l[n]+r[n])*.5-prev)*.37;
    L=l.slice(pre); R=r.slice(pre);
    for (const [tap,ga,gb] of echoes){
      const a=pre-Math.round(tap*rate),b=pre-Math.round((tap+.0083)*rate);
      const al=ga*room, ar=gb*room;
      for(let n=Math.max(0,-a);n<length;n++) L[n]+=al*mono[n+a];
      for(let n=Math.max(0,-b);n<length;n++) R[n]+=ar*mono[n+b];
    }
  }
  const gl=gain*Math.sqrt(1-pan),gr=gain*Math.sqrt(1+pan);
  if(L===R && !pan) {
    for(let i=0;i<length;i++) L[i]*=gain*fade(start+i/rate);
    return [L];
  }
  if(L===R) R=L.slice();
  for(let i=0;i<length;i++){
    const f=fade(start+i/rate);
    L[i]*=gl*f; R[i]*=gr*f;
  }
  return [L,R];
}
export function section(index,rate=RATE){
  const start=index*CHUNK;
  const length=Math.min(CHUNK*rate,Math.round((duration-start)*rate));
  const parts={};
  for(const id of ids) parts[id]=makePart(id,start,length,rate);
  return {index,start,length,rate,parts};
}
// A smooth knee avoids the squared-off peaks of hard clipping. The same curve
// is installed in Web Audio and in the analysis renderer.
export function master(v) {
  const a=Math.abs(v);
  return a<.63 ? v : Math.sign(v)*(.63+.336*Math.tanh((a-.63)/.336));
}
export const MASTER=1.04;
export function measure(part, offset, rate=RATE) {
  let energy=0, peak=0, n=0;
  const l=part[0],r=part[1]||l;
  for(let k=Math.max(0,offset-Math.floor(rate*.047));k<=Math.min(l.length-1,offset);k+=5) {
    const v=(l[k]**2+r[k]**2)*.5;
    energy+=v;
    if(v>peak)peak=v;
    n++;
  }
  return n ? Math.sqrt(energy/n)*.87+Math.sqrt(peak)*.13:0;
}
