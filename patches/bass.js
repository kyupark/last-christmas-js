import { score } from './bass-score.js';

// Two oscillator shapes per touch, built from sine harmonics. The low A and
// B have a strong octave. The same filter leaves less edge on the high A.
const colours = {
  33:[.30, 1, .76, .40, .37, .16, .058, .04, .026, .02, .010, .008],
  35:[.46, 1, .36, .50, .22, .07, .032, .03, .019, .012, .008, .006],
  37:[.68, 1, .52, .34, .09, .04, .024, .02, .012, .010, .008, .007],
  38:[.80, 1, .46, .25, .08, .04, .025, .02, .012, .010, .007, .005],
  40:[1, .88, .65, .13, .04, .03, .016, .012, .009, .008, .006, .004],
  42:[1.05, 1, .33, .06, .02, .014, .011, .008, .006, .005],
  43:[.94, 1, .26, .04, .02, .012, .010, .007, .005, .003],
  45:[1.18, .84, .18, .04, .02, .012, .010, .006, .004, .003],
};

// Intentional slides at phrase ends. Each triplet is the start and length
// of the bend (ms after key down), then the interval in semitones.
const slides = {
  47:[158,106,-3.7], 111:[135,38,1.5], 112:[546,80,-2.4],
  175:[135,119,-3.9], 248:[170,55,-1.9], 252:[85,50,1],
  303:[143,100,-3.6], 370:[85,150,-5], 414:[310,70,-2],
  431:[146,101,-3.2], 478:[308,70,-2], 495:[140,98,-3.2],
  559:[138,87,2], 561:[357,150,-5],
  574:[25,56,.65], 575:[108,92,-1.1], 591:[125,90,-3],
  623:[86,235,-7],
  723:[45,65,1.6], 783:[130,92,-3], 815:[160,71,1.4], 849:[55,100,-2]
};

// A few passing notes lean up from their neighbour after the attack.
// Values are starting interval (semitones) and travel time (ms).
const approaches = {
  13:[-.8,50], 31:[-1,98], 45:[-1,58], 47:[-.9,47],
  79:[-1,64], 95:[-1,84], 109:[-.9,86], 159:[-1,62],
  173:[-1,56], 175:[-.9,42], 287:[-1,115], 288:[-.8,168],
  301:[-1,64], 303:[-1,59], 333:[-1,79], 351:[-.9,49],
  429:[-1,60], 431:[-1,47], 493:[-1,58], 495:[-1,48],
  525:[-1,102], 557:[-1,54], 815:[-1,53], 895:[1.5,91],
};

// Seven touch settings balance the fundamental, octave and upper harmonics.
const touches = {
  even:   [1, 1, 1, 1, 1],
  round:  [1.23, .78, .76, .82, .97],
  hollow: [.79, 1.24, .68, .78, .86],
  bright: [.90, .84, 1.52, .75, .96],
  growl:  [.96, .87, .64, 1.58, 1.12],
  reed:   [.60, .54, 1.45, 1.26, 1.64],
  edge:   [.76, .87, 1.05, 1.12, 1.35],
};
const TAIL = .220;
const SIZE = 1024, MASK = SIZE - 1, TAU = 2*Math.PI;
function makeWave(weights, touch) {
  const body = new Float32Array(SIZE+1), edge = new Float32Array(SIZE+1);
  const shape = weights.map((v,k)=>v*touch[Math.min(k,4)]);
  const trim = Math.hypot(...weights) / Math.hypot(...shape);
  for (let k=1; k<=shape.length; k++) {
    const shift = 1.42*Math.sin(k*1.47) - 2.65*Math.atan(.28*k);
    const release = [1.16, .70, .90, .77][k-1] ?? .42;
    const cut = .8*(1-release);
    const bend = .55*Math.sin(1.8*k)*Math.min(k/3,1);
    for (let i=0; i<=SIZE; i++) {
      const theta = TAU*k*i/SIZE + shift;
      body[i] += trim*shape[k-1]*(1-cut)*Math.sin(theta-bend*.4);
      edge[i] += trim*shape[k-1]*(1+cut*1.65)*Math.sin(theta+bend*.6);
    }
  }
  return [body, edge];
}
const waves = {};
for (const [note, weights] of Object.entries(colours)) {
  waves[note] = {};
  for (const [name, touch] of Object.entries(touches)) {
    waves[note][name] = makeWave(weights, touch);
  }
}

function play(out, sr, base, hz, note, duration, level, index, colour, attack, absolute, linked, cross) {
  const [body, edge] = waves[note][colour];
  const first = Math.max(0,-base);
  const count = Math.min(out.length-base, Math.ceil((duration+TAIL)*sr));
  const seed = ((index*367+51)%971)/971;
  const swell = TAU*(1.6 + seed);
  // The upper neighbour notes sit slightly flatter than the lower roots.
  const cents = note===42 || note===43 ? -11 : note===37 ? -2 : -6;
  const speed = hz * 2**(cents/1200);
  const phase = linked ? (absolute*speed)%1 : seed;
  const repeatedHigh = note===45 && duration<.19;
  const soft = note===33 && duration>.21;
  const sustain = soft ? 1.055 : note>=42 ? .89 : .81;
  const damping = note===35 ? 15 : note===40 ? 18 : 24;
  const ring = note===35 ? .18 : note===40 ? .15 : .06;
  const impulse = 1 + .11*Math.sin(index*43.08);
  const durationScale = soft ? .54 : 1;
  // On repeated A1 tones the filter reopens while the sub stays in phase.
  const sustained = soft && linked;
  const releaseLevel = note===35 ? .19 : note===40 ? .125 : note===38 ? .055 : 0;
  const ringing = duration<.21 && releaseLevel>0;
  const resonance = note===35 ? 1 : note===40 ? 2 : 3;
  const approach=approaches[index];
  const startRatio=approach ? 2**(approach[0]/12)-1 : 0;
  const travel=approach ? approach[1]*.001 : 1;
  const slide = slides[index];
  const at=slide ? slide[0]*.001 : Infinity;
  const span=slide ? slide[1]*.001 : 1;
  const change=slide ? 2**(slide[2]/12)-1 : 0;
  // Interpolate the slow controls every millisecond. Each block belongs to
  // the note, so a seek sees the same two control points as continuous play.
  function controls(t) {
    const bright = Math.exp(-12*t*durationScale);
    const movement = Math.sin(swell*t+seed*TAU);
    const colourMix = soft
      ? .44+.40*movement+.12*Math.sin(TAU*4.8*t)
      : bright*impulse + .51*(1-bright)*movement;
    let clock = t + .00048*(1-bright*bright)
      + .00024*(1-bright)*Math.sin(phase*TAU + 19*t);
    if (approach) {
      const elapsed = Math.min(t,travel);
      clock += startRatio*elapsed*(1-.5*elapsed/travel);
    }
    if (!sustained && t>duration-.025 && slide===undefined) {
      const d = Math.min(.12,t-duration+.025);
      clock -= (note===35 ? .29 : .10)*d*d;
    }
    if (t>at) {
      // Integrate the changing oscillator frequency to keep phase continuous.
      const bendTime = Math.min(span,t-at);
      clock += change*(.5*bendTime*bendTime/span + t-at-bendTime);
    }
    const close = Math.max(0,t-duration);
    let tail = 1;
    if (cross>0) {
      tail = Math.max(0,1-close/cross);
    } else if (close>0) {
      const mute = Math.max(0,Math.min(1,(TAIL-close)/.070));
      tail = repeatedHigh
        ? .44*Math.exp(-2*close) + .56*Math.exp(-38*close)
        : (1-ring)*Math.exp(-31*close) + ring*Math.exp(-.50*damping*close);
      tail *= mute*mute*(3-2*mute);
    }
    const gain = Math.min(1,t/attack) * (sustain+(1-sustain)*bright) * tail;
    const ringLevel = ringing && close>0
      ? level*releaseLevel*(1-Math.exp(-33*close))*Math.exp(-6*close)*Math.max(0,Math.min(1,(TAIL-close)/.065))
      : 0;
    return {angle:(phase+speed*clock)*SIZE, gain:level*gain, colourMix, ringLevel};
  }
  const stride = Math.max(1,Math.round(sr/1000));
  let block = Math.floor(first/stride)*stride;
  let low = controls(block/sr);
  for (; block<count; block+=stride) {
    const high = controls((block+stride)/sr);
    const stop = Math.min(block+stride,count);
    for (let i=Math.max(block,first); i<stop; i++) {
      const f=(i-block)/stride;
      const u=low.angle+f*(high.angle-low.angle);
      const ix=u & MASK, w=u-Math.floor(u);
      const a=body[ix]+w*(body[ix+1]-body[ix]);
      const b=edge[ix]+w*(edge[ix+1]-edge[ix]);
      const mix=low.colourMix + f*(high.colourMix-low.colourMix);
      const amp=low.gain + f*(high.gain-low.gain);
      out[base+i]+=amp*(a+(b-a)*mix);
      if (low.ringLevel || high.ringLevel) {
        const ringGain=low.ringLevel+f*(high.ringLevel-low.ringLevel);
        out[base+i]+=ringGain*Math.sin(TAU*u*resonance/SIZE);
      }
    }
    low=high;
  }
}

export function render(id, ctx) {
  const out = new Float32Array(ctx.length);
  const sr=ctx.rate;
  const start=Math.round(ctx.start*sr);
  const when = row => ctx.sec(row[0]/2)+row[2]/1000;
  const related = (a,b) => a && b && a[1]===33 && b[1]===33 && a[3]>=240 &&
    Math.abs(when(b)-when(a)-a[3]/1000)<.072;
  for (let j=0; j<score.length; j++) {
    const row=score[j], next=score[j+1];
    const [eighth, note, shift, gate, velocity, colour, rise] = row;
    const base = Math.round((ctx.sec(eighth / 2) + shift / 1000) * sr) - start;
    if (base >= ctx.length) break;
    if (base + Math.ceil((gate / 1000 + TAIL) * sr) <= 0) continue;
    const forward=related(row,next);
    const linked=forward || related(score[j-1],row);
    const cross=forward ? next[6]/1000 : 0;
    const length=forward ? when(next)-when(row) : gate/1000;
    play(out, sr, base, ctx.hz(note), note, length, velocity*.001575,
      eighth, colour, rise/1000, (base+start)/sr, linked, cross);
  }
  return out;
}
