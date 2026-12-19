import {section} from './mix.js';
self.onmessage = ({data:index})=>{
  try {
    const part=section(index);
    postMessage(part,[...new Set(Object.values(part.parts).flat().map(row=>row.buffer))]);
  } catch(error) {
    postMessage({index,error:String(error.stack||error)});
  }
};
