// The guided performance and the screen recording use the very same transport.
import {duration,sec} from './clock.js';
import {ids,CHUNK,RATE} from './mix.js';
const scenes=[
  // Actual source beat, length, audible parts, trim, caption and chapter.
  [96,3.5,'*',.96,'10 parts. Voice coming up.','Intro'],
  [99.5,3,'bells',1.94,'Sleigh bells','Solos'],
  [32,6.75,'voice',1.22,'Synth voice'],
  [12,4,'bass',1.60,'Synth bass'],
  [60,3,'kick',1.15,'Kick','Drums'],
  [5,3,'keys',3.28,'Synth keys'],
  [61,3,'snare',.95,'Snare'],
  [104,4,'pad',1.68,'Strings','Melody'],
  [8,3,'hats',2.87,'Hi-hat'],
  [102,4,'hook',.665,'Chimes'],
  [77,4,'choir',1.60,'Backing vocals'],
  [340,4,'bass kick',1.20,'Kick + bass','Build'],
  [344,4,'bass kick snare hats',1.07,'Add snare + hi-hat'],
  [348,4,'bass kick snare hats pad keys',1.01,'Add keys + strings'],
  [352,16,'*',.97,'Bells + voices return','Chorus'],
  [368,16,'*',.97,'Lead + backing vocals'],
  [96,1.96,'kick keys pad bass hook bells',.91,'Last Christmas','Ending'],
];
export function trimFor(item,id) {
  const finale=item.chapter==='Chorus'||item.label==='Lead + backing vocals';
  return item.trim*(finale&&id==='bells'?3.65:1);
}
export const song=[{at:0,until:duration,from:0,to:duration,active:ids,trim:1,label:''}];
let at=0;
export const showcase=scenes.map(([b,span,mask,trim,label,chapter])=>{
  const from=Math.round(sec(b)*RATE)/RATE, to=Math.round(sec(b+span)*RATE)/RATE;
  const play={at,until:at+(to-from),from,to,trim,label,chapter,active:mask==='*'?ids:mask.split(' ')};
  at=play.until;
  return play;
});
export function cue(list,time) {
  return list.find(p=>time<p.until)||list.at(-1);
}
export function sourceAt(list,time){
  const item=cue(list,time);
  return item.from+Math.max(0,Math.min(item.to-item.from,time-item.at));
}
export function slices(list){
  const out=[];
  for(let i=0;i<list.length;i++) {
    const item=list[i];
    let t=item.from;
    while(t<item.to-1e-6) {
      const block=Math.floor(t/CHUNK);
      const end=Math.min((block+1)*CHUNK,item.to);
      out.push({block,at:item.at+t-item.from,until:item.at+end-item.from,
        offset:t-block*CHUNK,item,i,head:t===item.from,tail:end===item.to});
      t=end;
    }
  }
  return out;
}
export const chapters=[
  [0,'Intro'],[32,'Chorus'],[96,'Chimes'],[128,'Verse 1'],[192,'Chorus'],
  [256,'Chimes'],[288,'Verse 2'],[352,'Chorus'],[416,'Outro']
].map(([b,name])=>({time:b?sec(b):0,name}));
