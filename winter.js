// A ski village in ten voices. The design space is 640 units tall, x = 600 is
// the centre of the composition. All motion is a function of the transport.
const H = 640, CX = 600, TAU = Math.PI * 2;
const { sin, cos, min, max, abs, sqrt } = Math;
const tracks = ['choir', 'hook', 'bells', 'hats', 'keys', 'pad', 'voice', 'snare', 'bass', 'kick'];
const ink = '#091e33', cream = '#fff1cf', ice = '#daebe2';
const mod = (x,n) => x - n * Math.floor(x/n);
const clamp = x => min(1,max(0,x));

function prng(seed) {
  return () => ((seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296);
}
function sheet(w,h) {
  const el = document.createElement('canvas');
  el.width = Math.ceil(w);
  el.height = Math.ceil(h);
  return el;
}
function colorRamp(g, stops) {
  for (let i=0; i<stops.length; i++) g.addColorStop(i/(stops.length-1),stops[i]);
  return g;
}
function vertical(c,y,h,...colors) {
  return colorRamp(c.createLinearGradient(0,y,0,y+h),colors);
}
function rect(c,color,x,y,w,h) {
  c.fillStyle=color; c.fillRect(x,y,w,h);
}
function oval(c,color,x,y,rx,ry=rx,angle=0) {
  c.fillStyle=color; c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,TAU); c.fill();
}
function pen(c,pts,closed=false) {
  c.beginPath(); c.moveTo(pts[0],pts[1]);
  for (let i=2;i<pts.length;i+=2) c.lineTo(pts[i],pts[i+1]);
  if (closed) c.closePath();
}
function poly(c,color,...pts) {
  pen(c,pts,true); c.fillStyle=color; c.fill();
}
function line(c,color,w,...pts) {
  pen(c,pts); c.strokeStyle=color; c.lineWidth=w; c.stroke();
}
function shape(c,color,d) {
  c.fillStyle=color;
  c.fill(new Path2D(d));
}
function glow(c,color,x,y,r,stretch=1) {
  if (stretch !== 1) {c.save();c.translate(x,y);c.scale(1,stretch);x=y=0;}
  const g = c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
  rect(c,g,x-r,y-r,2*r,2*r);
  if (stretch !== 1) c.restore();
}
function flare(c,x,y,size,color,rx=.72) {
  const r = size, m = .13*r;
  poly(c,color,x-r*rx,y, x-m,y-m, x,y-r, x+m,y-m, x+r*rx,y, x+m,y+m, x,y+r, x-m,y+m);
}
function star(c,x,y,r,n,color,inner=.46) {
  const p=[];
  for (let i=0;i<n*2;i++) {
    const a = i*Math.PI/n, s = i%2 ? inner*r : r;
    p.push(x+sin(a)*s,y-cos(a)*s);
  }
  poly(c,color,...p);
}

// Split a ridge along its local normal to break up the otherwise straight cuts
// of the print. Keep the summit and each painted facet in the same place.
function fracture(rand, x,y,u,v, strength, result) {
  const dx=u-x, dy=v-y;
  if (abs(dx)+abs(dy) < 7) {result.push(u,v);return;}
  const j=strength*(rand()-.5), k=.41+.18*rand();
  const mx=x+k*dx+j*dy, my=y+k*dy-j*dx;
  fracture(rand,x,y,mx,my,strength,result);
  fracture(rand,mx,my,u,v,strength,result);
}
function crag(c,rand,color,amp,...points) {
  const p=points.slice(0,2);
  for (let i=2;i<points.length;i+=2)
    fracture(rand,points[i-2],points[i-1],points[i],points[i+1],amp,p);
  poly(c,color,...p);
}
function sky(c,rand,stars) {
  rect(c,vertical(c,-18,420,'#061731','#0c3853','#207382','#a0c9bd','#ffcd94'),-900,-10,3000,660);
  glow(c,'#54949153',897,220,368);
  glow(c,'#f7b37628',229,317,240);
  for (let i=0;i<470;i++) {
    const x=rand()*1990-395, y=rand()*345, r=.24+rand()**3*1.32;
    oval(c,rand()<.4 ? '#fff1b6c0':'#d9fffb91',x,y,r);
    if (y < 248 && r>1.35 && abs(x-600)>42 && (x-855)**2+(y-104)**2>64**2) stars.push([x,y,3+5*rand(),rand()*TAU]);
  }
  for (const [x,y,r] of [[111,63,9],[390,90,12],[708,72,6],[961,48,9],[1057,107,6],[518,42,7],[784,197,7],[267,54,6],[645,200,6]]) {
    glow(c,'#daffff60',x,y,r*1.9);
    stars.push([x,y,r,rand()*TAU]);
  }
  const mx=855,my=104,mr=49;
  glow(c,'#ffedaf36',mx,my,207);
  glow(c,'#ffefb460',mx,my,95);
  oval(c,vertical(c,my-mr,2*mr,'#fff9d5','#fff3c7','#ffd990'),mx,my,mr);
  c.save();
  c.clip();
  for(let i=0;i<31;i++) {
    oval(c,i%3?'#f9d6982f':'#fff9ce53',mx+(rand()-.5)*106,my+(rand()-.5)*102,2+11*rand(),1+5*rand(),rand()*3);
  }
  c.restore();
  // Wind-stretched wisps pass in front of the moon.
  for (const [x,y,w] of [[-82,116,203],[117,146,120],[827,145,148],[924,131,120],[1200,66,84],[682,195,81],[-30,36,110],[461,176,105]]) {
    for(let j=0;j<4;j++) {
      const t=rand()*w*.7, v=y+j*3.4;
      const g=c.createLinearGradient(x-w/2,v,x+w/2,v);
      g.addColorStop(0,'#c2dfce00');g.addColorStop(.43,j===0?'#ffe7c764':'#d5eddb33');g.addColorStop(1,'#b2dcd300');
      poly(c,g,x-w,v+3,x-t,v,x+w,v-3,x+w*.3,v+2,x,v+4);
    }
  }
}

function mountains(c,r) {
  const cut=(paint,...pts)=>crag(c,r,paint,.128,...pts);
  const p1='#f1f2d9', p2='#bcdeda', p3='#79b5bd', p4='#3e8298', p5='#215975', p6='#153e5c';
  // The mountains behind the high pass are only visible through the notches.
  cut('#89b5b9',-600,305,-80,136,62,234,80,217,170,274,220,252,360,296,478,212,508,229,566,180,630,269,666,231,700,241,746,198,786,244,815,241,945,326,1085,207,1230,162,1267,189,1418,98,1740,310,1740,659,-600,659);
  cut('#d2e4d8',460,227,478,212,511,235,566,180,620,262,574,221,580,244,546,221,494,260);
  cut('#dce5d2',664,235,704,242,746,198,778,240,753,221,759,239,747,225,736,263,724,244,716,255,676,269);
  cut(p4,-600,178,-201,97,-80,197,-56,186,47,272,73,238,132,277,162,300,245,256,275,298,333,313,491,293,574,253,616,297,681,263,736,291,880,257,1100,183,1167,221,1217,144,1250,191,1370,106,1551,247,1800,185,1800,664,-600,664);
  cut(p2,-298,140,-203,95,-94,182,-65,188,35,266,-20,242,-47,225,-42,234,-136,189,-162,186,-195,141,-233,182,-214,142);
  cut(p2,1113,268,1217,144,1251,191,1370,106,1323,175,1340,170,1278,210,1250,212,1228,191,1200,219,1198,203);
  // West massif, moonlit east face.
  cut(p5,-430,334,-184,195,-69,291,56,234,157,306,215,248,276,216,309,174,344,165,374,126,399,147,412,145,465,215,498,246,540,296,621,365,644,648,-450,648);
  cut(p6,-117,355,56,234,110,303,84,290,162,368,197,358,206,419);
  cut(p3,-42,290,56,234,89,261,161,309,205,298,283,390,151,337,104,317,74,265,58,280,54,252,24,277);
  cut(p4,169,323,266,231,287,223,308,177,345,164,374,126,343,225,318,216,270,279,286,273,244,342);
  cut(p2,193,275,271,219,282,212,309,174,344,165,374,126,399,147,412,145,465,215,493,240,482,246,534,295,445,248,427,227,435,248,402,206,409,237,394,226,364,192,323,233,348,185,315,224,324,195,304,202,276,239,268,230,237,264,251,248);
  cut(p1,341,169,374,126,392,145,412,145,459,212,437,194,388,172,408,192,381,174,370,180,374,154);
  cut(p4,381,162,404,185,447,244,467,243,522,294,516,307,458,268,466,279,432,265,396,213);
  cut(p5,309,283,365,196,399,264,441,292,401,281,387,246,378,242,384,266,362,224,347,273,359,256,361,273,317,331);
  cut(p3,372,179,383,213,421,277,453,298,435,296,407,281,424,309,377,259,364,221,358,227);
  cut(p3,221,308,302,270,339,225,323,263,289,289,241,336,258,307);
  cut(p4,411,321,440,281,478,307,508,307,575,279,627,325,656,361,525,411);
  // A steep, hooked summit to the east, pale facets kept narrow along its crest.
  cut(p5,480,402,588,329,656,292,692,301,771,267,806,247,850,237,906,192,929,187,970,118,998,91,1019,97,1031,135,1072,203,1110,232,1169,261,1214,229,1286,278,1387,227,1521,309,1710,267,1710,655,480,655);
  cut(p3,651,328,768,269,853,237,902,195,929,187,971,118,998,91,970,164,963,182,925,233,884,243,858,268,811,263,804,286,769,289);
  cut(p1,847,242,902,195,928,187,970,118,998,91,1019,97,1023,121,1006,108,990,131,978,162,982,148,969,159,970,138,951,180,954,164,936,192,923,196,892,220,909,197);
  cut(p6,1002,106,1021,102,1033,139,1070,200,1112,236,1146,278,1070,263,1042,238,1024,245,1001,202,994,230,978,203,986,168,984,137);
  cut(p4,1006,108,1027,149,1046,207,1034,196,1042,218,1018,192,1020,177,1011,168,1012,151,998,138);
  cut(p3,1021,113,1034,142,1070,201,1103,227,1112,233,1116,248,1079,219,1085,239,1048,184,1057,192);
  cut(p2,993,120,981,175,955,215,928,244,948,214,939,222,913,250,838,295,852,276,910,240,931,214,944,211,970,157);
  cut(p3,983,158,966,219,973,208,964,245,986,223,952,280,925,281,960,240,929,255,969,200);
  cut(p6,640,420,758,319,786,306,831,286,871,281,909,266,878,297,858,301,834,349,892,339,961,325,1054,251,1106,279,1167,259,1255,306,1347,243,1480,320,1700,311,1700,690,628,675);
  cut(p4,795,359,851,307,875,300,888,280,932,267,967,231,949,266,907,283,879,320,865,314);
  cut(p4,986,310,1037,272,1051,262,1105,280,1118,301,1085,298,1061,275,1044,298,1047,282);
  cut(p3,1063,303,1167,259,1198,288,1217,287,1230,304,1178,283,1165,289,1165,270);
  // Small knife marks imply scale on each wall of rock.
  for(const [x,y,sx,sy,n,side] of [[369,175,61,86,80,1],[342,213,83,65,63,-1],[961,175,67,90,80,-1],[1018,172,43,85,66,1],[925,259,101,45,52,-1],[1299,187,66,43,30,-1]]) {
    for(let i=0;i<n;i++) {
      const k=r(), u=x+side*(r()*.7+k*.95-.5)*sx, v=y+k*sy;
      const d=side*(2+r()*9);
      poly(c,r()>.49?'#f1ebd755':'#1642657d',u,v,u+d*.52,v+abs(d)*.16,u+d,v+abs(d),u+d*.28,v+abs(d)*.5);
    }
  }
  rect(c,vertical(c,259,182,'#9ed9cf00','#86c3c356','#a3d4c4ab'),-800,259,3000,235);
}

// A row of tiny firs gets a silhouette. Nearby ones have four inks, uneven
// boughs and snow cut out of the upper side of each fan of needles.
function pine(c,r,x,y,h,width,body='#0b3441',snow='#b6d8d8',detail=true) {
  c.save(); c.translate(x,y); c.scale(width/100,h/200);
  rect(c,body,-3,-175,6,177);
  const n=detail?9:5;
  for(let i=0;i<n;i++) {
    const t=(i+1)/n, v=t*177-199, w=(9+t*42)*(.85+r()*.21), d=28+140/n;
    for(const s of [-1,1]) {
      const a=v+7*r(), p=w*(.84+.2*r())*s;
      poly(c,body,-s,a-d,p*.43,a-d*.4,p*.74,a-11,p*.61,a-11,p,a+1,p*.61,a-2,p*.68,a+3,p*.25,a-1,-s,a-4);
      if(!detail)continue;
      poly(c,s===1?'#164a51':'#0e404a',s,a-d*.83,p*.54,a-d*.32,p*.8,a-11,p*.55,a-11,p*.94,a-4,p*.19,a-16);
      if(snow && (r()>.17||i<2)) {
        const b=a-4-r()*6;
        poly(c,s===1?snow:'#6fa3b3',0,a-d,p*.38,a-d*.51,p*.65,b-5,p*1.03,b+3,p*.66,b+2,p*.43,b-4,p*.29,b-3,p*.12,b-9,-s*2,a-d*.25);
        poly(c,s===1?'#e9f0df':'#bbd9d5',0,a-d,p*.44,a-d*.5,p*.89,b,p*.64,b-1,p*.23,b-11);
      }
    }
  }
  c.restore();
}

function windowPane(c,x,y,w,h,on,frame=ink) {
  rect(c,frame,x-2,y-2,w+4,h+4);
  const glass=on ? vertical(c,y,h,'#ed8336','#ffc454','#fff0a0') : '#3c5a6c';
  rect(c,glass,x,y,w,h);
  if(on) {
    poly(c,'#ffe99478',x,y,x+w*.65,y,x+w*.37,y+h*.6,x,y+h*.79);
    glow(c,'#ffae3a5c',x+w/2,y+h*.7,w*1.42);
  }
  rect(c,frame,x+w*.46,y,w*.083,h);
  rect(c,frame,x,y+h*.4,w,1.25);
  rect(c,ice,x-2,y+h+.8,w+4,1.6);
}
function clockTower(c,x,y,s) {
  c.save(); c.translate(x,y);c.scale(s,s);
  poly(c,'#633e38',-37,-54,60,-54,60,-1,-37,-1);
  poly(c,'#bb7952',60,-54,76,-43,76,0,60,0);
  poly(c,'#295270',-41,-55,-14,-81,71,-81,81,-53);
  poly(c,ice,-46,-58,-18,-85,69,-85,83,-57,55,-61,-8,-56);
  for(let j=0;j<3;j++){
    const x=18+j*15;
    oval(c,'#ffd46c',x,-40,4,5);
    rect(c,'#ffbd48',x-4,-40,8,21);
    rect(c,'#643932',x-.6,-45,1.2,24);
  }
  rect(c,'#e4b17b',-26,-111,37,112);
  rect(c,'#95684e',11,-111,12,112);
  rect(c,'#343349',-28,-113,53,7);
  rect(c,'#dbd6bd',-28,-110,53,3);
  rect(c,'#673c32',-27,-81,49,3);
  for(const x of [-18,-4,15]) {
    const w=x===15?3:4;
    oval(c,'#663d35',x,-98,w,5);
    rect(c,'#663d35',x-w,-98,w*2,12);
    rect(c,'#ffb853',x-w+1,-96,w*2-2,10);
  }
  poly(c,ink,-33,-111,-23,-125,-5,-197,16,-125,30,-111);
  poly(c,'#285875',-5,-197,-6,-123,-29,-113,-21,-131);
  poly(c,ice,-30,-115,-18,-137,-5,-197,-12,-147,-15,-132,-8,-120);
  poly(c,cream,-33,-111,-25,-117,-2,-114,28,-113,29,-110);
  line(c,ink,1.6,-5,-199,-5,-209);
  oval(c,'#ffb837',-5,-198,3.4);
  oval(c,'#563038',-8,-62,12.2);
  oval(c,'#ffcf6a',-8,-62,10.4);
  line(c,ink,1.65,-14,-60,-8,-62,-6,-69);
  oval(c,ink,-8,-62,1.5);
  for(let i=0;i<12;i++)oval(c,ink,-8+sin(i*TAU/12)*8.5,-62+cos(i*TAU/12)*8.5,.72);
  windowPane(c,-13,-31,10,23,true);
  glow(c,'#ffbb4055',-8,-64,29);
  c.restore();
}

// x is the middle of the front gable. Flip only the architecture; all roofs
// are capped separately so successive buildings overlap like paper cutouts.
function lodge(c,r,x,y,s,dir,kind,smoke,windows) {
  c.save(); c.translate(x,y); c.scale(s*dir,s);
  const wall=['#773436','#a54532','#7a4032','#993f30'][kind];
  const dark=['#431f2a','#55242b','#473038','#552b2b'][kind];
  const side=['#402731','#5c2e31','#493138','#59302c'][kind];
  const wood=['#b56842','#db7940','#c17a45','#e77342'][kind];
  const roof=['#244361','#3c475e','#273a57','#273d53'][kind];
  // Footprint and warm spill on the snow.
  oval(c,'#3964867a',26,1,127,12);
  glow(c,'#ffbc5087',2,1,95,.19);
  poly(c,side,65,-81,126,-92,126,-14,65,0);
  poly(c,wall,-66,0,-66,-86,0,-132,66,-85,66,0);
  rect(c,dark,-67,-17,134,17);
  for(let i=0;i<12;i++) {
    const z=-9-i*6;
    line(c,'#251d303d',1,-65,z,65,z,125,z-13);
    line(c,'#ed9c4f31',.8,-65,z-1.3,65,z-1.3);
  }
  // Projecting balcony with carved rails.
  for(const u of [-61,-27,25,60]) {
    rect(c,dark,u,-84,4,82);
    rect(c,wood,u,-82,1,80);
  }
  for(let i=-1;i<=1;i++) {
    const u=i*40, lit=r()>.17;
    for (const b of [-1,1]) {
      rect(c,'#312d33',u+(b<0?-17:10),-73,7,22);
      for(let j=0;j<6;j++)rect(c,'#9b5844',u+(b<0?-16:11),-71+j*3,5,1.1);
    }
    windowPane(c,u-8,-72,16,21,lit,dark);
    if(lit&&windows)windows.push([x+u*dir*s,y-62*s,16*s]);
    if(i) {
      windowPane(c,u-10,-34,20,24,true,dark);
      if(windows) windows.push([x+u*dir*s,y-22*s,20*s]);
    }
  }
  for(let i=0;i<3;i++) {
    const u=74+i*17;
    const lit=r()>.3;
    windowPane(c,u,-72-i*3,10,16,lit,ink);
    windowPane(c,u,-40-i*3,10,16,r()>.38,ink);
  }
  rect(c,dark,-14,-37,28,37);
  rect(c,wood,-11,-35,22,35);
  windowPane(c,-7,-31,14,20,true,dark);
  rect(c,dark,-74,-47,147,7);
  rect(c,'#d07d49',-74,-46,147,1.9);
  for(let j=-11;j<=11;j++) {
    rect(c,dark,j*6,-58,2.7,14);
    poly(c,wood,j*6,-56,j*6+2.7,-52,j*6,-49,j*6-1.2,-52);
  }
  rect(c,dark,-72,-59,144,3.5);
  rect(c,ice,-72,-60,144,1.9);
  if(kind===0 && s>1) {
    // A single wreath against the timber makes the two large gables distinct.
    oval(c,dark,0,-98,13);
    for(let i=0;i<24;i++){
      const a=i*TAU/24, u=sin(a)*10, v=-98-cos(a)*10;
      oval(c,i%2?'#124942':'#27634d',u,v,4,2.3,a+.62);
      if(i%3===1)oval(c,i%4===0?'#ff4030':'#ffc643',u,v,1.35);
    }
    poly(c,'#f3452a',0,-90,-7,-94,-7,-86,0,-90,7,-94,7,-86);
    line(c,'#da3025',2.5,-4,-82,-1,-90,4,-83);
    star(c,0,-99,5.9,5,'#ffd274');
  } else {
    windowPane(c,-10,-104,20,15,true,dark);
  }
  for(let j=0;j<6;j++){
    const u=22+j*6.5;
    rect(c,dark,u,-96+j*4.4,3,17-j*2.25);
    rect(c,dark,-u,-96+j*4.4,3,17-j*2.25);
  }
  poly(c,roof,-78,-76,-2,-138,51,-145,142,-91,74,-77,-2,-125);
  poly(c,'#446b81',-1,-137,51,-147,144,-93,75,-81);
  poly(c,'#97c2ce',-3,-140,51,-149,145,-96,75,-85);
  poly(c,'#cde2e3',-5,-141,51,-149,145,-98,82,-91);
  poly(c,'#ebf1df',1,-140,49,-148,94,-126,71,-128,60,-127);
  line(c,dark,10,-79,-76,-2,-131,76,-76,143,-89);
  line(c,wood,4,-79,-74,-2,-129,76,-74,144,-87);
  line(c,ice,8,-79,-81,-2,-136,76,-81,144,-94);
  line(c,'#fff7df',3.5,-79,-84,-2,-139,76,-84,144,-97);
  if (s>.47) {
    for(let j=0;j<29;j++){
      const u=-79+j*7.75, v=(u<76?-137+abs(u+2)*.718:-81-(u-76)*.19);
      oval(c,ice,u,v+1,3+r()*3,1+r()*4);
      if(r()<.38)poly(c,'#c1dade',u-1.6,v,u+1.1,v,u,v+5+r()*9);
      if(j%2) {
        oval(c,'#ffc451',u,v+10,1.6);
        glow(c,'#ffaf2f80',u,v+10,7);
      }
    }
    for(let i=-2;i<=2;i++){
      const u=i*28;
      line(c,'#183d36',4,u-14,-56,u-9,-52,u,-50,u+10,-52,u+14,-56);
      oval(c,'#ff5437',u,-50,2.4);
      oval(c,'#feb837',u+9,-52,1.6);
    }
  }
  // Masonry flue, cap and snow.
  rect(c,'#633735',72,-145,16,30);
  rect(c,'#8d4d3d',72,-145,9,30);
  for(let j=0;j<5;j++)rect(c,'#cf8359',72,-140+j*5,9,.8);
  rect(c,dark,69,-149,22,6);
  rect(c,ice,68,-151,24,4);
  oval(c,cream,80,-151,12,2);
  if(smoke)smoke.push([x+80*s*dir,y-152*s,s]);
  c.restore();
}

function village(c,r,fx) {
  // Distant wooded combs, then the windows on the far shore of the snowfield.
  for(let j=0; j<3; j++) {
    const hue=['#295d76','#1f4c62','#133a50'][j];
    const hill=x=>349+j*36+41*cos(x*.0077-4.6+j*.4)+17*sin(.018*x+j*1.75)-abs(x-CX)*.096;
    const row=[];
    for(let x=-395;x<1630;x+=3) {
      const y=hill(x), h=(8+17*r())*(1+j*.46);
      row.push(x,y);
      if(r()<.69) pine(c,r,x,y+7,h,h*(.25+r()*.28),hue,null,false);
    }
    poly(c,hue,...row,1630,640,-395,640);
  }
  shape(c,'#86aebd','M-450 382 Q-20 267 219 367 T693 381 Q913 371 1102 328 T1650 302 V639 H-450Z');
  shape(c,'#d2e3e0','M-450 365 Q-140 262 198 375 T645 408 Q961 384 1101 340 T1650 318 V660 H-450Z');
  for (let i=0;i<39;i++) {
    const x=r()*1570-185, y=434-abs(x-CX)*.125+15*r();
    lodge(c,r,x,y,.09+.15*r(),r()<.5?1:-1,i%4);
  }
  for(let i=0;i<184;i++) {
    const x=-274+1841*r(), y=429-abs(x-CX)*.083+24*r(), h=14+64*r();
    pine(c,r,x,y,h,h*(.21+r()*.29),'#1b4758',i%3 ? '#95bfc5':null,i%3===0);
  }
  shape(c,'#81acbf','M-390 372 Q-90 293 122 406 T663 420 Q968 357 1180 391 T1710 350 V660 H-390Z');
  shape(c,'#b7d4d7','M-390 388 Q-91 306 155 426 T648 430 Q975 366 1180 402 Q1300 429 1491 335 L1640 660 H-390Z');
  for(const [x,y,s,d] of [[-112,431,.53,1],[103,422,.36,1],[320,431,.35,1],[422,431,.32,-1],[763,437,.29,-1],[906,404,.36,-1],[1017,412,.3,1],[1240,427,.5,-1],[1370,408,.49,1]]) {
    lodge(c,r,x,y,s,d,2);
  }
  clockTower(c,809,435,.91);
  for(const [x,y,s,d] of [[74,467,.5,1],[380,468,.51,1],[461,449,.4,-1],[735,467,.45,-1],[869,464,.48,-1],[1134,450,.58,1],[1298,483,.51,-1]]) {
    lodge(c,r,x,y,s,d,0);
  }
  shape(c,'#77a2b9','M-400 438 Q-10 388 270 455 T740 460 Q934 417 1170 447 T1690 435 V690 H-400Z');
  shape(c,'#d0e0df','M-400 461 Q22 410 257 469 T672 480 Q918 429 1123 461 T1690 448 V690 H-400Z');
  // Large firs staggered behind the main chalet gables.
  for(const [x,y,h] of [[-111,458,207],[19,455,130],[76,477,178],[117,505,221],[183,476,115],[318,487,135],[346,468,89],[428,484,108],[755,499,118],[777,485,81],[887,481,85],[1050,460,145],[1090,479,211],[1144,504,155],[1258,473,245],[1396,490,222]]) {
    pine(c,r,x,y,h,h*(.37+.11*r()));
  }
  lodge(c,r,101,524,.74,-1,0,fx.smoke);
  lodge(c,r,1094,498,.77,1,2,fx.smoke);
  lodge(c,r,-108,532,1.03,1,3,fx.smoke);
  lodge(c,r,1341,521,1.08,-1,1,fx.smoke);
  lodge(c,r,255,539,1.14,-1,1,fx.smoke,fx.windows);
  lodge(c,r,957,527,1.12,1,0,fx.smoke,fx.windows);
  lodge(c,r,371,503,.70,1,3,fx.smoke,fx.windows);
  lodge(c,r,838,504,.65,-1,2,fx.smoke,fx.windows);
  for(const [x,y,h] of [[22,532,185],[66,540,112],[139,547,126],[163,545,78],[325,538,95],[345,530,56],[435,518,96],[882,530,104],[901,544,66],[1053,540,133],[1118,536,174],[1202,543,210]]) {
    pine(c,r,x,y,h,h*(.36+.13*r()),'#092b39','#b8d4d5');
  }
  shape(c,'#a3c8d6','M-380 487 Q-12 464 173 531 Q252 554 381 496 Q495 452 616 482 Q794 515 832 496 Q889 534 1010 521 Q1176 473 1280 518 Q1420 462 1670 488 V662 H-380Z');
  shape(c,'#e6eee2','M-380 488 Q-6 464 173 531 Q252 554 381 496 Q445 470 509 472 Q399 484 356 523 C320 544 250 558 296 570 Q-10 529 -380 558Z');
  shape(c,'#daece6','M757 544 Q857 494 877 513 Q933 535 1035 518 Q1179 463 1280 519 Q1453 462 1678 489 V576 Q1329 528 1150 549 C1022 569 1010 523 783 562Z');
  shape(c,'#cce1e1','M-349 581 Q-36 534 235 587 C409 613 470 545 763 534 Q913 537 1089 562 Q1285 600 1590 522 V678 H-349Z');
  shape(c,'#739cb5','M-349 525 Q-130 507 195 561 Q276 577 458 572 Q310 610 547 612 Q761 639 788 594 Q985 536 1280 569 L1560 633 V677 H-349Z');
  shape(c,'#e1ebe1','M-319 532 Q70 491 318 609 Q376 634 539 600 T820 561 Q735 571 704 612 Q760 617 899 591 Q1181 510 1518 546 V677 H-319Z');
  // Rust-coloured pools of lamp light on an otherwise cold ground.
  glow(c,'#ffe1a69e',244,539,95,.22);
  glow(c,'#ffe5a4a1',964,531,99,.22);
  for(let i=0;i<153;i++) {
    const x=r()*1800-300,y=545+r()*101;
    oval(c,i%2?'#36627c31':'#fffbe556',x,y,1+r()*8,.3+r()*.92);
  }
}

// Small-scale details at the foot of the fir. Three inks per parcel keep the
// ribbon's winding direction legible at the size of the player.
function parcel(c,x,y,w,h,color,side,top,band) {
  const z=w*.26, b=w*.13;
  c.save();c.translate(x,y);
  oval(c,'#36587266',w*.58,1,w*.72,h*.18);
  rect(c,color,0,-h,w,h);
  poly(c,side,w,0,w,-h,w+z,-h-b,w+z,-b);
  poly(c,top,0,-h,w,-h,w+z,-h-b,z,-h-b);
  rect(c,band,w*.41,-h,w*.16,h);
  poly(c,band,w*.41,-h,w*.57,-h,w*.57+z,-h-b,w*.41+z,-h-b);
  rect(c,band,0,-h*.63,w,h*.14);
  poly(c,band,w,-h*.63,w,-h*.49,w+z,-h*.49-b,w+z,-h*.63-b);
  rect(c,'#4a202147',0,-h+3,w,1.5);
  line(c,top,1.6,0,-h,w,-h);
  const u=w*.49+z*.5,v=-h-b*.5;
  for(const s of [-1,1]) {
    const p=u+s*w*.28;
    c.beginPath();
    c.moveTo(u,v);
    c.bezierCurveTo(p,v-w*.45,p+s*w*.22,v+w*.02,u,v);
    c.strokeStyle=band; c.lineWidth=w*.075; c.stroke();
  }
  oval(c,band,u,v-1.8,w*.09);
  c.restore();
}
function presents(c) {
  parcel(c,504,568,33,23,'#b32e26','#772028','#e5502c','#efb34d');
  parcel(c,537,572,27,31,'#b67a3a','#82442a','#ffc869','#892329');
  parcel(c,482,574,24,18,'#226360','#143b3f','#5f9e86','#fcda8b');
  parcel(c,517,578,32,17,'#d3382a','#872127','#ff7743','#ffce6d');
  parcel(c,629,569,30,26,'#1f5e56','#12363d','#6ea78a','#fcbe52');
  parcel(c,652,575,39,22,'#b12323','#701623','#ec4b2a','#ffc04b');
  parcel(c,619,578,23,16,'#f2bc69','#ae632f','#ffdd82','#a83625');
}

function visitors(c) {
  // Two faint sets of tracks, disappearing as the snow gathers.
  for (let i=0;i<12;i++) {
    const u=799+4*i+sin(i*1.25)*2.2, v=582+i*5.3;
    oval(c,'#6291ab59',u+(i%2?3:-3),v,1.7,3,-.64);
    oval(c,'#6291ab48',u+(i%2?25:18),v,1.65,3,-.41);
  }
  c.save(); c.translate(799,577);
  // Cast shadows and the runner grooves of a Davos sled.
  poly(c,'#37648549',-23,-1,18,-3,103,19,34,14);
  oval(c,'#4c779686',0,0,24,3.4);
  oval(c,'#7396aa79',64,8,29,4,-.044);
  line(c,'#658ca64d',1.2,80,7,100,20,136,52,147,64);
  line(c,'#658ca652',1.2,70,8,92,22,126,52,139,65);
  line(c,'#733433',1.8,43,-3,43,2,48,4,82,4);
  line(c,'#3d2831',1.9,39,0,39,4,42,7,81,7);
  line(c,'#bf6435',1.65,40,0,40,4,44,6,81,6);
  for(const x of [49,70]){
    line(c,'#89422f',2.7,x,6,x+3,-3);
    line(c,'#e99f56',1,x,4,x+3,-3);
  }
  poly(c,'#e29b58',43,-3,51,-7,85,-7,77,-3);
  rect(c,'#7b352a',43,-3,35,2.5);
  line(c,'#552d2b',1,19,-22,25,-13,39,1,46,-2);
  line(c,'#743328',.9,20,-21,24,-13,43,-2);
  // Her boots and coat, then his arm resting across her shoulders.
  shape(c,'#16283c','M-17 -22 L-8 -22 L-8 -3 L-14 -2Z M-9 -20 L-3 -21 L-1 -3 L-6 -3Z');
  shape(c,'#3e272b','M-17 -11 H-11 L-10 0 L-19 0 Q-20 -2 -16 -3Z M-7 -10 L-2 -10 L-1 -2 Q0 1 -5 0Z');
  line(c,'#eed4a6',2.3,-17,-11,-11,-11);
  line(c,'#eed4a6',2.3,-7,-10,-2,-10);
  shape(c,'#861e28','M-9 -47 Q-18 -48 -19 -42 L-24 -26 L-20 -24 L-16 -30 L-21 -17 Q-14 -12 1 -16 L-3 -33 L-1 -42Z');
  shape(c,'#df3625','M-12 -46 Q-18 -46 -18 -41 L-23 -26 L-20 -25 L-15 -33 L-20 -18 Q-12 -15 -7 -18 L-8 -33 L-4 -40Z');
  line(c,'#f98637',1,-23,-27,-19,-40,-16,-44);
  line(c,'#7a2731',1,-15,-30,-5,-30);
  line(c,'#ffcb71',1.1,-19,-18,-13,-16,-6,-16);
  oval(c,'#ffe4b5',-22,-24,2.4,3);
  oval(c,'#59292a',-10,-49,7.5,9,-.15);
  shape(c,'#8d4131','M-16 -53 Q-15 -46 -18 -42 Q-10 -38 -6 -40 Q-12 -46 -10 -51Z');
  shape(c,'#f7da9a','M-18 -52 Q-18 -62 -9 -61 Q-2 -61 -2 -51Z');
  line(c,'#fff0c2',3.3,-18,-53,-3,-51);
  line(c,'#ce803f',1.3,-17,-56,-5,-55);
  oval(c,'#fff2d3',-7,-62,3.2);
  // His heavy peacoat.
  shape(c,'#192734','M0 -26 L15 -27 L17 -3 L12 -2 L8 -19 L6 -2 L0 -1Z');
  shape(c,'#512828','M0 -9 H6 V0 H-3 Q-4 -3 0 -4Z M11 -9 H16 L19 0 H12Z');
  shape(c,'#0b2637','M0 -52 Q10 -55 16 -50 L22 -26 L18 -23 L15 -30 L17 -18 Q8 -14 -3 -18 L-3 -43 Q-9 -39 -18 -42 L-18 -46 Q-4 -46 0 -52Z');
  shape(c,'#194858','M0 -50 Q7 -53 12 -50 L10 -38 L13 -19 Q5 -17 0 -19 L1 -43 Q-7 -40 -16 -43 L-15 -46 Q-6 -45 0 -50Z');
  line(c,'#a0774f',1,-15,-46,-6,-46,0,-50);
  oval(c,'#5e3227',-18,-44,2.8,2.4);
  line(c,'#092638',1,6,-43,7,-22);
  line(c,'#476570',1,4,-33,3,-23);
  oval(c,'#612f2b',20,-23,2.7,3);
  oval(c,'#4a2928',5,-57,7.2,8.3,.08);
  shape(c,'#c12c21','M-3 -60 Q-3 -69 5 -69 Q13 -69 13 -58Z');
  line(c,'#fa7943',1.9,-1,-65,10,-64);
  line(c,'#8f2527',3.4,-2,-60,13,-59);
  shape(c,'#ce3623','M-2 -53 Q3 -50 12 -53 L13 -49 Q6 -46 -3 -49Z');
  shape(c,'#cf3123','M10 -49 L15 -51 Q15 -45 22 -44 L27 -39 Q18 -38 12 -44Z');
  line(c,'#f59249',1,-2,-50,6,-49,12,-51);
  c.restore();
}

function evergreen(c,r,fx) {
  const x=CX, top=133;
  oval(c,'#4e798f6f',x,572,176,14);
  oval(c,'#3d647b9a',x,568,136,10);
  glow(c,'#fed58baf',x,568,166,.26);
  rect(c,'#542f29',x-12,321,24,244);
  rect(c,'#271d29',x-12,321,11,244);
  // Tiers are offset on opposite faces. Several overlapping sets of needles
  // keep the silhouette readable even when every light is switched off.
  for(let j=11;j>=0;j--) {
    const v=top+17+j*34.4, w=15+j*11.52, d=37+j*3.13;
    poly(c,'#082832',x,v-d,x-w*.86,v+7,x-w*.31,v+21,x,v+28,x+w*.41,v+22,x+w*.93,v+5);
    for(const s of [-1,1]) {
      c.save(); c.translate(x,v);c.scale(s,1);
      const a=w*(.95+r()*.1), k=r()*7;
      poly(c,'#082530',-4,-d+1,a*.31,-d*.54,a*.74,-d*.21,a,3+k,a*.78,4+k,a*.88,11+k,a*.64,9+k,a*.69,15+k,a*.33,11+k,a*.18,20+k,-5,20);
      poly(c,s>0?'#115053':'#0b3b41',-2,-d+4,a*.45,-d*.46,a*.81,-d*.2,a*.69,-d*.18,a*.99,k,a*.66,k-1,a*.49,-d*.16,a*.55,3,-1,-5);
      for(let q=0;q<16;q++) {
        const u=(.12+.85*r())*a, b=-d*.69*(1-u/a), z=7+r()*12;
        const ink=q%4===0?'#2c6a63':q%3===0?'#165455':'#082d36';
        poly(c,ink,u,b-3,u+z*.15,b+z*.47,u+z*.83,b+z,u+z*.28,b+z*.86,u+z*.41,b+z*1.38,u-z*.39,b+z*.73);
      }
      // A broken ribbon of snow catches the moon.
      const u=a*(.15+.34*r()), b=-d*.74*(1-u/a)-3;
      poly(c,s>0?'#76b1b2':'#467e8d',u-9,b-13,u+8,b-4,a*.77,-d*.22-6,a+6,-2+k,a*.79,-2+k,a*.69,-6,a*.61,-3,a*.44,-d*.22,u,b+7);
      poly(c,s>0?'#dfecdc':'#9fc7c9',u-7,b-12,u+10,b-6,a*.81,-d*.21-5,a+8,-4+k,a*.85,-4+k,a*.67,-12,a*.5,b+8,u,b);
      c.restore();
    }
  }
  // Near-facing boughs break the horizontal seams of the larger fans.
  const leafRand=prng(607);
  for(let j=0;j<11;j++) {
    const v=top+20+j*35.8, a=13+j*10.4;
    for(let k=0;k<14;k++) {
      const s=k%2?-1:1, u=leafRand()*a*s, b=v+leafRand()*19, d=9+leafRand()*18;
      const color=['#125151','#164646','#0d393a','#195352','#092e37'][k%5];
      poly(c,color,x+u,b-9,x+u+d*s,b,x+u+d*.49*s,b+1,x+u+d*.79*s,b+6,x+u+d*.45*s,b+4,x+u+d*.48*s,b+10,x+u+d*.17*s,b+5,x+u-d*.2*s,b+8);
      if (k%3===1 && j>1) poly(c,'#39756e',x+u,b-6,x+u+d*.57*s,b-2,x+u+d*.24*s,b-1);
    }
  }
  // Ten staggered garlands. Each one is a real mixer channel.
  for (let j=0;j<10;j++) {
    const n=4+2*j, span=10.8+j*12.6, anchor=166+38.5*j;
    const points=[];
    for(let k=0;k<n;k++) {
      const p=2*k/(n-1)-1;
      const u=x+p*span, v=anchor+(.47-p*p)*(11+j*.98)+p*(j%2?6:-7)+r()*3;
      points.push(u,v);
      const color=(j*7+k)%5===0 ? 1 : (j*7+k)%7===1 ? 2 : 0;
      fx.bulbs.push({x:u,y:v,r:2.2+r()*1.1+j*.055,channel:tracks[j],phase:r()*TAU,color});
    }
    for(const [index,s] of [[0,-1],[points.length-2,1]]) {
      const x=points[index],y=points[index+1];
      poly(c,'#103d3f',x-15*s,y-9,x+7*s,y-1,x+1*s,y,x+4*s,y+3,x-6*s,y+1,x-4*s,y+5,x-20*s,y+7);
      poly(c,'#568b91',x-15*s,y-8,x+6*s,y-1,x-3*s,y-2,x-8*s,y-4,x-12*s,y-4);
    }
    line(c,'#92673b',1.55,...points);
    line(c,'#ecc15f88',.75,...points);
  }
  const ornamentRand=prng(303);
  const ornaments=[];
  for (let j=0;j<110;j++) {
    const p=.11+.89*ornamentRand(), span=114*p, u=x+(ornamentRand()*2-1)*span, v=top+p*393;
    const red=j%3!==2, rad=3.1+ornamentRand()*3.75+p*2.5;
    if (ornaments.some(([a,b,o])=>(a-u)**2+(b-v)**2<(rad+o+5)**2)) continue;
    if (fx.bulbs.some(b=>(b.x-u)**2+(b.y-v)**2<(rad+4.1)**2)) continue;
    ornaments.push([u,v,rad]);
    line(c,'#cea15a',.9,u,v-rad-4,u,v-rad);
    rect(c,'#eabb5c',u-1.6,v-rad-1,3.2,3);
    oval(c,'#041d22b0',u+1.7,v+2.8,rad+.8);
    oval(c,vertical(c,v-rad,rad*2,red?'#ff8151':'#fff5a8',red?'#eb3b27':'#f5b543',red?'#7c1424':'#b35d26'),u,v,rad);
    oval(c,'#fff6bf',u-rad*.3,v-rad*.52,rad*.28,rad*.16,-.47);
    oval(c,'#ffe9a886',u+rad*.43,v+rad*.51,rad*.17,rad*.09,-.64);
  }
  presents(c);
  visitors(c);
  // The little fluted, folded foil star.
  const y=119;
  rect(c,'#d39238',x-2,y+14,4,21);
  star(c,x,y,31,5,'#ffd773',.446);
  for(let i=0;i<5;i++){
    const a=TAU*i/5;
    poly(c,i%2?'#db7731':'#eda337',x,y,x+sin(a)*31,y-cos(a)*31,x+sin(a+Math.PI/5)*13.8,y-cos(a+Math.PI/5)*13.8);
  }
  star(c,x,y,18,5,'#ffec89',.45);
  glow(c,'#ffaf3f8c',x,y,67);
}

function cab(c) {
  // Suspension, rollers, clamping plate.
  line(c,ink,5,-1,3,-3,27,7,42,7,54);
  line(c,'#71878c',1,-2,4,-4,28,5,42);
  line(c,ink,6,-14,-5,10,3);
  for(const u of [-11,7]) {
    oval(c,ink,u,u*.35,4.3);
    oval(c,'#92a5a1',u,u*.35,1.7);
  }
  c.translate(0,40);
  line(c,ink,4,-16,10,-3,6,12,6,20,10);
  shape(c,'#781e2c','M-42 19 L-37 11 L24 9 L40 14 Q46 31 45 57 L35 72 L17 76 L-32 75 Q-46 57 -42 19Z');
  shape(c,'#e23629','M-42 17 L22 14 L25 52 L19 72 L-34 71 Q-45 48 -42 17Z');
  shape(c,'#ac1f26','M24 15 L40 17 Q46 38 43 55 L34 69 L19 72 L25 53Z');
  poly(c,'#f46238',-42,18,-36,10,22,9,42,14,22,19);
  line(c,'#fff0ce',3,-42,50,24,51,43,49);
  line(c,'#431e26',2,-33,73,16,74,35,71);
  poly(c,ink,-40,22,-36,18,18,18,20,47,-40,46);
  poly(c,ink,25,19,38,20,42,45,27,47);
  poly(c,'#feb961',-37,23,-35,21,15,21,17,44,-37,43);
  poly(c,'#bb713d',28,22,36,23,39,43,29,44);
  for(const u of [-28,-11,6]) {
    oval(c,'#492936',u,34+cos(u),4.2);
    oval(c,'#492936',u,43,6.4,5);
    oval(c,'#492936',u+.5,29.6+cos(u),1.55);
  }
  line(c,ink,3.2,-20,19,-20,45);
  line(c,ink,3.2,-2,19,-2,45);
  poly(c,'#fffde453',-36,22,-17,22,-31,38,-36,38);
  poly(c,'#fffde468',1,21,14,21,0,39);
  shape(c,ice,'M-38 11 Q-35 6 -25 7 L10 6 Q29 4 39 13 L17 11Z');
  // Enamel trim and a small white cross.
  rect(c,cream,-13,56,4,12); rect(c,cream,-17,60,12,4);
  rect(c,'#fe9865',-35,54,19,1);
  rect(c,'#fe9865',-1,54,18,1);
}

function foreground(c,r,left,right,fx) {
  // Evergreen curtains and a cut-timber fence.
  for (const s of [-1,1]) {
    const edge=s===1?right:left;
    for (const [u,y,h,a] of [[-96,558,288,.43],[-19,570,374,.39],[42,589,289,.43],[79,603,161,.48],[7,605,224,.49]]) {
      pine(c,r,edge-u*s,y,h,h*a,'#072831','#accfd1');
    }
    c.save();c.translate(edge,0);c.scale(-s,1);
    shape(c,'#7098af','M-119 505 C24 505 160 573 355 610 Q513 638 576 665 H-119Z');
    shape(c,'#c4dce0','M-119 501 C41 526 139 575 351 606 L488 645 Q226 599 96 586 Q-8 568 -119 597Z');
    shape(c,'#e5f1e5','M-83 515 Q120 561 346 621 Q200 598 168 602 Q58 577 -83 584Z');
    const fy=u=>551+.28*u;
    for(const d of [0,26]) {
      line(c,'#552e31',10,-63,fy(-63)+d,310,fy(310)+d);
      line(c,'#9a4a36',4,-63,fy(-63)+d-4,310,fy(310)+d-4);
      line(c,'#f0f1e5',5,-63,fy(-63)+d-7,310,fy(310)+d-7);
    }
    for(let j=0;j<4;j++) {
      const u=26+j*93,y=fy(u);
      rect(c,'#4b2c33',u-7,y-20,14,110);
      rect(c,'#ad5b40',u-6,y-20,6,110);
      oval(c,'#f4f0df',u,y-21,10,4);
      if(j===3)break;
      const path=[];
      for(let k=0;k<9;k++){
        const v=k/8,x=u+93*v,t=fy(x)+12*sin(Math.PI*v)-12;
        path.push(x,t);
        if(k%2)fx.fence.push([edge-x*s,t+3,r()*TAU]);
      }
      line(c,ink,1.4,...path);
    }
    c.restore();
  }
}
function mottling(w,h,r) {
  const tile=sheet(433,389), c=tile.getContext('2d');
  const pixels=c.createImageData(tile.width,tile.height);
  for(let i=0;i<pixels.data.length;i+=4) {
    const v=r()-.48;
    pixels.data[i]=v>0?255:6;
    pixels.data[i+1]=v>0?244:24;
    pixels.data[i+2]=v>0?219:35;
    pixels.data[i+3]=abs(v)*42;
  }
  c.putImageData(pixels,0,0);
  const plate=sheet(w,h), p=plate.getContext('2d');
  rect(p,p.createPattern(tile,'repeat'),0,0,w,h);
  p.translate(w/2,h/2);p.scale(w,h);
  const vignette=p.createRadialGradient(0,0,.32,0,0,.74);
  vignette.addColorStop(0,'#00092000');vignette.addColorStop(1,'#000a2468');
  rect(p,vignette,-.5,-.5,1,1);
  return plate;
}
function starscape(w,h) {
  const scale=h/H, span=w/scale, left=CX-span/2, right=CX+span/2;
  const r=prng(12241984);
  const fx={stars:[],smoke:[],windows:[],bulbs:[],fence:[],flakes:[]};
  function layer(paint,x0=left-36,y0=0,x1=right+36,y1=H) {
    const el=sheet((x1-x0)*scale,(y1-y0)*scale);
    const c=el.getContext('2d');
    c.setTransform(scale,0,0,scale,-x0*scale,-y0*scale);
    c.lineCap='round';c.lineJoin='round';
    paint(c);
    return {el,x:x0,y:y0};
  }
  const skyLayer=layer(c=> sky(c,r,fx.stars));
  const peaks=layer(c=>mountains(c,r),undefined,55);
  const town=layer(c=>village(c,r,fx),undefined,166);
  const tree=layer(c=>evergreen(c,r,fx),396,42,961,640);
  const front=layer(c=>foreground(c,prng(84),left,right,fx),undefined,150);
  const gondola=layer(c=>cab(c),-52,-12,53,122);
  const grain=mottling(w,h,r);
  for(let i=0;i<Math.floor(span*.47);i++){
    const z=r()**2;
    fx.flakes.push([r()*(span+66),r()*(H+46),z,r()*TAU,15+r()*19+54*z,.32+1.47*z+r()*.5]);
  }
  const glowSprites = ['#ff9e27','#ff4a25','#fff7b2','#a8fffb'].map(color=>{
    const a=sheet(96,96),c=a.getContext('2d');
    glow(c,color+'44',48,48,48);glow(c,color+'94',48,48,26);glow(c,color+'de',48,48,14);
    return a;
  });
  return {w,h,scale,span,left,fx,skyLayer,peaks,town,tree,front,gondola,grain,glowSprites};
}

// A phrase of the chime melody sends a little gold spark down to the topper.
// The diminishing trail is evaluated on the same beat curve as its head.
function shootingStar(c,beat,hook,bloom,dx) {
  const phase=mod(beat,16)/3;
  if(!hook || phase>1.3)return 0;
  const px=k=>CX+235*(1-k)+dx*k, py=k=>19+100*k*k;
  const k=min(phase,1), x=px(k), y=py(k);
  const opacity=clamp(phase*10)*clamp((1.3-phase)*3.34)*clamp(sqrt(hook)*1.6);
  const span=min(k,.37-(phase-k));
  const path=[];
  for(let i=0;i<=13;i++) {
    const u=k-span*i/13;
    path.push(px(u),py(u)-2.35*(1-i/13));
  }
  for(let i=13;i>=0;i--) {
    const u=k-span*i/13;
    path.push(px(u),py(u)+2.35*(1-i/13));
  }
  c.globalAlpha=opacity*.91;
  poly(c,'#ffde7f',...path);
  for(let j=1;j<=9;j++) {
    const u=k-j*span/10;
    c.globalAlpha=opacity*(1-.091*j);
    const size=1.2+1.9*(.5+.5*cos(u*62));
    flare(c,px(u),py(u)+sin(8*j+u*3)*(2+2*j),size,'#fff3be');
  }
  bloom(0,x,y,35,opacity*.98);
  c.globalAlpha=opacity;
  flare(c,x,y,10+hook*4,'#fff9d7');
  c.globalAlpha=1;
  return opacity*clamp((phase-.92)*12.5);
}

export function createWinter(canvas) {
  const c=canvas.getContext('2d');
  let art;
  return function draw({time=0,beat=0,levels={},active={},playing=false}={}) {
    const {width:w,height:h}=canvas;
    if(!w || !h)return;
    if(!art || art.w!==w || art.h!==h)art=starscape(w,h);
    const {scale,span,left,fx,glowSprites}=art;
    const t=time, enabled=k=>active[k]!==false;
    const strength=k=>enabled(k)&&playing?clamp(levels[k]||0):0;
    const kick=strength('kick'), snare=strength('snare'), bells=strength('bells'), hats=strength('hats');
    const hook=strength('hook'), keys=strength('keys'), voice=strength('voice');
    const choir=strength('choir'), bass=strength('bass'), pad=strength('pad');
    const travel=sin(t*.19)*.69+sin(t*.113)*.31;
    const near=travel*22, fir=travel*12, town=travel*7, far=travel*2;
    c.save();
    c.setTransform(scale,0,0,scale,-left*scale,0);
    function stamp(layer,dx) {
      c.drawImage(layer.el,layer.x+dx,layer.y,layer.el.width/scale,layer.el.height/scale);
    }
    function bloom(i,x,y,r,alpha=1) {
      c.globalAlpha=clamp(alpha);
      c.drawImage(glowSprites[i],x-r,y-r,2*r,2*r);
      c.globalAlpha=1;
    }
    stamp(art.skyLayer,0);
    // The pad opens the reflected light in the high clouds.
    if(pad>0) {
      bloom(2,855,104,186+pad*65,pad*.32);
      bloom(3,340,174,208,pad*.14);
    }
    for(const [x,y,r,a] of fx.stars) {
      const shimmer=r>=6?bells:hats;
      const light=(.74+.25*cos(t*1.41+a))*(.76+1.13*shimmer);
      flare(c,x,y,r*light,'#ffefbf');
      if(r>5)bloom(3,x,y,r*2.2*light,.45+.55*shimmer);
    }
    const landing=shootingStar(c,beat,hook,bloom,fir);
    stamp(art.peaks,far);
    // Gondolas descend at a uniform speed along a slightly sagging cable.
    c.save();c.translate(town*.65,0);
    const cable=x=>28+x*.34+.000066*x*(635-x);
    const wire=[];
    for(let x=-600;x<=600;x+=12)wire.push(x,cable(x));
    line(c,'#082036',2.4,...wire);
    for(let x=600-mod(364-t*21,586);x>left-68;x-=586) {
      const y=cable(x);
      c.save();
      c.translate(x,y); c.rotate(.029*sin(t*1.62)+.006*sin(t*4.62));
      stamp(art.gondola,0);
      const glint=(.5+.5*sin(t*1.09))**5;
      bloom(2,-25,58,26,glint*.83+.15);
      flare(c,-25,58,3+12*glint+6*hook,cream);
      c.restore();
    }
    c.restore();
    stamp(art.town,town);
    if(bells>0) {
      bloom(0,802+town,379,42+14*bells,.68*bells);
      flare(c,804+town,255,2+8*bells,'#fff3be');
    }
    for(const [x,y,s] of fx.smoke) {
      for(let i=0;i<19;i++) {
        const z=mod(t*.138+i/19+x,1), breeze=sin(z*8-t*1.3+x);
        const u=x+town+s*(z*37+z*breeze*14),v=y-z*76*s;
        c.globalAlpha=(1-z)*.161*clamp(z*16);
        oval(c,'#ecf3e6',u,v,(5+z*9)*s,(5+z*7)*s,-.3);
      }
      c.globalAlpha=1;
    }
    for(const [x,y,r] of fx.windows) {
      const v=x<CX?keys:voice;
      bloom(0,x+town,y,r*(1.6+v*1.6),.24+.49*v+.05*sin(t*3+x));
    }
    // The low register reflects off the snow, beneath the branches.
    if(bass>0) {
      c.save(); c.translate(CX+fir,567); c.scale(1,.2);
      bloom(0,0,0,234+bass*51,.62*bass);
      c.restore();
    }
    stamp(art.tree,fir);
    c.save();c.translate(fir,0);
    // The chime hits the foil star. Backing voices bring out its long rays.
    const starPower=.52+.39*bells+.56*hook+.18*voice+.33*choir;
    bloom(0,CX,119,82*starPower,.74);
    bloom(2,CX,119,36*starPower,.81);
    const rays=max(choir,landing);
    if(rays>0) {
      bloom(2,CX,119,173,.49*rays);
      c.save();c.translate(CX,119);c.rotate(t*.084);
      c.globalAlpha=.68*rays;
      star(c,0,0,45+rays*31,8,'#ffdf86',.063);
      c.restore();
    }
    flare(c,CX,119,11+12*starPower,'#fffad2');
    for(const b of fx.bulbs) {
      const power=strength(b.channel);
      if(!enabled(b.channel) || (playing && power<.022)) {
        oval(c,'#876e4a',b.x,b.y,2.2);
        continue;
      }
      const pulse=playing?.10+power*1.64:.68+.22*sin(t*2.5+b.phase);
      const rad=b.r*(playing ? .48+power*1.12 : .86)*(b.channel==='hook'&&power>.03&&Object.values(active).filter(Boolean).length===1 ? 1.46 : 1);
      bloom(b.color,b.x,b.y,b.r*(4.9+pulse*2.62),playing?clamp(power*2.2):.81);
      oval(c,['#ffbe36','#ff4d24','#ffefac'][b.color],b.x,b.y,rad);
      oval(c,b.color===1?'#ffc67a':'#fff7c6',b.x-.35,b.y-.45,rad*.68);
      const spark=clamp((power-.12)*1.5)*clamp((sin(b.phase+beat*.52)-.51)*2.3);
      if(spark>.04)flare(c,b.x,b.y,rad*(.8+spark*2.48),'#fff8cf');
    }
    c.restore();
    stamp(art.front,near);
    for(const [x,y,phase] of fx.fence) {
      const response = x<CX ? kick : snare;
      const v=.36+response*.81+sin(t*2+phase)*.18;
      bloom(0,x+near,y,19+16*v,.59+v*.32);
      oval(c,'#ffe59b',x+near,y,2.1+v*1.24);
    }
    // Falling flakes are regenerated analytically so arbitrary seeking is exact.
    for(const [u,v,z,a,s,r] of fx.flakes) {
      const px=left-33+mod(u+t*(6+z*13)+sin(t*.88+a)*13+sin(t*.31)*18*z+near*z,span+66);
      const py=-23+mod(v+t*s+4*cos(t*.79+a),H+46);
      c.globalAlpha=clamp(.25+.49*z+sin(t*1.6+a)*.14+(z<.32?hats*.16:0));
      oval(c,'#fffbe9',px,py,r,r*(1.06+z*.37),-.22-.21*sin(t*.74+a));
    }
    c.globalAlpha=1;
    c.setTransform(1,0,0,1,0,0);
    c.drawImage(art.grain,0,0);
    c.restore();
  };
}
