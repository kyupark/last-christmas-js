// December studio / five-octave polyphonic keys.
// Notes are in concert MIDI units before ctx.hz applies the tape's tuning.
// Each 32-beat turn has a short low pulse and a syncopated higher answer.
// Every eighth has the inner pair. A separate brighter voice answers
// above it, sometimes a whole beat late and sometimes on the offbeat.
const lower = [[66,69], [66,69], [71,74], [67,71]];
const upper = [
  [[73,76], [71,74], [74,78]],
  [[73,76], [71,74], [74,78]],
  [[78,81], [76,79], [79,83]],
  [[74,78], [73,76], [73,76]]
];
// The same inversions are heard down an octave in the two quiet verses.
const figure = [
  '0-001-1100-1-02-',
  '0-001-1100-1-101',
  '0-001-1100-1-02-',
  '0-001-1100-1-101'
];
const accents = [1,.8,.87,.92, .94,.8,.87,.9, .96,.87,.8,.99, .81,.98,.95,.84];
// Intro velocity trims in dB, grouped by two-bar phrase. The two
// near-rests are especially clear in the isolated stereo instrument part.
const intro = [
  [1,-1,-1.5,0, 1,-1,-2,0, 1,1,-3,-1, 0,0,-1,-2],
  [0,0,-1,-1, -1,-1,0,0, 1,-1,2,-2, 0,-13,-3,-2],
  [-3,-2,-1,0, 0,-1,0,0, 0,0,1,0, 0,1,1,2],
  [2,2,-2,0, 1,1,0,0, -1,1,1,1, -17,0,-1,-1]
];
// Beat, note, gate length in beats, attack strength. Descending runs
// intentionally overlap: the upper tones ring through each landing.
const refrain = [
  [0,69,1.91,1], [2,81,1.23,.96], [3.5,69,2.24,.91],
  [6,69,.35,1], [6.5,71,.4,1.04], [7,73,.43,.97], [7.5,74,1.18,.95],
  [8,76,.86,.92], [9,74,.85,.94], [10,71,2.57,1.02],
  [14,81,.4,1], [14.5,78,.38,.93], [15,74,.45,.96], [15.5,71,.44,.98], [16,67,2.73,1],
  [22,83,.42,.9], [22.5,79,.39,.91], [23,76,.41,.94], [23.5,73,.44,.96], [24,69,2.09,.95],
  [30,55,.39,1.05], [30.5,54,.38,1], [31,52,.47,.93]
];
// Measured deviations in ms. A held note occasionally obscures the
// following attack, in which case the onset is kept close to the grid.
const leadTiming = {
  3: [-8,24,6,-10,5,2,6,8,0,6,0,4,4,14,14,-8,2,12,10,8,0,-6,-8],
  8: [-8,26,10,18,-6,12,-2,10,20,-2,8,-2,6,10,0,6,-2,0,-2,12,8,2,-6],
  13:[10,20,6,6,-4,10,6,2,8,4,4,-4,-2,-2,8,10,-4,4,8,-8],
  14:[0,-12,-12,12,-10,-8,6,0,12,10]
};
const answerTiming = {
  2: [18,16,26,14,18,6,6], 7:[14,-14,-10,-4,-4,4,6],
  12:[4,8,22,-12,8,0,-4], 13:[10,24,0,28,14,26,4], 14:[-2,-6,12]
};
// The high double is clearest in the final third. Each digit is a
// two-beat intensity, with 0 for a rest. It opens and closes between phrases.
const shimmer = ['2444442100013332','4443333213322322','3321222000000111',
                 '3442333321113211','1211211100000000'];
// The lower register answers the main vocal at the starts of selected choruses.
const answers = [
  [0,57,1.26,.94], [8,59,1.64,.92], [16,64,1.5,.88],
  [24,62,1.51,.91], [26,61,1.32,.89], [28,59,1.08,.97], [29.5,57,1.27,1]
];
const bassChimes = [[0,50,1.73,1], [8,50,1.57,.94], [16,52,1.55,.98], [24,52,1.47,.93]];
// The descending groups resolve into sustained top triads. These gates
// overlap long after the soft mallet transient has died away.
const bloom = [
  [0,81,5.92,.98], [2,93,1.46,.88], [3.5,81,2.4,.46],
  [6,81,1.54,.66], [6.5,83,1.96,.75], [7,85,1.5,.72], [7.5,86,3.85,.91],
  [8,88,2.6,.92], [9,86,2.56,.48], [10,83,2.22,1.06],
  [14,93,1.13,.7], [14.5,90,1.12,.68], [15,86,2.38,.83],
  [15.5,83,2.75,.88], [16,79,2.88,1.09],
  [22,95,1.04,.63], [22.5,91,1.14,.68], [23,88,2.39,.81],
  [23.5,85,2.61,.96], [24,81,2.6,.95]
];
// An inner pedal tone crosses the bass changes. Its companion
// lines move to a new voicing in the second half of each eight bars.
const sustained = [
  [[69,1],[66,.45],[78,.28]], [[69,1],[66,.42],[78,.31]],
  [[71,.57],[74,.62],[78,.41]], [[71,.58],[67,.67],[79,.39]]
];
const bridge = [
  [13.5,59,.34,.6], [14,61,.39,.55], [14.5,62,.39,.65],
  [15,61,.4,.62], [15.5,59,3.58,1]
];
const tau = 2*Math.PI;
const sine = new Float32Array(8193);
for (let i = 0; i < sine.length; i++) sine[i] = Math.sin(tau*i/8192);
function sin(p) {
  const x = p*8192, k = Math.floor(x), a = k & 8191;
  return sine[a] + (x-k)*(sine[a+1]-sine[a]);
}
// Build oscillators from harmonic weights. Two registers on each analog
// voice let the bright attack close into a softer, narrower sustain.
function table(weights) {
  const x = new Float32Array(2049);
  for (let j=0; j<weights.length; j++) {
    for (let i=0; i<2048; i++) x[i] += weights[j]*sin((j+1)*i/2048);
  }
  x[2048] = x[0];
  return x;
}
const glass = table([.67,-.16,.076,.23,-.36,.18]);
const string = table([1,.36,-.194,.129,-.09,.062,-.039,.021,-.015,.008]);
const choir = table([1,.047,-.014,.005]);
const warm = table([1,-.35,.16,-.078,.041,-.024,.013,-.007]);
const edge = table([0,-.48,.34,-.208,.16,-.109,.084,-.064,.045,-.03,.021,-.015]);
function osc(tab,p) {
  const x = p*2048, k = Math.floor(x), a = k & 2047;
  return tab[a] + (x-k)*(tab[a+1]-tab[a]);
}

function patch(id,ctx,left,right) {
  const {rate,sec,hz,length} = ctx;
  const offset = Math.round(ctx.start*rate);
  // Independent sample clocks keep a seek bit-identical to continuous playback.
  function poly(b,m,gate,amp,top,delay,colour,shine=0) {
    const start = Math.round((sec(b)+delay)*rate)-offset;
    const stop = sec(b+gate)-sec(b);
    const tail = b<32 ? .55 : .32;
    const end = Math.min(length-start,Math.ceil((stop+tail)*rate));
    if (end<=Math.max(0,-start)) return;
    const f=hz(m), seed=.073*m+.337*b, seconds=1/rate;
    const attack=top ? .045 : .032;
    const fall=top ? .089 : .124, release=b<32 ? (top ? .086 : .095) : (top ? .048 : .04);
    for(let i=Math.max(0,-start);i<end;i++) {
      const t=i*seconds, u=f*t;
      const y=sin(seed+.94*t);
      const p=u+seed+.04*y;
      const a=1.0064*u+seed+.098*y+.12;
      const c=.9976*u+seed-.092*y-.158;
      const br=colour*(top ? .88 : .54)*Math.min(1,t/.056)*Math.exp(-Math.max(0,t-.056)*27);
      const x=osc(warm,p)+br*osc(edge,p);
      const l=osc(warm,a)+br*osc(edge,a);
      const r=osc(warm,c)+br*osc(edge,c);
      let v=amp * Math.min(1,t/attack) * (.41+.59*Math.exp(-Math.max(0,t-attack)/fall));
      if(t>stop) v*=Math.exp(-(t-stop)/release)*Math.min(1,(stop+tail-t)*100);
      const sheen=shine ? shine*osc(glass,2.0087*u+seed+.076*y) : 0;
      left[start+i] += v*(.68*x+.38*l+.085*r+.91*sheen);
      right[start+i] += v*(.68*x+.38*r+.085*l+sheen);
    }
  }
  // Ensemble voices travel at different speeds. Each has a slow drift
  // and a faster, shallow vibrato. Bloom voices sit an octave above the key.
  function bow(b,m,gate,amp,high,delay=0) {
    const start=Math.round((sec(b)+delay)*rate)-offset;
    const stop=sec(b+gate)-sec(b), tail=high ? 2.27 : 1.39;
    const end=Math.min(length-start,Math.ceil((stop+tail)*rate));
    if(end<=Math.max(0,-start)) return;
    const f=hz(m), seed=m*.161+b*.521, wav=high ? choir : string;
    const attack=high ? .161 : .29, fall=high ? .29 : .034;
    const release=high ? 2.29 : 3.88;
    for(let i=Math.max(0,-start);i<end;i++) {
      const t=i/rate, u=t*f;
      const vib=.057*sin((4.84+.019*(m%12))*t+seed)+.041*sin(5.38*t+.37*seed);
      const drift=.22*sin((.37+.016*(m%9))*t+seed);
      const breath=1+.082*sin(.58*t+seed)+.048*sin(1.12*t+.17*seed);
      // Independent bow pressure and pitch drift break up the static chord.
      const flutter=sin(6.27*t+seed*.87);
      const move=.091*flutter+.047*sin(3.76*t-seed);
      const bow=.13*osc(wav,2*u+move+seed)*(.62+.38*sin(.82*t+seed));
      const x=osc(wav,u+vib+drift+seed+move)+bow;
      const a=osc(wav,u*1.0076-.67*vib+.71*drift+seed*.63)+.14*sin(u*2.003+.8*vib+seed);
      const c=osc(wav,u*1.0041+.78*vib-.88*drift+seed*.22);
      const y=osc(wav,u*.9977-vib-drift+seed*.41);
      const rise=Math.min(1,t/(attack*(1+.23*sin(seed))));
      const v=amp*breath*rise*(2-rise)*Math.exp(-fall*t-release*Math.max(0,t-stop))*Math.min(1,(stop+tail-t)*40);
      left[start+i] += v*(.49*x+.39*a+.26*c+.24*y+.22*osc(wav,u*.9925+move-.71*drift));
      right[start+i] += v*(.45*x+.24*a+.40*c+.27*y+.22*osc(wav,u*1.011-move+seed));
    }
  }

  function chime(b,m,gate,amp,drift=0,linked=false) {
    const start=Math.round((sec(b)+drift)*rate)-offset;
    const stop=sec(b+gate)-sec(b), tail=2.42;
    const end=Math.min(length-start,Math.ceil((stop+tail)*rate));
    if(end<=Math.max(0,-start)) return;
    const f=hz(m), phase=m*.151+b*.365;
    const low=m<65, bottom=low ? .84 : .52;
    // The first note gets the full strike. Under a slur the next key
    // opens more slowly while the preceding resonator continues to sing.
    const attack=linked ? .0185 : low ? .003 : .005;
    const hardness=linked ? .29 : low ? .98 : .78;
    for(let i=Math.max(0,-start);i<end;i++) {
      const t=i/rate, u=t*f;
      const strike=hardness*Math.exp(-t*19), tap=hardness*Math.exp(-t*51);
      const p=u+.034*sin(phase+4.49*t)+.009*sin(10.2*t)-.075*tap;
      const q=1.0085*u+.089*sin(phase+.93*t)+.16;
      const r=1.0043*u+.073*sin(phase+1.3*t)+.78;
      const v=amp*Math.min(1,t/attack)*Math.exp(-.49*t-Math.max(0,t-stop)*(linked ? 2.16 : 2.65))*Math.min(1,(stop+tail-t)*50);
      const body=(bottom+1.02*strike)*(.83*sin(p)+.48*sin(q));
      const main=(low ? .75 : .84)*sin(2*p+.031);
      const detuned=(low ? .38 : .52)*sin(2*q+.21);
      const chorus=.34*sin(2*r+.43);
      const bright=(m>71 ? .37 : 1)*(.21*strike+.16*Math.exp(-t*5.9))*sin(4*r);
      // A short inharmonic attack, then the vibrating tine and resonator.
      const tine=.21*sin(2.98*p)+(m<72 ? .13 : .04)*sin(5.94*p);
      const click=tap*(.51*sin(.5*p)+.24*sin(3.91*p)+.047*sin(6.79*p));
      const stereo=.214*(detuned-chorus)+.11*sin(q);
      const shimmer=(.24*sin(3.96*u)+.123*sin(6.23*u)+.083*sin(8.74*u))*Math.exp(-t*5.3);
      const metal = low?0:(.20*sin(2.717*u)+.149*sin(4.128*u)+.092*sin(6.483*u))*Math.exp(-t*3.8);
      const core=body+(low?1:.82)*(main+detuned+chorus)+bright+strike*tine+click+metal+(low?.18:linked?.68:.81)*shimmer;
      left[start+i] += v*(core+stereo);
      right[start+i] += v*(core-stereo);
    }
  }

  const first=Math.max(0,Math.floor(ctx.beat(ctx.start-5.5)/32));
  const last=Math.min(14,Math.floor(ctx.beat(ctx.end+.035)/32));
  for(let rep=first;rep<=last;rep++) {
    const base=rep*32;
    const solo=rep===3 || rep===8 || rep>=13;
    if(id==='hook') {
      if(solo) for(const [i,[b,m,g,a]] of refrain.entries()) {
        if(rep>=13 && b>=30) continue;
        const vel=.129*a*(rep===3 ? 1 : rep===8 ? .95 : .90);
        const linked=(b>6 && b<=10) || (b>14 && b<=16) || (b>22 && b<=24);
        chime(base+b,m,g,vel,(leadTiming[rep][i] ?? 0)*.001,linked);
      }
      if([2,7,12,13,14].includes(rep)) {
        for(const [i,[b,m,g,a]] of answers.entries()) {
          const gain=(rep===12 && b>=16 && b<28) ? .048 : .106;
          chime(base+b,m,g,gain*a,(answerTiming[rep][i] ?? 0)*.001);
        }
      }
      // The low A continues beneath the high A at the start of the solos.
      if(rep===3 || rep===8) chime(base,57,2.65,.071,.006);
      if(rep===9) chime(base,66,1.89,.069,.007);
      if(rep===6 || rep===11) {
        for(const [b,m,g,a] of bridge) chime(base+b,m,g,.063*a,.011);
      }
      if(rep===4 || rep===9 || rep===10) {
        for(const [b,m,g,a] of bassChimes) {
          if(rep!==4 || b===0) chime(base+b,m,g,(rep===10 ? .095 : .123)*a,-.006);
        }
      }
      continue;
    }
    if(id==='pad' && solo) {
      for(const [i,[b,m,g,a]] of bloom.entries()) {
        bow(base+b,m,g,.065*a,true,(leadTiming[rep][i] ?? 0)*.001);
      }
    }
    const sparse = rep===4 || rep===9;
    for(let chord=0;chord<4;chord++) {
      const down=base+chord*8;
      if(id==='pad') {
        if(rep===0) continue;
        const layer = solo ? .031 : sparse ? .011 : .038;
        for(const [m,gain] of sustained[chord]) {
          bow(down,m,7.92,layer*gain,false);
        }
        if((rep===6 || rep===11) && chord===2) bow(down,59,4.15,.042,false);
        if(rep>=10) {
          // The high doubles enter in the last verse and stay in the fade.
          for(const m of lower[chord]) bow(down,m+12,7.8,.019,false);
        }
        continue;
      }
      for(let j=0;j<16;j++) {
        const at=down+j/2;
        const shape=figure[chord][j];
        const strength=accents[j]*(rep===0 ? 10**(intro[chord][j]/20) : 1)*(.97+.065*sin(at*.41)+.044*sin(at*.078+.72));
        const colour=solo ? .44 : rep===0 ? (j%4===2 ? .68 : 1.28) : 1;
        const shine=rep<10 ? 0 : .111*Number(shimmer[rep-10][chord*4+(j>>2)]);
        if(!sparse) {
          const amp=.052*strength*(rep===0 ? .49 : solo ? .73 : .91);
          const gate=rep===0 ? (j%2===0 ? .179 : .156) : .192;
          for(const [i,m] of lower[chord].entries()) {
            poly(at,m,gate,amp*(i===0 ? .98 : 1),false,.002*i-.005,colour,shine);
          }
          if(shape!=='-') for(const [i,m] of upper[chord][shape].entries()) {
            poly(at,m,gate,amp*1.25,true,.004*i+.002,colour,shine);
          }
        }
        if(rep>=4) {
          // Kept audible in the quiet verses, then doubled by the brighter pair.
          const level=(rep===4 ? .021 : rep===9 ? .032 : rep>=10 ? .031 : .024)*strength;
          for(const [i,m] of lower[chord].entries()) {
            poly(at,m-12,.197,level,false,.004*i-.003,.28);
          }
          if(shape!=='-') for(const [i,m] of upper[chord][shape].entries()) {
            poly(at,m-12,.211,level*1.12,true,.003*i+.007,.32);
          }
        }
      }
    }
  }
}

export function render(id,ctx) {
  const left = new Float32Array(ctx.length), right = new Float32Array(ctx.length);
  patch(id,ctx,left,right);
  return [left,right];
}
