// Breath-driven wordless lead and double-tracked responses. The asymmetric
// opening/closing pulse excites four moving resonances. Phrases are started
// from their true onset, with reproducible flutter and per-cycle jitter.
import {lead, backing, air} from './voice-score.js';
const TAU=2*Math.PI;
// First three resonances in Hz and relative upper-formant strength.
const VOWEL={
  a:[717,1225,2480,.55], o:[494,925,2330,.37], e:[567,1710,2430,.50],
  i:[388,1930,2710,.50], u:[386,835,2200,.29], m:[295,1140,2180,.11]
};
function smooth(u) { return u<=0 ? 0 : u>=1 ? 1 : u*u*(3-2*u); }
function sing(out,ctx,note,seed,choir,side,response=false,center=false){
  const [start,points]=note, sr=ctx.rate;
  const base=Math.round(sr*(start*.01+(choir ? .018*side : 0)))-Math.round(sr*ctx.start);
  const size=Math.round(sr*points.at(-1)[0]*.01);
  if (base>=out.length || base+size<=0) return;
  const tone=(response ? 1.075 : choir ? 1.027 : .97)+side*.034+.028*Math.sin(seed*3.3);
  const velocity=choir ? (center ? .112 : response ? .160 : .134) : .207;
  // The harmony sits under the tune. Sustain its pitch while the accented
  // mouth resonance and upper partials recede, as in a closed-mouth hum.
  let a=VOWEL[points[0][3]],b=a,transition=0,index=0;
  let rng=seed|0, ph=seed*.22%1, lp=0, lp2=0;
  let n1=0,n2=0,n3=0,n4=0;
  const a1=Math.exp(-Math.PI*161/sr);
  const a2=Math.exp(-Math.PI*207/sr);
  const a3=Math.exp(-Math.PI*182/sr);
  const a4=Math.exp(-Math.PI*269/sr);
  const step=Math.round(sr*.0035);
  let gain=0,x1=0,x2=0,x3=0,x4=0,r1=0,r2=0,r3=0,r4=0;
  let jitter=0, shimmer=0, turbulent=0;
  let last=0;
  // Interpolate control points and move the resonators smoothly between them.
  for(let s=0;s<size;s+=step) {
    const t=Math.min((s+step)/sr,points.at(-1)[0]*.01);
    while(index<points.length-2 && points[index+1][0] <= t*100) {
      const next=points[++index];
      if(next[3]) {a=b;b=VOWEL[next[3]];transition=t;}
    }
    const left=points[index], right=points[index+1];
    const k=(t*100-left[0])/(right[0]-left[0]);
    const intensity=(left[2]+k*(right[2]-left[2]))*.01;
    const p=left[1]+k*(right[1]-left[1])+side*.078
      +.031*Math.sin(TAU*2.42*t+seed*.53)
      +.059*smooth((t-.32)*2.5)*Math.sin(TAU*5.47*t+seed*.4);
    // Pitch is transcribed in absolute A440 MIDI, so apply no further tuning.
    const f=440*2**((p-69)/12), dph=f/sr;
    const r=smooth((t-transition)/.123);
    const onset=smooth(t/.05),relax=.88+.17*smooth(intensity)
      +.013*Math.sin(23*t+seed)+.009*Math.sin(61*t+seed*.04);
    const formantFade=smooth((t-.075)/.24);
    const roundness=choir ? .57+.19*formantFade : .14+.31*formantFade;
    const here=(i)=>{
      const value=a[i]+(b[i]-a[i])*r;
      return value+([520,1230,2450,.28][i]-value)*roundness;
    };
    const f1=(here(0)*(.78+.22*onset)*relax)*tone, f2=(1180+(here(1)-1180)*(.72+.28*onset))*tone, f3=here(2)*tone;
    const colour=here(3)*(.49+.51*onset)*relax*(response ? 1.13 : .92);
    const open=.414+.026*Math.sin(21*t+seed)+.014*Math.sin(6*t);
    const shut=.194-.047*intensity+.012*Math.sin(16*t+seed);
    const breath=.85-.35*intensity+1.15*(1-onset)+.08*Math.sin(35*t+seed);
    const w1=TAU*f1/sr,w2=TAU*f2/sr,w3=TAU*f3/sr,w4=TAU*3400*tone/sr;
    const t1=2*a1*Math.cos(w1), t2=2*a2*Math.cos(w2),t3=2*a3*Math.cos(w3), t4=2*a4*Math.cos(w4);
    const dt1=(t1-r1)/step, dt2=(t2-r2)/step, dt3=(t3-r3)/step,dt4=(t4-r4)/step;
    const amp1=Math.sin(w1)*(1-a1)*(choir?1.64:1.83);
    const amp2=Math.sin(w2)*(1-a2)*2;
    const amp3=Math.sin(w3)*(1-a3)*2;
    const amp4=Math.sin(w4)*(1-a4)*2;

    const target=velocity*intensity*(1+.038*Math.sin(t*18+seed));
    const dg=(target-gain)*(target>gain?.57:.38)/step;
    const end=Math.min(size,s+step);
    for(let i=s;i<end;++i) {
      ph+=dph*(1+jitter);
      rng=(Math.imul(1664525,rng)+1013904223)|0;
      const white=rng/2147483648;
      const rose=lp+=.52*(white-lp);
      lp2+=.13*(lp-lp2);
      if(ph>1){ph--; jitter=.013*white;shimmer=.051*white;}
      const fund=Math.sin(ph*TAU);
      const v = ph < open ? .69*Math.sin(ph*Math.PI/open)
        : ph < open+shut ? -(.69*open/shut)*Math.sin((ph-open)*Math.PI/shut) : 0;
      const air=(rose-lp2)*breath*(1+.58*fund);
      turbulent+=.036*(white-turbulent);
      const source=v*(1+shimmer+.24*turbulent)+air*.56;
      // Excite the upper resonances with the derivative of the pulse.
      const fnt=source-last;
      last=source;
      const m1=(r1+=dt1)*x1-a1*a1*n1+source;
      const m2=(r2+=dt2)*x2-a2*a2*n2+fnt;
      const m3=(r3+=dt3)*x3-a3*a3*n3+fnt;
      const m4=(r4+=dt4)*x4-a4*a4*n4+fnt;
      n1=x1;x1=m1; n2=x2;x2=m2; n3=x3;x3=m3; n4=x4;x4=m4;
      const mouth=amp1*x1*.94+colour*(amp2*x2*6.9-amp3*x3*6.1+amp4*x4*4.3)*sr/24000;
      const core=fund*(choir?.645:.67)+.052*v+.083*Math.sin(ph*2*TAU+.21);
      const ring=(choir?.54:.79)*(1-(choir?.44:.30)*formantFade);
      const x=(core+mouth*ring+air*(choir?.32:.21))*(1-.09*formantFade);
      const vout=(gain+=dg)*x;
      if(base+i>=0 && base+i<out.length) out[base+i]+=vout;
    }
  }
}

// Breath and mouth-release articulation. A short band of filtered turbulence
// precedes or follows the sustained resonances, with separate shape controls.
function breathe(out,ctx,event) {
  const [on,duration,level,bright]=event;
  const sr=ctx.rate;
  const start=Math.round(sr*on*.01)-Math.round(sr*ctx.start);
  const count=Math.round(sr*duration*.01);
  if(start>=out.length || start+count<=0)return;
  let seed=(on*104729)|0, lo=0,hi=0,prev=0,prev2=0;
  const low=1-Math.exp(-TAU*(bright?2950:1400)/sr);
  const high=1-Math.exp(-TAU*(bright?9300:6500)/sr);
  const freq=(bright?5950:3150)*(1+.106*Math.sin(seed));
  const r=Math.exp(-Math.PI*(bright?2450:1580)/sr);
  const a=2*r*Math.cos(TAU*freq/sr);
  const intensity=(bright ? .000205 : .00047)*level;
  for(let j=0;j<count;j++){
    seed=(Math.imul(1664525,seed)+1013904223)|0;
    const w=seed/2147483648;
    lo+=low*(w-lo);
    hi+=high*(w-hi);
    const white=hi-lo;
    const resonant=a*prev-r*r*prev2+(1-r)*white;
    prev2=prev;prev=resonant;
    const u=j/count;
    const shape=smooth(3.55*u)*smooth(1.72*(1-u));
    if(start+j>=0 && start+j<out.length)out[start+j]+=intensity*shape*(white+.8*resonant);
  }
}
export function render(id,ctx){
  const choir=id==='choir';
  const pre=Math.round(ctx.rate*.55);
  const block={...ctx,start:ctx.start-pre/ctx.rate};
  const left=new Float32Array(ctx.length+pre), right=choir?new Float32Array(ctx.length+pre):left;
  const notes=choir?backing:lead;
  const anchor=choir ? new Float32Array(left.length) : null;
  for (let i=0;i<notes.length;i++){
    const note=notes[i];
    if (!choir) {
      sing(left,block,note,119*i+107,false,0);
      continue;
    }
    // Bright call-and-response parts are offset and supported in the centre.
    // Keep the wordless replies audible after a phone folds stereo to mono.
    const response=note[1].some(point=>point[2]>68);
    sing(left,block,note,119*i+107,true,-1,response);
    sing(right,block,note,53*i+17,true,1,response);
    if(response) sing(anchor,block,note,73*i+43,true,0,true,true);
  }
  if (!choir) for(const gesture of air) breathe(left,block,gesture);
  // A soft doubling voice and diffuse early reflections.
  return [left,right].map((dry,c)=>{
    const out=new Float32Array(ctx.length);
    const src=c?left:right;
    const absolute=Math.round(ctx.rate*ctx.start);
    const dp=TAU*(.813+c*.23)/ctx.rate;
    for(let i=0;i<out.length;++i){
      const lag=(.016+c*.011+.0016*Math.sin((absolute+i)*dp))*ctx.rate, j=lag|0;
      const k=i+pre;
      out[i]=dry[k]+.239*(src[k-j]+(src[k-j-1]-src[k-j])*(lag-j));
      if (anchor) out[i]+=anchor[k]*(c ? 1.14 : .81);
    }
    for(let j=0;j<18;++j){
      const delay=.031+.022*j+.013*Math.sin(j*611+c*71);
      const offset=pre-Math.round(delay*ctx.rate);
      const level=.092*Math.exp(-delay*5.5)*(j%3===0?-1:1);
      const source=(j&1)?dry:src;
      for(let i=0;i<out.length;++i) out[i]+=level*source[i+offset];
    }
    return out;
  });
}
