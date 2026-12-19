// A small drum machine. The voice buffers are generated from oscillators and
// noise at the requested rate. Their envelopes start at the hit even on seek.
const tau = 2 * Math.PI;
const { exp, sin, cos, round, floor, sqrt, min, max } = Math;
const cache = new Map();
function rng(seed) {
  return () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return seed / 2147483648;
  };
}

// A decaying resonator excited by a fresh noise burst. Normalize the section
// so that the attack envelope sets the colour balance across sample rates.
function band(rate, centre, width) {
  const a = exp(-Math.PI * width / rate);
  const b = 2 * a * cos(tau * min(centre, rate * .46) / rate);
  const g = sqrt(3 * (1 - a * a) / 2);
  let y1 = 0, y2 = 0, x1 = 0, x2 = 0;
  return x => {
    const y = g * (x - x2) + b * y1 - a * a * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}
function fall(t, hz, sweep, d) {
  return sin(tau * (hz * t + sweep * d * (1 - exp(-t / d))));
}
// A short downward bend and two pressure maxima, the second after the
// beater has left the head. The shell resonance is much shorter than the bass.
function pulse(t, at, width) {
  const d = (t - at) / width;
  return exp(-.5 * d * d);
}
function kick(rate, shared) {
  const noise = rng(53377);
  const click = band(rate, 3150, 1060), body = band(rate, 1450, 850);
  return t => {
    const n = noise();
    const beater = (.23 * click(n) + .165 * fall(t, 2720, 1160, .002)) * exp(-t / .0028);
    const impact = (shared ? 1.13 : 1) * beater + .052 * body(n) * exp(-t / .007);
    const h = max(0, t - .0016);
    const phase = tau * (62 * h + 116 * .015 * (1 - exp(-h / .015)));
    const shell = .122 * fall(h, 187, 58, .007) * exp(-h / .008);
    const shape = (.53 * pulse(t, .023, .016) + .4 * pulse(t, .068, .012)
      + .09 * pulse(t, .117, .015) + .029 * pulse(t, .168, .033)) * (1 - exp(-h / .005));
    // An upper octave and shell resonance preserve the thump on small speakers.
    const upper = shape*(.162*sin(phase*3+.2)+.118*sin(phase*4-.4)+.085*sin(phase*5));
    const a = impact + shape * sin(phase) + shell + upper;
    const s = .080 * shape * cos(phase);
    return [a + s, a - s];
  };
}
function snare(rate, shared) {
  const noise = rng(454831), room = rng(9733), breath = rng(11847);
  const hit = band(rate, 638, 360), wires = band(rate, 3740, 1640);
  const air = band(rate, 5090, 1160), ring = band(rate, 2320, 1190);
  const wall = band(rate, 4200, 1830), low = band(rate, 730, 770);
  return t => {
    const n = noise(), r = room(), m = breath();
    const skin = .74 * fall(t, 113, 67, .0062) * exp(-t / .059)
      * (1 - exp(-t / .009)) / (1 + exp((t - .155) / .013));
    const rim = (.45 * exp(-t / .0045) + .059 * pulse(t, .038, .022)) * fall(t, 242, 26, .003);
    const attack = .089 * exp(-t / .0044);
    // The wire buzz blooms behind the stick, then a short room closes it down.
    const gate = 1 / (1 + exp((t - .277) / .037));
    const rise = max(0, t - .012);
    const wireGate = 1 - .24 / (1 + exp((.112 - t) / .013));
    const slap = .117 * (1 - exp(-rise / .016)) * exp(-rise / .093) * wireGate;
    const thwack = .050 * hit(n) * exp(-t / .045);
    const buzz = (.79 * wires(n) + .43 * air(m) + .55 * ring(r)) * (attack + slap) * gate;
    const bloom = fall(t, 115.3, 54, .0045) * pulse(t, .035, .038);
    const wet = (.015 * wall(r) + .006 * low(m)) * (1 - exp(-t / .019)) * exp(-t / .184) * gate
      + .034 * bloom;
    const head = .057 * fall(t, 171, 34, .006) * pulse(t, .046, .039);
    const a = skin + rim + head + thwack + (shared ? 1.09 : 1) * buzz + .024 * fall(t, 125, 12, .023) * pulse(t, .171, .052);
    return [a + wet, a - wet];
  };
}
function hat(rate, variant) {
  const open = variant === 1 || variant === 2;
  const soft = variant === 3, bright = variant === 4;
  const noise = rng(9386 + variant * 109), spread = rng(40017), fleck = rng(14187 + variant * 79);
  const brass = band(rate, bright ? 8020 : 7780, 1380), air = band(rate, 11500, 2290);
  const bell = band(rate, soft ? 4640 : 4980, 930), side = band(rate, 10600, 3100);
  const wash = band(rate, 4965, 580), edge = band(rate, 7690, 1080);
  const hub = band(rate, 3850, 630), dust = band(rate, 9570, 1630);
  const shimmer = rng(73458);
  return t => {
    const n = noise(), m = fleck();
    const env = exp(-max(t - .026, 0) / (soft ? .041 : .054)) * (1 - .23 * exp(-t / .005));
    const dark = exp(-max(t - .036, 0) / (soft ? .059 : .085));
    const closed = env * (.52 * brass(n) + .85 * air(m)) + dark * .43 * bell(n);
    let a = variant === 2 ? 0 : closed;
    if (open) {
      const r = shimmer();
      // The strike rides the backbeat but the washy accent crests on the
      // following eighth. A fast attack here makes the accent sound early.
      const washEnv = (.34 + .66 * (1 - exp(-t / .145))) * (1 - exp(-t / .008))
        * exp(-max(0, t - .261) / .418) * (1 + .39 * pulse(t, .294, .018));
      a += washEnv * (.82 * wash(r) + .74 * edge(m) + .49 * hub(n) + .48 * dust(r));
    }
    const s = (.27 * env + (open ? .063 * exp(-t / .21) : 0)) * side(spread());
    return [a * .97 + s, a - s];
  };
}
// A shake excites overlapping bands of metal. Small changes in the
// clapper delays and modal frequencies keep the eighth notes from flanging.
function jingle(rate, variation) {
  const soft = variation >= 5;
  const cycle = variation % 5;
  const sweep = [.017, .031, .024, .019, .038][cycle];
  const release = [.190, .246, .213, .268, .225][cycle];
  const noise = rng(9173 + variation * 937), scatter = rng(98838 + variation);
  const chain = band(rate, 10850, 970), shine = band(rate, 11580, 560);
  const cup = band(rate, 5390, 590), neck = band(rate, 6240, 730);
  const lower = band(rate, 2670 + 28 * variation, 285);
  const spread = band(rate, 10950, 1450), room = band(rate, 5700, 1320);
  const modes = [
    2241, 2428, 2504, 2594, 2621, 2689, 2722, 2812, 2870, 2912, 3193,
    3478, 3897, 4433, 4965, 5113, 5417, 5512, 6110, 6187, 6433, 6610,
    9147, 9254, 9774, 10480, 10605, 11145, 11311, 11540, 11665, 11987
  ]
    .filter(f => f < rate * .47)
    .map((f, i) => {
      const delay = .0005 + sweep * ((i + cycle) % 5) / 5 + .0025 * (1 + noise());
      const amp = f < 2500 ? .10 : f < 3100 ? (soft ? .047 : .245) :
        f < 4600 ? .077 : f < 9000 ? .25 : .34;
      const w = tau * f * (1 + .005 * noise()) / rate, pan = .64 * noise();
      // Rotating resonators share a slow motion. No per-partial trig in the audio loop.
      return { delay, pan, k: 2 * cos(w), bend: -2 * sin(w) * pan * 207 / rate,
        y0: -amp * sin(w), y1: 0 };
    });
  return t => {
    const n = noise(), r = scatter();
    const strike = (1 - exp(-t / .002)) * exp(-t / .064);
    const rebound = 1 + .22 * pulse(t, .047 + sweep, .011) + .085 * sin(t * 172 + variation);
    const ring = (1 - exp(-t / .006)) * exp(-t / release) * rebound;
    const a = strike * (.91 * chain(n) + .43 * shine(r)) +
      ring * (.31 * cup(n) + .23 * neck(r) + (soft ? .055 : .205) * lower(r));
    const s = .36 * strike * spread(r) + .16 * ring * room(n);
    const motion = cos(56 * t);
    let l = 0, h = 0;
    for (const mode of modes) {
      if (t < mode.delay) continue;
      const x = (mode.k + motion * mode.bend) * mode.y1 - mode.y0;
      mode.y0 = mode.y1; mode.y1 = x;
      l += x * (1 - mode.pan); h += x * (1 + mode.pan);
    }
    return [a + s + ring * l, a - s + ring * h];
  };
}
// Filter the direct sound into a few close walls. Each tap reads the dry
// strike only, keeping this short room independent of the render chunk.
function earlyReflections(left, right, rate) {
  const dry = new Float32Array(left.length);
  let lp = 0;
  const alpha = 1 - exp(-tau * 4600 / rate);
  for (let j = 0; j < dry.length; ++j) {
    lp += alpha * ((left[j] + right[j]) * .5 - lp);
    dry[j] = lp;
  }
  for (const [time, l, r] of [
    [.0072, .112, .104], [.0139, -.101, -.128], [.021, .111, .083],
    [.0328, .078, .096], [.0472, -.069, -.055], [.0674, .044, .060],
    [.0961, -.034, -.029], [.126, .027, .019], [.163, .017, .024]
  ]) {
    const delay = round(time * rate);
    for (let i = delay; i < left.length; ++i) {
      left[i] += dry[i - delay] * l;
      right[i] += dry[i - delay] * r;
    }
  }
}
function instrument(id, rate, variant) {
  const key = rate + ':' + id + ':' + variant;
  if (cache.has(key)) return cache.get(key);
  const generator = { kick, snare, hats: hat, bells: jingle }[id](rate, variant);
  const cymbal = id === 'hats' && (variant === 1 || variant === 2);
  const n = round(rate * (cymbal ? .96 : id === 'bells' ? .64 : .48));
  const left = new Float32Array(n), right = new Float32Array(n);
  let energy = 0;
  for (let i = 0; i < n; i++) {
    const [l, r] = generator(i / rate);
    const env = min(1, i / (.00032 * rate), (n - i - 1) / (.032 * rate));
    left[i] = l * env; right[i] = r * env;
  }
  if (id === 'snare') earlyReflections(left, right, rate);
  for (let i = 0; i < n; i++) energy += (left[i] ** 2 + right[i] ** 2) / 2;
  const strength = { kick: .080, snare: .078, hats: cymbal ? .031 : .0105, bells: .024 }[id];
  const scale = strength * sqrt(rate * (id === 'kick' || id === 'snare' ? 1.12 : .28) / energy);
  const sound = { left, right, scale };
  cache.set(key, sound);
  return sound;
}

// Sixteenths, bar zero = opening D. A roll carries over the bar line and
// pushes the next kick forward. The other roll begins on the first offbeat.
const pickup = new Set([3, 23, 51, 59, 79, 99]);
const roll = new Set([7, 27, 35, 55, 63, 83, 103]);
const doubleRoll = new Set([15, 43, 71, 91, 111]);
const little = new Set([19, 47, 75, 95, 115]);
const syncopated = new Set([9, 13, 29, 37, 41, 65, 69, 85, 89, 105, 109]);
const delayed = new Set([11, 31, 39, 67, 87, 107]);
const hatPush = new Set([1, 5, 21, 25, 33, 49, 53, 57, 61, 77, 81, 97, 101]);
const crash = new Set([0, 16, 20, 44, 48, 56, 72, 76, 92, 96, 112, 116]);
const dry = new Set([12, 18, 40, 46, 68, 74, 88, 94, 108, 114]);
export function pattern(id, bar) {
  // Last identifiable backbeat at 264.77 seconds. Let only the tails ring out.
  if (bar >= 118) return [];
  if (bar === 117 && (id === 'hats' || id === 'bells')) return [0, 2, 4, 6, 8, 10, 12];
  if (id === 'kick') {
    if (roll.has(bar) || doubleRoll.has(bar)) return [0, 4, 8, 12];
    if (pickup.has(bar)) return [0, 8, 12];
    if (pickup.has(bar - 1) || bar === 32) return [0, 2, 8];
    return [0, 8];
  }
  if (id === 'snare') {
    if (pickup.has(bar)) return [4, 10, 12, 14, 15];
    if (pickup.has(bar - 1) || bar === 32) return [0, 4, 12];
    if (doubleRoll.has(bar)) return [2, 4, 5, 8, 11, 12, 14, 15];
    if (roll.has(bar)) return [2, 5, 8, 11, 12, 14, 15];
    if (little.has(bar)) return [4, 12, 14, 15];
    if (syncopated.has(bar)) return [4, 10, 12];
    if (delayed.has(bar)) return [4, 10, 13];
    return [4, 12];
  }
  if (id === 'bells') {
    if ((bar >= 24 && bar <= 34) || (bar >= 64 && bar <= 74) || bar >= 80)
      return [0, 2, 4, 6, 8, 10, 12, 14];
    return [];
  }
  if (pickup.has(bar)) return [0, 2, 4, 6, 8, 9, 10, 12, 13, 14];
  if (doubleRoll.has(bar)) return [0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15];
  if (roll.has(bar) || delayed.has(bar)) return [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14];
  if (little.has(bar)) return [0, 2, 4, 6, 7, 8, 10, 12, 14, 15];
  if (little.has(bar + 1)) return [0, 2, 4, 6, 8, 10, 12, 14, 15];
  if (little.has(bar + 2)) return [0, 2, 4, 6, 9, 10, 12, 13, 14];
  if (hatPush.has(bar)) return [0, 2, 4, 6, 8, 10, 12, 13, 14];
  return [0, 2, 4, 6, 8, 10, 12, 14];
}
// The recorded drum attacks lead the two-bar reference clock slightly
// through two edits. Interpolate only where a consistent difference remains.
function drumOffset(bar, step) {
  const b = bar + step / 16;
  if (b >= 30 && b < 32) return -.0012 * (b - 30);
  if (b >= 32 && b < 40) return -.004 + .001 * max(34 - b, 0) + .0009 * max(b - 38, 0);
  if (b >= 54 && b < 56) return -.00315 * (b - 54);
  if (b >= 56 && b < 64) return -.0041 + .00275 * max(b - 62, 0);
  return 0;
}
export function render(id, ctx) {
  const { length, start, end, rate, sec, beat } = ctx;
  const L = new Float32Array(length), R = new Float32Array(length);
  const origin = round(start * rate);
  const first = max(0, floor(beat(start - 1) / 4));
  const last = min(119, floor(beat(end + .03) / 4));
  for (let bar = first; bar <= last; bar++) {
    for (const step of pattern(id, bar)) {
      let level = 1, variant = 0;
      if (id === 'hats') {
        // The crash often starts on a snare. Its tail crosses the next
        // closed stroke, so those two sounds must be free to overlap.
        if (step === 0 && crash.has(bar)) variant = 2;
        else if ((step === 4 && !(bar % 2) && !dry.has(bar) && !crash.has(bar)) ||
                 (step === 12 && (doubleRoll.has(bar) || little.has(bar)))) variant = 1;
        if (!variant) {
          if (step % 2 || step % 8 === 4) variant = 3;
          else if (step % 8 === 2) variant = 4;
          level = step % 2 ? .78 : [1.09, .96, .86, 1.03, 1.05, .91, .84, .99][step / 2];
          level *= 1 + .041 * sin(bar * 7.31 + step * .76);
        }
      } else if (id === 'bells') {
        variant = (bar * 3 + step / 2) % 5;
        // The jingles tail off over the first lines after each instrumental.
        const local = bar >= 64 && bar < 80 ? bar - 40 : bar;
        const t = local + step / 16;
        const tail = t >= 32 && t < 35 ? (1 - (t - 32) / 3) ** 1.7 : 1;
        const soft = bar >= 80 && bar < 112;
        if (soft) variant += 5;
        const main = soft ? .155 : tail;
        const phrase = local === 24 && step === 0 ? .56 : local < 28 ? .93 : 1;
        const bounce = [1, 1.08, .88, 1.01, 1, 1.03, .85, 1.10][step / 2];
        level = main * phrase * bounce * (1 + .055 * sin(53 * bar + step * .7));
      }
      if (id === 'kick' || id === 'snare') {
        // The two heads share dynamics when the arranger layers them.
        const shared = pattern(id === 'kick' ? 'snare' : 'kick', bar).includes(step);
        if (shared) {
          variant = 1;
          if (id === 'kick') level *= [55, 83, 100, 111].includes(bar) ? .81 : .885;
          else if (step === 0 || (step === 12 && [23, 51].includes(bar))) level *= .72;
          else level *= .80;
        }
        // Broad changes in kit level from the separated track. The master
        // fade is applied once by the mixer after all voices have played.
        level *= bar < 16 ? 1.055 : bar < 32 ? .99 : bar < 40 ? 1.045 :
          bar < 80 ? .98 : bar < 92 ? .94 : bar < 104 ? .90 : .86;
      }
      const lead = id === 'bells' ? .004 + .0025 * sin(11 * bar + step) : 0;
      const at = round((sec(bar * 4 + step / 4) + drumOffset(bar, step) - lead) * rate) - origin;
      if (at >= length || at < -rate) continue;
      const { left, right, scale } = instrument(id, rate, variant);
      const gain = level * scale, a = max(-at, 0), b = min(length - at, left.length);
      for (let i = a; i < b; i++) {
        L[at + i] += gain * left[i];
        R[at + i] += gain * right[i];
      }
    }
  }
  return [L, R];
}
