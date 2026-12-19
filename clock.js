// Measured against drum transients in the official video. Each anchor is two bars.
// There is a gentle speed drift, and the bridge has a small timing change.
const markers = [
  0.32935,4.81699,9.30496,13.79400,18.28268,22.77199,27.26172,31.75138,
  36.24095,40.73042,45.22079,49.71069,54.20097,58.69126,63.18166,67.67201,
  72.16468,76.65792,81.14946,85.64061,90.13066,94.62114,99.11205,103.60277,
  108.09398,112.58512,117.07614,121.56735,126.06483,130.55725,135.05099,139.54338,
  144.03208,148.52317,153.01465,157.50603,161.99847,166.49022,170.98242,175.47458,
  179.96664,184.45869,188.95154,193.44354,197.93571,202.42847,206.92095,211.41320,
  215.90582,220.39828,224.89239,229.38496,233.87756,238.37043,242.86344,247.35609,
  251.84894,256.34175,260.83480,265.32785,269.82090
];
export const duration = 267.5; // trim just the silent video tail
export const tuning = 430.3;
export const hz = m => tuning * 2 ** ((m - 69) / 12);
const clip = i => Math.min(markers.length - 2, Math.max(0, i));
export function sec(b) {
  const i = clip(Math.floor(b / 8));
  return markers[i] + (b / 8 - i) * (markers[i + 1] - markers[i]);
}
export function beat(t) {
  let i = clip(Math.floor((t - markers[0]) / 4.491));
  if (i && markers[i] > t) --i;
  else if (i < markers.length - 2 && markers[i+1] < t) ++i;
  return (i + (t - markers[i]) / (markers[i + 1] - markers[i])) * 8;
}
export function context(start, length, rate = 44100) {
  return { start, end: start + length / rate, length, rate, duration, sec, beat, hz };
}
