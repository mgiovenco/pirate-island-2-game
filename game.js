(() => {
'use strict';
const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas'), c = canvas.getContext('2d');
const W = 1920, H = 1280, tau = Math.PI*2;
const crew=new Image(), coveArt=new Image(), riftArt=new Image(), wildlife=new Image(), coasts=new Image(), depths=new Image();
crew.src='crew.png'; coveArt.src='cove.png'; riftArt.src='rift.png'; wildlife.src='wildlife.png';
coasts.src='coasts.png'; depths.src='depths.png';
const beasts=new Image(),galleon=new Image();
beasts.src='beasts.png';galleon.src='galleon.png';
const reefs=new Image(),barArt=new Image();
reefs.src='reefs.png';barArt.src='inn.png';
const worldW=28950,worldH=13900;
const islands=[
  [3200,1900,'Skull Cove',1.283],
  [9320,6650,'Fang Isle',2.4],[1060,5330,'Port Ruby'],[1950,12000,'Crystal Rift',2.038]
].map(([x,y,name,size=1])=>({x,y,name,size}));
const [cove,jungle,town,crystal]=islands;
let inBar=false;
const doorway={x:town.x,y:town.y-185};
const inTown=()=>!aboard&&(hero.island===town||hero.island===plunder||hero.island===quay);
const atBar=()=>inTown()&&dist(hero,doorway)<118;
const dock={x:town.x,y:town.y+355};
const nearPort=()=>aboard&&radius(ship,town)<1.29;
let hull=10, shield=0, venom=0, boss, predators=[], landing=null;
let cx=0,cy=0;
const keys = new Set(), stick = $('stick');
const random = n => Math.random()*n;
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const limit = (x,a,b) => Math.max(a,Math.min(b,x));
const shipScale=1.7, shipMargin=142*shipScale;
const tiny={x:960,y:615,size:1,name:'Palm Key',scenery:true};
const homeBerth={...local(tiny,378,402),angle:Math.PI/2};
const ship = {...homeBerth}, hero = {x:0,y:0,face:1};
let aboard=true, live=false, paused=false, hp=5, time=0, cooldown=0, safe=0;
let dx=0,dy=0,walk=0,swing=0,flash='',until=0;
let enemies=[], marks=[], shots=[], sparks=[];
const near = () => marks.find(m=>!m.found && dist(hero,m)<105);
const count = () => marks.filter(m=>m.found).length;
const cleared = island=>(island!==volcano||admiral.life<=0)&&!marks.some(m=>m.island===island&&!m.found);
const tell = msg => { flash=msg; until=time+2; };

const contours=[
 [[35,270],[60,183],[99,126],[162,76],[289,37],[376,21],[460,44],[542,91],[633,87],[699,139],[715,183],[610,157],[468,138],[353,150],[272,192],[229,239],[254,291],[307,327],[401,385],[468,391],[565,368],[628,351],[696,346],[608,421],[467,470],[333,481],[168,448],[75,372],[38,319]],
 [[17,233],[72,216],[120,232],[152,213],[89,162],[101,145],[40,83],[62,66],[166,112],[203,95],[272,158],[284,59],[316,87],[346,39],[390,12],[433,35],[463,92],[505,63],[474,174],[529,159],[575,111],[614,135],[704,98],[676,164],[646,204],[707,243],[751,223],[700,270],[630,300],[551,312],[613,384],[688,434],[515,408],[413,371],[378,404],[358,467],[305,484],[353,403],[340,372],[235,421],[260,372],[54,408],[190,309],[90,290]],
 [[95,83],[660,83],[674,287],[420,302],[420,465],[354,465],[354,300],[95,296]],
 [[42,490],[151,411],[211,393],[243,349],[142,342],[252,290],[307,243],[281,211],[169,198],[78,218],[169,168],[360,114],[388,82],[331,77],[468,47],[541,26],[579,48],[728,34],[636,101],[580,127],[474,188],[586,180],[721,188],[613,236],[474,275],[438,310],[505,339],[400,356],[310,391],[195,439]],
 [[464,402],[573,345],[643,334],[656,380],[594,414],[500,449],[514,424]]
];
const volcano={x:16800,y:4930,size:2.85,name:'Mount Cinder'};
// Plaza coordinates match the town painting. The pier opens onto the south promenade.
const portArt=new Image(),localsArt=new Image();
portArt.src='plunder.png';localsArt.src='locals.png';
const plunder={name:'Port Plunder',x:16800,y:8500,size:1.6};
function plaza(x,y){
  return {x:plunder.x+(x-768)*plunder.size,y:plunder.y+(y-487)*plunder.size};
}
const pier=plaza(768,929);
const visiting=()=>!aboard&&hero.island===plunder;
const nearPlunder=()=>aboard&&radius(ship,plunder)<1+(shipMargin+25)/650;
// All plaza choreography uses the painting's coordinates and the game clock.
const festivities=[
  {id:'splash',action:'Splash',line:'Splash the gold fountain',message:'Gold shower! Here come the looters!',duration:5},
  {id:'jig',action:'Encore',line:'Ask for an encore',message:'All hands on the dance floor!',duration:7},
  {id:'knock',action:'Knock',line:'Knock on the barrel',message:'You woke the sailor and startled the chickens!',duration:5}
];
let showInPort=null;
function portAction(){
  if(!visiting()||canBoard()||showInPort)return null;
  const x=(hero.x-plunder.x)/plunder.size+768,y=(hero.y-plunder.y)/plunder.size+487;
  if(Math.hypot(x-454,y-550)<105)return festivities[1];
  if(Math.hypot(x-1044,y-480)<102)return festivities[2];
  if(Math.hypot((x-768)/183,(y-415)/130)<1.4)return festivities[0];
  return null;
}
function stayInPlaza(p){
  let x=(p.x-plunder.x)/plunder.size+768;
  let y=(p.y-plunder.y)/plunder.size+487;
  if(y>734&&Math.abs(x-768)>45)y=734;
  x=limit(x,252,1270);y=limit(y,248,950);
  const dx=(x-768)/183,dy=(y-415)/130,d=Math.hypot(dx,dy);
  if(d<1){x=768+183*dx/(d||1);y=415+130*dy/(d||1)}
  Object.assign(p,plaza(x,y));
}
function drawPlunder(){
  if(Math.abs(plunder.x-cx-W/2)>2450||Math.abs(plunder.y-cy-H/2)>1750)return;
  const origin=plaza(0,0),t=time;
  c.save();c.translate(origin.x,origin.y);c.scale(plunder.size,plunder.size);
  const age=showInPort?t-showInPort.start:0;
  const effect=showInPort?.id;
  const blend=showInPort?limit(Math.min(age,showInPort.duration-age)/.85,0,1):0;
  const splash=effect==='splash'?blend:0,jig=effect==='jig'?blend:0,wake=effect==='knock'?blend:0;
  function actor(img,crop,x,y,h,flip,tilt,bob){
    h*=1.25/plunder.size;
    const w=h*crop[2]/crop[3];
    c.save();c.translate(x,y);c.scale(flip,1);
    c.fillStyle='#58190755';c.beginPath();c.ellipse(0,0,w*.4,8,0,0,tau);c.fill();
    c.translate(0,bob);c.rotate(tilt);c.drawImage(img,...crop,-w/2,-h,w,h);c.restore();
  }
  const cast=[[20,0,609,618],[660,0,594,618],[0,624,650,630],[667,621,587,633]];
  const beat=t*7.6;
  for(const [x,y] of [[162,90],[348,111]]){
    for(let j=0;j<12;j++){
      const f=(t*.75+j/12)%1;
      c.globalAlpha=1-f;
      circle(x+19*Math.sin(j*12)+f*40,y-120*f,2+3*(1-f),j%2?'#fff793':'#ff7325');
    }
  }
  c.globalAlpha=1;
  for(let j=0;j<9;j++){
    const f=(t*.83+j/9)%1;
    circle(767+Math.sin(j*4)*82*f,341-186*f*(1-f),3.5,'#fffb92');
  }
  if(splash){
    // Arcing coins are decorative. They never enter the treasure inventory.
    c.save();c.globalAlpha=splash;
    for(let j=0;j<32;j++){
      const f=(age*1.2+j/32)%1,side=j%2?1:-1;
      const x=768+side*(110+105*Math.sin(j*7)**2)*f;
      const y=345-4*f*(1-f)*(100+j%5*17)+65*f;
      circle(x,y,6,'#ad5719');circle(x,y-1,5,'#ffcf35');circle(x-1,y-3,2,'#fffcca');
    }
    c.restore();
  }
  // A round table for the sailor's jig.
  c.fillStyle='#683019';
  for(const x of [905,989])c.fillRect(x,604,13,46);
  c.strokeStyle='#4c2316';c.lineWidth=5;
  for(const y of [614,603]){
    c.beginPath();c.ellipse(948,y,85,25,0,0,tau);
    c.fillStyle=y===614?'#9f4c1e':'#f09a42';c.fill();c.stroke();
  }
  c.strokeStyle='#ae5928';c.lineWidth=2;
  for(const y of [-16,-6,6,16]){
    const span=Math.abs(y)>10?59:78;
    c.beginPath();c.moveTo(948-span,603+y);c.lineTo(948+span,603+y);c.stroke();
  }
  c.strokeStyle='#4c2316';c.lineWidth=4;
  for(const side of [-1,1]){
    const a=t*1.1+side;
    const hop=Math.abs(Math.sin(beat+side*.65));
    const run=side*374+125*Math.sin(a);
    actor(side<0?localsArt:traders,side<0?cast[0]:[0,0,620,615],
      768+run*(1-splash)+side*(176+12*Math.sin(beat))*splash,319+88*splash-36*jig,91,
      splash? -side:Math.sign(Math.cos(a))||1,.09*Math.sin(beat),-(10+35*splash+19*jig)*hop);
    actor(side<0?traders:localsArt,side<0?[640,0,614,620]:cast[1],
      768+side*448+21*Math.sin(a)-side*30*jig,503-46*jig,114,-side,.24*Math.sin(a*2),-39*jig*hop);
    actor(castArt,side<0?[730,53,437,590]:[66,652,501,602],
      768+side*180+32*Math.cos(beat/2)-side*103*jig,(side<0?627:600)+38*jig,107,
      jig&&Math.cos(beat/2)<0?side:-side,(.2+.25*jig)*Math.sin(beat),-(19+37*jig)*hop);
  }
  actor(localsArt,cast[3],454,571,110,1,.09*Math.sin(beat),-5*Math.abs(Math.sin(beat)));
  c.font='bold 29px Georgia';c.fillStyle='#512453';c.fillText('♫',493,459+8*Math.sin(beat));
  if(jig){
    c.save();c.fillStyle='#542837';c.font='bold 28px Georgia';
    for(let n=0;n<12;n++){
      const f=(age*.8+n/12)%1;
      c.globalAlpha=jig*Math.sin(f*Math.PI);
      c.fillText(n%2?'♫':'♪',454+640*f,471+77*Math.sin(f*tau*2+age*3));
    }
    c.restore();
  }
  actor(localsArt,cast[2],768+434*Math.sin(t*.39),725,119,Math.cos(t*.39)>0?1:-1,.045*Math.sin(beat),-(4+26*jig)*Math.abs(Math.sin(beat)));
  // A napping sailor and three chickens darting around the square.
  c.save();c.translate(1045,437-8*wake-18*wake*Math.abs(Math.sin(beat)));
  c.rotate(wake*.18*Math.sin(beat));
  c.drawImage(castArt,601,728,653,491,-57,-64+2*Math.sin(t*2),114,86);
  if(wake){
    c.globalAlpha=wake;c.fillStyle='#fff8b2';c.strokeStyle='#5a2515';
    c.font='bold 42px Georgia';c.strokeText('?!',-15,-67);c.fillText('?!',-15,-67);
  }
  c.restore();
  c.fillStyle='#a85425';c.beginPath();c.roundRect(1004,451,80,69,18);c.fill();c.stroke();
  c.fillStyle='#ca7b37';c.beginPath();c.ellipse(1044,454,38,9,0,0,tau);c.fill();c.stroke();
  c.fillStyle='#76381b';
  for(const x of [1019,1044,1069])c.fillRect(x,462,4,51);
  for(const y of [463,500]){
    c.fillStyle='#ffbb47';c.fillRect(1002,y,84,8);c.strokeRect(1002,y,84,8);
    c.fillStyle='#72401b';
  }
  for(let j=0;j<3;j++){
    const a=t*1.5+j*.34;
    const scramble=age*3+j*tau/3;
    const x=888+208*Math.sin(a),y=590+32*Math.cos(a*2)+j*22;
    c.save();c.translate(x*(1-wake)+(1044+123*Math.cos(scramble))*wake,
      y*(1-wake)+(492+94*Math.sin(scramble))*wake-(6+38*wake)*Math.abs(Math.sin(beat+j)));
    c.scale(Math.cos(a)>0?1:-1,1);
    c.scale(.8+j*.15,.8+j*.15);
    circle(-13,-3,7,['#98491e','#363554','#ea9740'][j]);circle(0,0,12,'#ffebbc');circle(0,-2,9,['#fffef2','#b56836','#ffe04e'][j]);
    circle(10,-18,5,'#db3016');circle(17,-9,4,'#f37718');circle(10,-10,7,'#fff');circle(12,-11,2,'#332014');
    c.restore();
  }
  c.restore();
}
const quay={name:'Merchant’s Quay',x:17750,y:1260,size:1};
const quayArt=new Image(),traders=new Image();
quayArt.src='quay.png';traders.src='traders.png';
const atQuay=()=>!aboard&&hero.island===quay;
const nearQuay=()=>aboard&&radius(ship,quay)<1+(shipMargin+25)/650;
const gangway={x:quay.x-14,y:quay.y+408};
const stalls=[
  {x:quay.x-315,y:quay.y-24,label:'Bananas · Full heal'},
  {x:quay.x+396,y:quay.y-24,label:'Cannonballs'}
];
const seller=()=>atQuay()&&stalls.find(s=>dist(hero,s)<158);
let goldShots=0;
function walkQuay(p){
  const onDock=p.y>quay.y+235&&Math.abs(p.x-gangway.x)<55;
  p.x=onDock?limit(p.x,gangway.x-45,gangway.x+45):limit(p.x,quay.x-359,quay.x+436);
  p.y=limit(p.y,quay.y-50,quay.y+(onDock?430:235));
}
function drawQuay(){
  if(Math.abs(quay.x-cx-W/2)>1800||Math.abs(quay.y-cy-H/2)>1250)return;
  c.save();c.textAlign='center';c.font='bold 28px Georgia';c.lineWidth=7;
  stalls.forEach(({x,y,label},n)=>{
    c.drawImage(traders,n*627,621,627,633,x-66,y-117+3*Math.sin(time*3+n),132,134);
    c.strokeStyle='#4c2716';c.fillStyle='#fff6ba';
    c.strokeText(label,x,y-132);c.fillText(label,x,y-132);
  });
  eastSprite(15,quay.x,quay.y-42,132);
  c.strokeText('Shipwright',quay.x,quay.y-132);c.fillText('Shipwright',quay.x,quay.y-132);
  const phase=time*.7;
  token(1,quay.x+266*Math.sin(phase),quay.y+112-6*Math.abs(Math.sin(time*7)),102,Math.cos(phase)>0?1:-1);
  c.restore();
}
function trade(stall){
  if(stall===stalls[0]){
    if(hp>=5){tell('Already at full health!');return}
    hp=5;tell('Fully healed! All five hearts restored.');
    burst(hero,'#74ff99',18);
  }else{
    goldShots=5;tell('5 gold shots · Double damage at sea!');
  }
  burst(stall,'#ffdb4b',12);
}
const refuge={name:'Rainbow Falls',x:12500,y:1430,size:2};
const rainforest=new Image();
rainforest.src='rainforest.png';
const falls=new Image(),fauna=new Image();
falls.src='falls.png';fauna.src='fauna.png';
const glacier={name:'Snowcap Sound',x:9600,y:11100,size:1.25*Math.SQRT2};
const iceArt=new Image(),polarArt=new Image();
iceArt.src='glacier.png';polarArt.src='polar.png';
const exploring=()=>!aboard&&(hero.island===refuge||hero.island===glacier);
const polarSpecies=['Polar bear','Penguin','Seal'],polarSeen=new Set();
const polarCrops=[[0,30,565,447],[566,22,395,463],[970,120,566,367],
  [45,533,426,480],[550,533,391,480],[959,535,562,462]];
// Each family shares a sighting even when its members use different artwork.
const colony=[
  [0,430,363,190,124,.41],[3,301,481,96],[3,426,473,83],
  [0,886,304,163,116,.35],[3,1080,403,91],
  [1,600,613,99,141,.74],[4,520,646,69,141,.74],[4,459,654,64,141,.74],
  [1,894,672,108,82,.64],[4,948,698,74,82,.64],
  [2,1240,489,145,65,.55],[5,1140,569,122],[2,296,726,134,64,.6],
  [5,708,820,113],[1,801,452,94,119,.56]
].map(([sprite,x,y,h,range=0,speed=0])=>({sprite,id:sprite%3,x,y,h,range,speed}));
function drawGlacier(){
  const width=1680*glacier.size,height=1216*glacier.size;
  if(Math.abs(glacier.x-cx-W/2)>(W+width)/2||Math.abs(glacier.y-cy-H/2)>(H+height)/2)return;
  for(const a of colony){
    const {x,y}=animalPosition(a),crop=polarCrops[a.sprite];
    const t=time*a.speed,beat=time*7+a.x;
    const w=a.h*crop[2]/crop[3];
    c.save();c.translate(x,y);c.scale((a.range?Math.cos(t):768-a.x)<0?-1:1,1);
    c.fillStyle='#14428b40';c.beginPath();c.ellipse(0,a.h*.42,w*.42,10,0,0,tau);c.fill();
    if(a.id===1){c.rotate(.16*Math.sin(beat));c.translate(0,-7*Math.abs(Math.cos(beat)))}
    else c.rotate(.045*Math.sin(beat*(a.id===2?.5:.35)));
    c.drawImage(polarArt,...crop,-w/2,-a.h/2,w,a.h);
    c.restore();
  }
  for(let n=0;n<540;n++){
    const x=glacier.x-width/2+(n*457+time*33)%width+26*Math.sin(n+time);
    const y=glacier.y-height/2+(n*127+time*(48+n%55))%height;
    circle(x,y,2+n%4,'#ffffffbd');
  }
}
const species=['Scarlet macaw','Toucan','Sloth','Llama','Capybara','Flamingo',
  'Golden lion tamarin','Red-eyed tree frog','Blue morpho butterfly','Tapir','Jaguar cub'];
const seen=new Set();
// Positions use the forest painting's pixels. Keep the animals at player scale.
const residents=[
  [0,745,400,117,235,.48],[0,972,198,98,241,.45],
  [1,220,291,125],[1,1160,458,111],[2,583,253,161],[2,1340,400,146],
  [3,742,530,148,110,.42],[3,1174,799,136,90,.51],
  [4,680,676,107,53,.56],[4,903,274,89,55,.57],
  [5,717,249,126],[5,970,561,112],
  [6,480,368,106,58,.89],[6,1240,645,94,65,.84],
  [7,386,243,72,35,.94],[7,1109,299,83,39,1.12],[7,780,730,82,35,1.1],
  [8,911,489,73,84,1.12],[8,529,860,76,63,1.04],[8,224,618,68,78,1.21],
  [9,286,738,142,66,.48],[9,200,378,120,50,.49],
  [10,1322,522,123,59,.67],[10,866,877,109,61,.51]
].map(([id,x,y,h,range=0,speed=0],j)=>({id,x,y,h,range,speed,j}));
// The smiling stone uses game time so the whole celebration pauses together.
let danceStart=-Infinity;
const atStone=()=>!aboard&&hero.island===refuge&&dist(hero,refuge)<122;
const celebrating=()=>time-danceStart<14;
const colors=['#ff577e','#49fff4','#ffda39','#c799ff','#91ff53'];
function ringPosition(a){
  const t=time-danceStart;
  const inner=a.j<9;
  const angle=tau*(inner?a.j/9:(a.j-9)/(residents.length-9))+
    (inner?1:-1)*.21*limit(t-3,0,8);
  return {x:refuge.x+(inner?330:610)*Math.cos(angle),
          y:refuge.y+(inner?225:391)*Math.sin(angle)};
}
function drawStone(){
  // A flush, foreshortened ring of worn stones in the grass.
  c.save();c.translate(refuge.x,refuge.y);c.scale(1,.68);
  circle(0,2,54,'#52613199');
  circle(0,0,46,'#555a40');
  const stones=['#aaa17c','#838965','#b4ab86','#959574'];
  for(let i=0;i<10;i++){
    c.save();c.rotate(i*tau/10+.16);
    const r=48+i%3;
    c.beginPath();c.moveTo(34,1);c.lineTo(r-3,0);
    c.lineTo(r,5);c.lineTo(r-2,15);
    c.lineTo(i%3===0?34:39,26);c.lineTo(28,18);
    c.closePath();c.fillStyle=stones[i%stones.length];c.fill();
    c.restore();
  }
  circle(0,0,31,'#b3aa87');
  // Fixed pits, hairline fractures and moss around the broken rim.
  for(let i=0;i<42;i++){
    const r=23+i*7%25;
    circle(r*Math.cos(i*2.4),r*Math.sin(i*2.4),1+i%3*.6,i%2?'#514b344d':'#ebe0b955');
  }
  c.strokeStyle='#615c46';c.lineWidth=2.5;
  c.beginPath();c.moveTo(-36,-26);c.lineTo(-21,-22);c.lineTo(-22,-15);c.lineTo(-17,-13);
  c.moveTo(33,28);c.lineTo(23,24);c.lineTo(24,17);c.stroke();
  for(const [x,y] of [[-42,12],[19,-40],[31,36]]){
    circle(x,y,9,'#647036');circle(x-6,y-4,6,'#82933b');circle(x+5,y+2,4,'#a3af52');
  }
  // A pale lower lip makes the smile look carved into the stone.
  c.lineCap='round';c.lineWidth=5;
  for(const dy of [3,0]){
    const ink=dy?'#dacfaa':celebrating()?'#886331':'#50553e';
    for(const x of [-11,11])circle(x,-8+dy,4.3,ink);
    c.strokeStyle=ink;c.beginPath();c.moveTo(-16,5+dy);
    c.bezierCurveTo(-10,21+dy,10,21+dy,16,5+dy);c.stroke();
  }
  c.restore();
}
function drawFestival(){
  const t=time-danceStart;
  if(t<3||t>12)return;
  c.save();c.translate(refuge.x,refuge.y);c.lineCap='round';
  for(let j=0;j<14;j++){
    const age=t-3-j*.54;
    if(age<0||age>1.5)continue;
    const x=(j%2?1:-1)*(245+325*Math.abs(Math.sin(j*7)));
    const y=-227-91*Math.abs(Math.cos(j*5));
    const color=colors[j%colors.length];
    c.globalAlpha=1;
    if(age<.4){
      const py=y+395*(1-age/.4)**2;
      c.fillStyle=color;c.fillRect(x-3,py,6,34);circle(x,py,7,'#fff7b4');
      continue;
    }
    const f=(age-.4)/1.1;
    c.globalAlpha=1-f*f;
    // Dark rims keep the sparks visible against the bright canopy.
    c.strokeStyle=color;c.lineWidth=7*(1-f)+2;
    for(let k=0;k<28;k++){
      const a=tau*k/28+j,r=k%2?128:201;
      const dx=r*Math.cos(a),dy=r*Math.sin(a);
      const u=Math.max(0,f-.09);
      const px=dx*f*(2-f),py=dy*f*(2-f)+120*f*f;
      c.beginPath();c.moveTo(x+dx*u*(2-u),y+dy*u*(2-u)+120*u*u);
      c.lineTo(x+px,y+py);
      c.save();c.strokeStyle='#3d19429c';c.lineWidth+=5;c.stroke();c.restore();
      c.stroke();circle(x+px,y+py,5,'#fff9b6');
    }
  }
  c.restore();
}
function animalPosition(a){
  if(a.sprite!==undefined)return local(glacier,(a.x+a.range*Math.sin(time*a.speed))/2,a.y/2);
  const phase=time*a.speed+a.j;
  const lift=a.id===0?43*Math.cos(phase*2):a.id===8?28*Math.sin(phase*3):0;
  const home=local(refuge,(a.x+a.range*Math.sin(phase))/2,(a.y+lift)/2);
  if(!celebrating())return home;
  const t=time-danceStart,slot=ringPosition(a);
  const f=limit(Math.min(t,14-t)/3,0,1),mix=f*f*(3-2*f);
  return {x:home.x+(slot.x-home.x)*mix,y:home.y+(slot.y-home.y)*mix};
}
function wildlifeGroup(){
  return hero.island===glacier
    ? {residents:colony,species:polarSpecies,seen:polarSeen}
    : {residents,species,seen};
}
function wildlifeClue(){
  const {residents,species,seen}=wildlifeGroup();
  const next=residents.filter(a=>!seen.has(a.id))
    .sort((a,b)=>dist(hero,animalPosition(a))-dist(hero,animalPosition(b)))[0];
  if(!next)return 'All species spotted! Follow blue to the ship.';
  const p=animalPosition(next);
  const bearing=Math.round(Math.atan2(p.y-hero.y,p.x-hero.x)*4/Math.PI);
  const direction=['east','southeast','south','southwest','west','northwest','north','northeast'];
  return species[next.id]+' · Look '+direction[(bearing+8)%8]+'!';
}

islands.push(tiny,volcano,plunder,quay,refuge,glacier);
contours.push([[8,255],[80,105],[235,36],[385,15],[574,35],[681,93],[753,236],[734,342],[639,432],[410,488],[252,478],[103,433],[20,350]]);
contours.push([[16,90],[62,38],[375,10],[716,23],[754,130],[752,355],[729,418],[416,418],[416,501],[352,501],[352,418],[31,418],[10,342]]);
contours.push([[7,175],[52,60],[80,10],[193,46],[623,41],[657,132],[721,155],[762,238],[752,391],[653,412],[410,415],[406,488],[341,488],[345,414],[78,426],[8,357]]);
contours.push([[5,209],[40,75],[112,31],[319,11],[464,10],[662,34],[711,76],[760,148],[763,340],[720,415],[644,449],[496,490],[307,501],[201,488],[86,443],[31,388],[7,312]]);
contours.push([[10,96],[100,123],[210,46],[369,27],[474,7],[675,57],[739,123],[731,172],[759,221],[735,323],[685,369],[683,412],[553,477],[399,473],[310,501],[173,465],[84,407],[20,321],[56,257],[12,211],[80,178]]);
// The Uncharted East. Widths and heights below are in world units.
const wonderArt=new Image();
wonderArt.src='wonders.png';
const wonders=[[0,0,430,414],[432,12,374,394],[812,15,441,385],[0,428,462,366],[465,421,340,377],[815,420,439,379],[0,805,414,445],[420,812,410,431],[843,818,407,425]];
function wonder(id,x,y,w){
  if(x<cx-w||x>cx+W+w||y<cy-w||y>cy+H+w)return;
  const crop=wonders[id],h=w*crop[3]/crop[2];
  c.drawImage(wonderArt,...crop,x-w/2,y-h/2,w,h);
}
const eastArt=new Image(),atollArt=new Image(),eastCast=new Image();
eastArt.src='east.png';atollArt.src='atoll.png';eastCast.src='easterners.png';
const eastern=[
 ['Dinosaur Atoll',22600,2500,5050,3370,'Find the fossil beds and defeat King Rex'],
 ['Shipwreck City',26900,1260,1740,1500,'Visit the innkeeper to heal and repair'],
 ['Sunken Kingdom',26500,11900,2280,1990,'Dive at the temple for three pearls'],
 ['Thunderhead Isle',26950,4310,1900,1700,'Dodge lightning and fight the Stormkeeper'],
 ['Crab Claw Bay',20800,7350,1760,1510,'Defeat the hermit crab and dig for gold'],
 ['Lost Lagoon',21600,11800,1890,1700,'Find the hidden spring in the mist'],
 ['Blackbeard’s Fort',25200,8570,2230,1960,'Break both cannons and defeat the captain'],
 ['Whale Song Cove',23200,5770,1540,1360,'Call a pod of whales at the lighthouse'],
 ['Floating Market',27500,6930,1620,1400,'Visit the sailmaker for new colors']
].map(([name,x,y,w,h,tip],id)=>({name,x,y,w,h,tip,id,size:Math.max(w/1500,h/980),east:true}));
const [dino,city,ruins,stormIsle,crabBay,lagoon,fort,whales,market]=eastern;
for(const i of eastern){
  islands.push(i);
  const shape=i===dino?[[2,32],[12,16],[30,8],[53,3],[77,8],[92,20],[98,37],[98,67],[88,81],[69,91],[45,98],[20,90],[6,77],[2,59]]:
    [[4,40],[12,23],[31,10],[52,6],[76,12],[91,29],[96,49],[91,70],[78,87],[53,96],[30,91],[12,75],[5,60]];
  contours.push(shape.map(([x,y])=>[384+(x-50)*i.w/(200*i.size),243.5+(y-50)*i.h/(200*i.size)]));
}
const fogSea=p=>p.x>19300&&p.x<24800&&p.y>9600;
let templeOpen=false,crewCheer=0,foundLagoon=false,whaleCall=0,sailStyle=0,fish=null,diving=false,pearls=[],bolts=[],bottles=[];
let tide=0,nextTide=0,tideEnd=0,stormBolt=null,eastSong=false;
const sailColors=['Classic','Coral red','Lagoon blue','Orchid purple','Emerald green'];
const seaEvents=['Whale migration','Meteor shower','Ruby fireworks','Trade convoy','Waterspout','Cinder eruption','Double rainbow','Skeleton fleet','Tidal wave','Kraken awakening'];
const shipwright=()=>atQuay()&&dist(hero,quay)<130;
const eastService=()=>shipwright()?'Sails':!aboard&&!inBar&&hero.island?.east&&dist(hero,hero.island)<190&&
  ({1:'Rest',2:diving?'Surface':'Dive',5:'Spring',7:'Sing',8:'Sails'})[hero.island.id];
function service(){
  const i=hero.island;
  if(i===ruins){
    if(diving&&!pearls.length&&!templeOpen){
      templeOpen=true;score+=500;burst(hero,'#fff664',60);
      tell('The mermaid opened the temple vault! +500');diving=false;return;
    }
    diving=!diving;
    tell(diving?'Swim to the pearls · E at the temple to surface':'Back on shore!');
  }else if(i===market||i===quay){
    sailStyle=(sailStyle+1)%sailColors.length;
    tell('Sails: '+sailColors[sailStyle]+' · E to change');
  }else if(i===whales){
    whaleCall=time+22;window.whaleSong?.();tell('Listen! The whales are coming!');
  }else{
    hp=5;hull=10;venom=0;burst(hero,'#50ffad');tell('Full hearts and hull!');
  }
}
function eastHunt(){
  templeOpen=false;fish=stormBolt=null;diving=false;bolts=[];nextTide=time+35;tideEnd=0;
  pearls=[[-510,120],[100,-440],[490,290]].map(([x,y])=>({x:ruins.x+x,y:ruins.y+y}));
  function spawn(island,id,name,life,x=0,y=0){
    const e={island,id,name,life,max:life,x:island.x+x,y:island.y+y,ready:time,angle:0,turn:0,east:true,boss:id!==4&&id!==13};
    inland(e);enemies.push(e);return e;
  }
  const rex=spawn(dino,0,'King Rex',18),cloud=spawn(stormIsle,6,'Stormkeeper',14),claw=spawn(crabBay,5,'Clawdia',12);
  const captain=spawn(fort,7,'Captain Blackbeard',17);
  captain.guns=[-1,1].map(sign=>spawn(fort,13,'Cannon',4,sign*670,380));
  for(const side of [-1,1]){
    spawn(dino,4,'Raptor',3,side*1320,440);
    spawn(dino,4,'Raptor',3,side*850,-640);
    enemies.push({island:fort,x:fort.x+side*370,y:fort.y+240,life:3,angle:0,turn:0});
  }
  for(const i of eastern){
    const guard=[rex,null,null,cloud,claw,null,captain][i.id];
    const spots=i===dino?[[0,0],[-1550,-210],[-880,850],[1200,820],[1640,-330],[480,-840]]:
      guard?[[0,0],[-320,235],[320,225]]:[[i.w*.21,i.h*.17]];
    for(const [x,y] of spots)marks.push({island:i,x:i.x+x,y:i.y+y,lock:x===0?guard:null,found:false});
  }
  // Just one of the rare deep-water monsters per hunt.
  const rare=Math.floor(random(4));
  predators.push({rare:rare+3,title:['Bone whale','Electric eel','Lantern fish','Twin dragon'][rare],
    x:25200,y:3740,home:{x:25200,y:3740},life:14,angle:0,turn:0});
  predators.push({serpent:true,x:23200,y:9370,home:{x:23200,y:9370},life:18,angle:0,turn:0});
  bottles=[{x:1610,y:1330},{x:19400,y:2340},{x:23800,y:7340}];
}
function castLine(){
  if(!live||paused||!aboard||victory||fish)return;
  fish={x:ship.x,y:ship.y,end:time+2+random(2)};
  tell('Fishing… stay still!');
}
const eventsAt=[
  [5340,4850,'West of Fang Isle'],[23800,7300,'Starfall Passage'],
  [1080,6010,'Port Ruby'],[5340,4850,'West of Fang Isle'],
  [20400,9200,'North of Lost Lagoon'],[16800,6600,'Mount Cinder'],
  [21600,11800,'Lost Lagoon'],[22800,10330,'Forgotten Sea'],
  [14700,6800,'West of Cinder'],[6460,1880,'Kraken waters']
];
let gifts=[],waveHit=false;
function startTide(id){
  tide=id;tideEnd=time+45;nextTide=time+95+random(35);waveHit=false;gifts=[];
  const [x,y,where]=eventsAt[tide];
  if(id===7)for(let j=-1;j<=1;j++){
    predators.push({fleet:true,x:x+j*580,y,life:8,angle:0,reload:2+j*.55,turn:0,home:{x:x+j*580,y}});
  }
  if(id===9&&!predators.some(m=>m.kraken))predators.push({kraken:true,x,y,life:18,angle:0,turn:0,home:{x,y}});
  if([1,3,6].includes(id))for(let j=-1;j<=1;j++){
    const point={x:x+420*j,y:y+(id===6?1130:0)};
    keepAtSea(point,210);gifts.push(point);
  }
  tell(seaEvents[tide]+' · '+where);until=time+5;
}
const waveX=()=>13600+(45-tideEnd+time)*65;
function eastTick(dt){
  const p=aboard?ship:hero;
  if(dist(p,lagoon)<1660)foundLagoon=true;
  const music=p.x>19300;
  if(music!==eastSong){
    eastSong=music;
    if(aboard||hero.island?.east)window.locationMusic?.(music?'east':haunted?'wrecks':null);
  }
  if(fish){
    if(!aboard||dist(ship,fish)>25){fish=null;tell('Line reeled in.')}
    else if(time>fish.end){
      const id=Math.floor(random(7)),worth=[25,50,35,80,160,5,250][id];
      score+=worth;hull=Math.min(10,hull+1);fish=null;
      burst(ship,'#ffda53');tell(['Tuna','Swordfish','Pufferfish','Rainbow fish','Golden fish','Old boot','Sunken chest'][id]+'! +'+worth+' · Hull +1');
    }
  }
  bottles=bottles.filter(b=>{
    if(!aboard||dist(b,ship)>230)return true;
    const m=marks.find(m=>!m.found&&!m.gold&&!m.lock&&!m.guarded&&m.island===(b.x<19000?cove:dino));
    if(m){m.gold=true;tell('Bottle clue! Golden X on '+m.island.name+' · +400 bonus');until=time+6}
    else {score+=100;tell('Bottle of gold! +100')}
    return false;
  });
  if(aboard)diving=false;
  if(diving)pearls=pearls.filter(q=>{
    if(dist(hero,q)>105)return true;
    score+=200;burst(q,'#fff5ba');tell('Pearl! +200');return false;
  });
  if(time>=nextTide)startTide((tide+1+Math.floor(random(seaEvents.length-1)))%seaEvents.length);
  if(time<tideEnd&&aboard){
    gifts=gifts.filter(q=>{
      if(dist(ship,q)>200)return true;
      burst(q,'#ffd547',28);score+=125;hull=Math.min(10,hull+1);tell('Salvaged supplies! +125');return false;
    });
    if(tide===4){
      const eye=spout(),d=dist(ship,eye);
      if(d<590){
        ship.x+=(eye.x-ship.x)*dt*.46;ship.y+=(eye.y-ship.y)*dt*.46;
        if(d<170)hitHull(1,'Waterspout!');
      }
    }
    if(tide===8&&!waveHit&&Math.abs(ship.x-waveX())<100&&Math.abs(ship.y-6800)<1150){
      ship.x+=290;keepAtSea(ship,150);waveHit=true;burst(ship,'#dcffff',48);tell('Riding the wave!');
    }
  }
  for(const b of bolts){
    b.x+=dt*b.vx;b.y+=dt*b.vy;
    if(aboard&&dist(ship,b)<124){hitHull(1,'Shore cannon!');b.end=0}
  }
  bolts=bolts.filter(b=>b.end>time);
  if(stormBolt&&time>=stormBolt.end){
    burst(stormBolt,'#ffed85',32);
    if(dist(p,stormBolt)<123){if(aboard)hitHull(1,'Falling lava!');else if(time>safe)hurt(1,'Lightning!')}
    stormBolt=null;
  }
  if(!stormBolt&&((!aboard&&hero.island===stormIsle)||(time<tideEnd&&tide===5&&dist(p,volcano)<2450))&&Math.random()<dt*.55)
    stormBolt={x:p.x,y:p.y,end:time+1.65};
}
function eastFoe(e,dt){
  if(e.id===13){
    if(aboard&&dist(ship,e)<1450&&e.ready<time){
      e.ready=time+3.6;
      const a=Math.atan2(ship.y-e.y,ship.x-e.x);
      bolts.push({x:e.x,y:e.y,vx:410*Math.cos(a),vy:410*Math.sin(a),end:time+4});
    }
    return;
  }
  if(e.guns?.some(g=>g.life>0)||aboard||hero.island!==e.island)return;
  const d=dist(e,hero);
  if(d>670)return;
  e.angle=Math.atan2(hero.y-e.y,hero.x-e.x);
  if(d>79){
    const step=dt*(e.id===4?195:103);
    e.x+=step*Math.cos(e.angle);e.y+=step*Math.sin(e.angle);inland(e);
  }
  if(d<115&&time>safe)hurt(1,e.name+'! Hold Sword!');
}
function eastSprite(id,x,y,w,flip=false){
  if(x<cx-w||x>cx+W+w||y<cy-w||y>cy+H+w)return;
  c.save();c.translate(x,y);if(flip)c.scale(-1,1);
  c.drawImage(eastCast,id%4*313.5+3,Math.floor(id/4)*313.5+3,307,307,-w/2,-w/2,w,w);
  c.restore();
}
function eastIsland(i){
  if(Math.abs(i.x-cx-W/2)>W/2+i.w/2||Math.abs(i.y-cy-H/2)>H/2+i.h/2)return;
  const x=i.x-i.w/2,y=i.y-i.h/2;
  c.save();c.beginPath();for(const {a} of i.edges)c.lineTo(a.x,a.y);
  c.closePath();c.lineJoin='round';c.lineWidth=108;c.strokeStyle='#52ede680';c.stroke();
  c.lineWidth=54;c.strokeStyle='#fffae9';c.stroke();c.fillStyle='#ffd98b';c.fill();
  if(i===dino)c.drawImage(atollArt,x,y,i.w,i.h);
  else{
    const row=Math.floor(i.id/3);
    c.drawImage(eastArt,i.id%3*418+6,[2,396,793][row],406,[385,384,421][row],x,y,i.w,i.h);
  }
  c.restore();
}
function spout(){return {x:20400+350*Math.sin(time*.2),y:9200+470*Math.cos(time*.18)}}
function eastLife(){
  wonder(0,19900+170*Math.cos(time*.2),5150+80*Math.sin(time*.5),350);
  wonder(1,26300+350*Math.cos(time*.4),2620+37*Math.sin(time*3),144);
  wonder(2,24300+190*Math.sin(time*.3),6750+34*Math.cos(time),224);
  wonder(8,dino.x+1700+100*Math.cos(time*.7),dino.y+630+8*Math.sin(time*5),160);
  if(time<tideEnd&&tide===2)for(let n=0;n<6;n++){
    const a=time*.65+n*tau/6;
    token(1,town.x+160*Math.cos(a),town.y+125+90*Math.sin(a)-18*Math.abs(Math.sin(time*6)),86);
  }
  for(const i of [city,market,whales,lagoon,ruins]){
    if(i===whales){
      const a=time*1.15;
      c.save();c.translate(i.x,i.y-270);c.rotate(a);
      c.fillStyle='#fffac535';c.beginPath();c.moveTo(0,0);c.arc(0,0,1190,-.11,.11);c.fill();c.restore();
    }
    if(Math.abs(i.x-cx-W/2)>2100||Math.abs(i.y-cy-H/2)>1900)continue;
    if(i===city||i===market)eastSprite(15,i.x,i.y,145);
    if(i===market)for(let j=0;j<3;j++)token(1,i.x-270+j*270,i.y+174+12*Math.sin(time*5+j),95);
    if(i===city)for(const sign of [-1,1])deckSprite(3,i.x+sign*(280+54*Math.sin(time)),i.y+83,118,-sign);
    marker(i,i===city?'♥':i===market?'⚑':i===whales?'♫':i===lagoon?'+':'↓','#084b69');
  }
  for(let n=0;n<8;n++){
    const a=n*tau/8+time*.064;
    eastSprite(1+n%3,dino.x+1720*Math.cos(a),dino.y+990*Math.sin(a),n%3===1?268:176,Math.sin(a)<0);
  }
  for(let n=0;n<3;n++){
    const a=time*.16+n*.43,r=time<whaleCall?865:1190;
    const x=whales.x+Math.cos(a)*r,y=whales.y+Math.sin(a)*r;
    eastSprite(n===1?9:8,x,y,340-n*45,Math.sin(a)<0);
    if(Math.sin(time+n)>.65)for(let j=-3;j<=3;j++)circle(x+12*j,y-180+4*j*j,8,'#cbffff');
  }
  for(let n=0;n<6;n++)eastSprite(11,19900+n*675,10400+90*Math.sin(time+n),100);
  for(const b of bottles)eastSprite(14,b.x,b.y+9*Math.sin(time*3),127);
  for(const b of bolts)circle(b.x,b.y,25,'#ff6517');
  if(stormBolt){
    circle(stormBolt.x,stormBolt.y,123,'#ff341973');
    marker(stormBolt,'⚡','#bf391b');
  }
  if(fish){
    const x=ship.x+(ship.x>worldW-430?-360:360);
    c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(ship.x,ship.y);c.lineTo(x,ship.y);c.stroke();circle(x,ship.y+6*Math.sin(time*9),17,'#ff5740');
  }
  if(time<tideEnd){
    const phase=(45-tideEnd+time)/45;
    for(const q of gifts){circle(q.x,q.y,76,'#ffed9988');sprite(3,q,112)}
    if(tide===8)for(let j=-50;j<=50;j++){
      const x=waveX()+27*Math.sin(time*3+j/6),y=6800+23*j;
      circle(x-70,y,95,'#41c6df66');circle(x,y,46,'#daffff99');
    }
    if(tide===9)for(const m of predators)if(m.kraken)circle(m.x,m.y,620,'#0b104370');
    if(tide===5)for(let j=0;j<15;j++){
      const r=(time*.4+j/15)%1;
      circle(volcano.x+1300*r*Math.cos(j*4),volcano.y-900*Math.sin(r*Math.PI)+700*r*Math.sin(j*4),28,'#ff7020');
    }
    if(tide===0||tide===3)for(let j=0;j<4;j++){
      const x=3000+phase*4900-j*540,y=4700+j*205+65*Math.sin(time+j);
      if(tide===0)eastSprite(8+j%2,x,y,360,true);
      else c.drawImage(galleon,x-133,y-163,266,326);
    }
    if(tide===2&&Math.random()<.08)burst({x:town.x+random(1100)-550,y:town.y-300},['#ff8890','#ffdf31','#66ffff'][Math.floor(random(3))],45);
    if(tide===4)for(let j=0;j<20;j++)circle(spout().x+Math.sin(j+time*7)*j*3,spout().y-j*15,16+j*5,'#c0ffff53');
    if(tide===6)for(let i=0;i<6;i++){
      c.beginPath();c.arc(lagoon.x,lagoon.y,570+i*17+Math.floor(i/3)*60,Math.PI,tau);
      c.strokeStyle=['#ff7d81','#ffed83','#67ffde'][i%3];c.lineWidth=16;c.stroke();
    }
  }
}
function diveView(){
  c.fillStyle='#033f69';c.fillRect(cx,cy,W,H);
  for(let i=0;i<82;i++){
    const x=ruins.x+1250*Math.cos(i*2.4),y=ruins.y+1030*Math.sin(i*2.4);
    circle(x,y,108,i%2?'#168585':'#076579');
    circle(x-16,y-18,65,i%3?'#ee7977':'#db98ff');
    circle(x,y-70,30,'#ffcd71');
  }
  c.globalAlpha=.65;c.drawImage(eastArt,848,0,390,380,ruins.x-350,ruins.y-390,700,680);c.globalAlpha=1;
  for(let n=0;n<12;n++)eastSprite(n%3===0?10:11,ruins.x+800*Math.sin(time*.23+n),ruins.y+600*Math.cos(time*.29+n*2),n%3===0?192:82);
  for(const q of pearls){circle(q.x,q.y,57,'#fcffac77');circle(q.x,q.y,30,'#fff4cd');circle(q.x-8,q.y-7,11,'white')}
  wonder(7,ruins.x-195,ruins.y-92+6*Math.cos(time*3),181);
  for(let i=0;i<20;i++){
    const x=ruins.x+630*Math.sin(i*2),y=ruins.y+600-((time*65+141*i)%1200);
    circle(x,y,5+i%8,'#99eeff88');
  }
  if(!pearls.length)marker(ruins,'★','#eb7620');
  else marker(ruins,'↑','#14537a');
}
function lightSea(){
  const p=aboard?ship:hero,t=(time+60)%720;
  const night=limit(Math.min((t-420)/60,(720-t)/60),0,1);
  const sun=Math.max(0,1-Math.min(Math.abs(t-450),Math.abs(t-690))/30);
  c.save();
  if(sun){c.fillStyle='rgba(255,122,43,'+.25*sun+')';c.fillRect(0,0,W,H)}
  if(night){
    c.fillStyle='rgba(13,12,83,'+.46*night+')';c.fillRect(0,0,W,H);
    c.globalAlpha=night;
    for(const i of [town,quay,plunder,city,market,whales,ship]){
      const x=i.x-cx,y=i.y-cy;
      if(x<-500||x>W+500||y<-500||y>H+500)continue;
      const glow=c.createRadialGradient(x,y,0,x,y,350);
      glow.addColorStop(0,'#ffc85d66');glow.addColorStop(1,'#ffc85d00');circle(x,y,350,glow);
      for(const sign of [-1,1])circle(x+sign*(i===ship?68:170),y,10,'#fff9a3');
    }
    for(let n=0;n<42;n++)circle((n*173+time*6)%W,(n*353+10*Math.sin(n+time))%H,2+Math.cos(time+n),'#8affef');
  }
  c.globalAlpha=1;
  if(fogSea(p)||dist(p,stormIsle)<1450){
    const mist=c.createRadialGradient(p.x-cx,p.y-cy,200,p.x-cx,p.y-cy,950);
    mist.addColorStop(0,'#ffffff00');mist.addColorStop(1,fogSea(p)?'#e5effbc9':'#271249bf');
    c.fillStyle=mist;c.fillRect(0,0,W,H);
  }
  if(night>.4&&[dino,jungle,refuge,lagoon].some(i=>dist(p,i)<i.size*710)){
    for(let n=0;n<22;n++)circle((n*397+29*Math.sin(time+n)+50)%W,(n*119+36*Math.cos(time*.8+n)+40)%H,4+3*Math.sin(n+time*2),'#ffff8a');
  }
  if(time<tideEnd&&tide===1)for(let n=0;n<7;n++){
    const x=(n*430+time*670)%W,y=(n*178+time*410)%H;
    c.beginPath();c.moveTo(x,y);c.lineTo(x-100,y-61);c.strokeStyle='#ffea88';c.lineWidth=4;c.stroke();circle(x,y,9,'white');
  }
  c.restore();
}
function eastHint(){
  if(diving)return pearls.length?pearls.length+' pearls left · E at ↑ to surface':'Return to the mermaid · E to surface';
  if(eastService())return eastService()+' · E at the marker';
  if(!aboard&&hero.island===fort&&!canBoard()&&enemies.some(e=>e.id===13))return 'Break the two cannons south of the captain!';
  if(!aboard&&hero.island?.east&&!near())return canBoard()?'E to board · '+hero.island.tip:hero.island.tip;
  if(aboard&&ship.x>19300){
    const i=closest(ship);
    if(radius(ship,i)<=1.28)return i.name+' · E to land';
    if(time>=tideEnd)return fogSea(ship)?'The Forgotten Sea · Look for the stone arch':'F to fish · Map for eastern routes';
  }
  if(aboard&&time<tideEnd)return seaEvents[tide]+' · '+eventsAt[tide][2];
}
function openAtlas(){
  if(!live||paused||victory)return;
  pause();
  const book=$('atlas'),routes=$('routes');
  routes.replaceChildren();
  const g=$('oceanChart').getContext('2d');
  g.fillStyle='#07547b';g.fillRect(0,0,900,432);
  g.fillStyle='#007a91';g.fillRect(600,0,300,432);
  g.save();g.scale(900/worldW,432/worldH);
  for(const i of islands){
    if(i===lagoon&&!foundLagoon)continue;
    g.fillStyle=i.east?'#ffda71':'#89e4c2';g.beginPath();
    for(const {a} of i.edges)g.lineTo(a.x,a.y);
    g.closePath();g.fill();
  }
  g.restore();
  g.font='bold 18px Georgia';g.textAlign='center';g.lineWidth=4;
  g.fillStyle='#fff4cb';g.strokeStyle='#053247';
  for(const i of islands){
    if(i===lagoon&&!foundLagoon)continue;
    const u=limit(i.x*900/worldW,54,823),v=i.y*432/worldH+6;
    g.strokeText(i.name,u,v);g.fillText(i.name,u,v);
  }
  g.beginPath();g.arc(ship.x*900/worldW,ship.y*432/worldH,8,0,tau);
  g.fillStyle='#f34735';g.strokeStyle='white';g.stroke();g.fill();
  if(time<tideEnd){
    const btn=document.createElement('button');
    btn.textContent='★ '+seaEvents[tide];btn.disabled=!aboard;
    btn.onclick=()=>{
      const [x,y]=eventsAt[tide];
      Object.assign(ship,{x,y:y+(tide===6?1090:tide===8?0:500)});
      keepAtSea(ship,180);avoidRocks();shield=time+5;shots=[];volley=[];fish=null;book.close();
    };
    routes.append(btn);
  }
  for(const i of [...eastern,tiny,town,quay]){
    if(i===lagoon&&!foundLagoon)continue;
    const btn=document.createElement('button');
    btn.textContent=i.name;btn.disabled=!aboard;
    if(i.tip)btn.title=i.tip;
    btn.onclick=()=>{
      const dest=offset({x:i.x,y:i.y+4000},i,163);
      Object.assign(ship,dest,{angle:0});
      fish=null;shield=time+5;shots=[];volley=[];book.close();
      tell(i.name+' · E to land');
    };
    routes.append(btn);
  }
  $('routeHint').textContent=aboard?'Choose a coast to sail there. Look for a secret haven in the fog south of Crab Claw Bay.':'Board your ship to sail to another coast.';
  book.showModal();
}
$('atlas').onclose=()=>{if(paused)pause()};
$('routesBtn').onclick=openAtlas;
$('atlasClose').onclick=()=>$('atlas').close();

function local(i,x,y){return {x:i.x+(x-384)*2*i.size,y:i.y+(y-243.5)*2*i.size}}
for(const [j,i] of islands.entries()){
  const points=contours[j].map(([x,y])=>local(i,x,y));
  i.edges=points.map((a,k)=>{
    const b=points[(k+1)%points.length],u=b.x-a.x,v=b.y-a.y;
    return {a,b,u,v,len:Math.hypot(u,v)};
  });
}
// Coastlines use local coordinates from the 768 x 512 atlas cells.
// A signed distance lets ships follow bays while walkers stay inside the beach.
function coast(p,i){
  let inside=false, best=Infinity, x=0,y=0, nx=0,ny=0;
  for(const edge of i.edges){
    const {a,b,u,v,len}=edge;
    if((a.y>p.y)!==(b.y>p.y) && p.x<a.x+(p.y-a.y)*u/v)inside=!inside;
    const t=limit(((p.x-a.x)*u+(p.y-a.y)*v)/(len*len),0,1);
    const qx=a.x+t*u,qy=a.y+t*v,d=(qx-p.x)**2+(qy-p.y)**2;
    if(d<best){best=d;x=qx;y=qy;nx=v/len;ny=-u/len}
  }
  const gap=Math.sqrt(best)*(inside?-1:1);
  if(best>.0001){nx=(p.x-x)/gap;ny=(p.y-y)/gap}
  return {x,y,nx,ny,gap};
}
function offset(p,i,margin){
  const hit=coast(p,i);
  return {x:hit.x+margin*hit.nx,y:hit.y+margin*hit.ny};
}
function keepAtSea(p,pad){
  for(const i of islands){
    if(Math.abs(p.x-i.x)>800*i.size+pad||Math.abs(p.y-i.y)>550*i.size+pad)continue;
    for(let j=0;j<3;j++){
      const hit=coast(p,i);
      if(hit.gap>=pad-.01)break;
      p.x=hit.x+hit.nx*pad;p.y=hit.y+hit.ny*pad;
    }
  }
}
function radius(p,i){
  const rough=Math.hypot((p.x-i.x)/680,(p.y-i.y)/431)/i.size;
  if(rough>2.1)return rough;
  return 1+coast(p,i).gap/650;
}
function closest(p){
  let nearest=null, best=Infinity;
  for(const i of islands){
    const d=dist(p,i);
    if(d-935*i.size>best)continue;
    const gap=d>2100*i.size?d-650*i.size:coast(p,i).gap;
    if(gap<best){nearest=i;best=gap}
  }
  return nearest;
}
function inland(p){
  const i=p.island;
  if(i===quay)return walkQuay(p);
  if(i===plunder)return stayInPlaza(p);
  if(i===town){
    p.y=limit(p.y,town.y-202,town.y+380);
    const width=p.y>town.y+72?44:p.y<town.y-90?188:240;
    p.x=limit(p.x,town.x-width,town.x+width);
    return;
  }
  for(let j=0;j<3;j++){
    const hit=coast(p,i);
    if(hit.gap<=-32)break;
    p.x=hit.x-34*hit.nx;p.y=hit.y-34*hit.ny;
  }
}

function discover(){
  if(aboard)return;
  if(exploring()){
    const {residents,species,seen}=wildlifeGroup();
    for(const a of residents){
      if(seen.has(a.id)||dist(hero,animalPosition(a))>138)continue;
      seen.add(a.id);score+=25;
      burst(animalPosition(a),'#ffef7b',12);
      if(seen.size===species.length){
        score+=200;tell('All '+species.length+' species spotted! +200 bonus');
      }else tell(species[a.id]+' spotted! '+seen.size+'/'+species.length+' · +25');
    }
  }
}
function landmark(island){
  const t=time;
  c.save();c.translate(island.x,island.y);c.scale(island.size,island.size);
  c.translate(-768,-487);
  if(island===cove){
    // The skull cave opens its eyes.
    const glow=Math.max(0,Math.sin(t*1.2));
    for(const x of [710,786]){
      c.globalAlpha=glow*.45;circle(x,122,17,'#50ffcf');
      c.globalAlpha=glow;circle(x,122,8,'#caffff');
    }
  }else if(island===jungle){
    for(let n=0;n<44;n++){
      const x=766+528*Math.sin(n*6.7)+21*Math.cos(t+n),y=490+272*Math.cos(n*8)+14*Math.sin(t+n);
      c.globalAlpha=.5+.5*Math.cos(t*2+n);circle(x,y,8,'#faff4055');circle(x,y,3,'#fbff71');
    }
  }else if(island===crystal){
    const pulse=Math.max(0,Math.cos(t*2))**10;
    c.globalAlpha=pulse;c.strokeStyle='#f6d4ff';c.lineWidth=4;
    c.beginPath();c.moveTo(487,630);
    for(let n=1;n<=14;n++)c.lineTo(487+n*38,630-n*22+29*Math.sin(t*45+n*5));
    c.stroke();
  }else{
    for(let n=0;n<8;n++){
      const f=(t*.3+n/8)%1;
      c.globalAlpha=1-f;c.strokeStyle='#e0ffff';c.lineWidth=3;
      c.beginPath();c.arc(1040+53*Math.sin(n*3),892-f*106,5+10*f,0,tau);c.stroke();
    }
  }
  c.restore();
}
const landmarks=[cove,jungle,crystal,tiny];
function drawLandmarks(){
  for(const island of landmarks){
    if(Math.abs(island.x-cx-W/2)>W/2+768*island.size||Math.abs(island.y-cy-H/2)>H/2+530*island.size)continue;
    landmark(island);
  }
  if(Math.abs(refuge.x-cx-W/2)>W/2+1540||Math.abs(refuge.y-cy-H/2)>H/2+1080)return;
  for(const [x,y,width,drop] of [[411,107,15,51],[394,163,22,42],[836,80,53,140],[1183,112,17,96]]){
    const lip=local(refuge,x/2,y/2);
    for(let n=0;n<24;n++){
      const f=(time*178/drop+n/24)%1;
      circle(lip.x+width*2*Math.sin(n*7)-f*11,lip.y+drop*2*f,3+f*3,'#eaffffaa');
    }
  }
  drawStone();
  const elapsed=time-danceStart,dancing=elapsed>=3&&elapsed<11;
  for(const a of residents){
    const {x,y}=animalPosition(a),t=time+a.j;
    c.save();c.translate(x,y);
    const size=a.h;
    if(a.id>=3&&a.id!==8){
      c.fillStyle='#26450f55';c.beginPath();c.ellipse(0,size*.4,size*.32,9,0,0,tau);c.fill();
    }
    const facing=celebrating()?refuge.x-x:a.range?Math.cos(time*a.speed+a.j):768-a.x;
    c.scale(facing>0?1:-1,1);
    if(dancing){
      const beat=(elapsed-3)*tau+(a.j%2)*Math.PI;
      c.translate(13*Math.sin(beat),-(28+a.id*2)*Math.sin(beat/2)**2);
      c.rotate(.23*Math.sin(beat));
    }
    c.rotate(a.id===2?.13*Math.sin(t):.05*Math.cos(t*4));
    c.translate(0,a.id===0?12*Math.sin(t*6):a.range?-7*Math.abs(Math.sin(t*5)):0);
    if(a.id===7)c.translate(0,-27*Math.max(0,Math.sin(t*4))**3);
    if(a.id===8)c.scale(.38+.62*Math.abs(Math.cos(t*9)),1);
    const cell=a.id%6;
    c.drawImage(a.id<6?fauna:rainforest,cell%3*512,Math.floor(cell/3)*512,512,512,-size/2,-size/2,size,size);
    c.restore();
  }
}
const digSites=new Map([
  [cove,[[121,213],[178,190],[272,131],[364,123],[534,119],[619,126],
         [128,346],[222,341],[304,389],[356,441],[413,410],[555,427]]],
  [volcano,[[145,140],[310,103],[601,126],[670,294],[475,390],[195,388]]],
  [crystal,[[647,65],[454,149],[331,182],[500,225],[298,311],[247,394]]]
]);
// Weather runs on game time, so pausing freezes both the sky and the sea.
const clouds=Array.from({length:11},()=>({
  x:random(2600)-340,y:random(H),scale:.48+random(.9),speed:22+random(36)
}));
const rain=Array.from({length:540},()=>({x:random(W+400),y:random(H+80),speed:800+random(540)}));
const sky={amount:0,target:0,next:17+random(12),light:0,thunder:35};
function updateSky(dt){
  if(time>=sky.next){
    sky.target=sky.target===0?1:sky.target===1?(Math.random()<.5?.38:0):0;
    sky.next=time+16+random(24);
  }
  sky.amount+=limit(sky.target-sky.amount,-dt*.135,dt*.135);
  sky.light=Math.max(0,sky.light-dt*.75);
  if(sky.amount>.84&&time>sky.thunder){
    sky.light=.19;sky.thunder=time+6+random(9);
  }
  for(const cloud of clouds){
    cloud.x+=dt*cloud.speed*(1+sky.amount*2);
    if(cloud.x>W+350){cloud.x=-350;cloud.y=random(H)}
  }
}
function drawSky(){
  const a=Math.max(sky.amount,dist(aboard?ship:hero,stormIsle)<1450?.93:0);
  c.save();c.setTransform(.8,0,0,.8,0,0);
  c.fillStyle='rgba(8,21,57,'+a*.54+')';c.fillRect(0,0,W,H);
  for(const cloud of clouds){
    c.save();c.translate(cloud.x,cloud.y);c.scale(cloud.scale,cloud.scale);
    c.globalAlpha=.15+.09*a;
    for(const shadow of [true,false]){
      c.fillStyle=shadow?'#002444':a>.65?'#96a8c5':'#fff';
      c.beginPath();
      for(const [x,y,r] of [[-102,3,54],[-39,-20,77],[43,-8,66],[113,10,47],[4,21,55]]){
        c.moveTo(x+r,y);c.arc(x,y,r,0,tau);
      }
      c.fill();c.translate(-14,-32);
    }
    c.restore();
  }
  if(a>.15){
    c.lineWidth=2.8;c.strokeStyle='rgba(206,240,255,'+a*.52+')';c.beginPath();
    for(let j=0;j<rain.length*a;j++){
      const r=rain[j],y=(r.y+time*r.speed)%(H+80)-40;
      const x=(r.x+W*30-time*r.speed*.32)%(W+400);
      const u=(x+W+400)%(W+400)-200;
      c.moveTo(u,y);c.lineTo(u-12*a,y+38*a);
    }
    c.stroke();
    if(sky.light){c.fillStyle='rgba(226,238,255,'+sky.light+')';c.fillRect(0,0,W,H)}
  }
  c.restore();
}
let digStart=-Infinity;
function shovelSwing(){
  const t=(time-digStart)/.62;
  // Raise the handle, strike the ground, then flick the soil upward.
  const strike=limit((t-.18)/.32,0,1);
  const scoop=limit((t-.5)*2,0,1);
  const angle=-.75-.46*Math.min(1,t/.18)+1.77*strike**2-1.28*(1-(1-scoop)**3);
  c.save();c.translate(hero.x,hero.y+7);c.scale(hero.face||1,1);
  c.globalAlpha=Math.min(1,(1-t)*6);
  c.save();c.translate(24,0);c.rotate(angle);
  c.lineJoin='round';c.lineWidth=5;c.strokeStyle='#452320';
  c.fillStyle='#cf7837';c.fillRect(-5,-6,80,12);c.strokeRect(-5,-6,80,12);
  c.fillStyle='#ffc533';c.beginPath();c.roundRect(-21,-16,22,32,7);c.fill();c.stroke();
  c.fillStyle='#532822';c.fillRect(-15,-9,8,18);
  c.fillStyle='#afc9da';c.beginPath();c.moveTo(62,-7);c.lineTo(69,-22);
  c.quadraticCurveTo(100,-25,115,0);c.quadraticCurveTo(100,25,69,22);
  c.lineTo(62,7);c.closePath();c.fill();c.stroke();
  c.fillStyle='#f1fcff';c.beginPath();c.moveTo(72,-17);
  c.quadraticCurveTo(96,-17,108,0);c.lineTo(72,-6);c.fill();
  c.fillStyle='#6887a0';c.fillRect(64,-3,27,6);
  c.restore();
  if(scoop>0){
    for(let i=0;i<10;i++){
      const x=114+(i-3)*17*scoop;
      const y=57-(70+(i*37)%90)*4*scoop*(1-scoop);
      circle(x,y,(5+i%4)*(1-scoop),['#69331c','#b2642a','#e29b47'][i%3]);
    }
  }
  c.restore();
}
function swordArc(){
  const t=limit(1-(swing-time)/.31,0,1);
  const a=-1.95+3.6*(1-(1-t)**2);
  c.save();c.translate(hero.x,hero.y+4);c.scale(hero.face||1,1);
  c.globalAlpha=Math.min(1,(1-t)*6);
  c.rotate(a);
  for(let i=0;i<16;i++){
    c.strokeStyle='rgba(255,250,171,'+(.9-i*.053)+')';
    c.lineWidth=24-i*1.4;c.beginPath();c.arc(0,0,157,-.124*(i+1),-.124*i);c.stroke();
  }
  // A curved blade, brass guard and grip swing together around the hand.
  c.lineJoin='round';c.lineWidth=5;c.strokeStyle='#412029';c.fillStyle='#e9fbff';
  c.beginPath();c.moveTo(61,-9);c.quadraticCurveTo(126,2,180,-37);
  c.quadraticCurveTo(155,13,61,12);c.closePath();c.fill();c.stroke();
  c.fillStyle='#92522e';c.fillRect(31,-6,31,12);c.strokeRect(31,-6,31,12);
  c.fillStyle='#ffc932';c.fillRect(55,-21,11,42);c.strokeRect(55,-21,11,42);
  circle(30,0,9,'#ffce35');c.restore();
}
const lennyArt=new Image();
lennyArt.src='lenny.png';
let score=0,heldGems=0,delivered=0,victory=false,volley=[],healClock=0;
const guest={x:960,y:1020};
const portrait=[[126,0,390,719],[647,8,581,708],[86,792,482,448],[739,793,407,431]];
function stamp(n,x,y,h){
  const r=portrait[n],w=h*r[2]/r[3];
  c.drawImage(lennyArt,...r,x-w/2,y-h/2,w,h);
}
const craterArt=new Image(),castArt=new Image();
craterArt.src='caldera.png';castArt.src='revelers.png';
let admiral,jewels=[],nextJewel,spawnOrder=[],eruption=[],dancers=[],jigTime=0;
const remaining=()=>Math.max(0,5-heldGems-delivered);
function beginVoyage(){
  jewels=[];eruption=[];
  admiral={island:volcano,x:volcano.x,y:volcano.y,boss:true,admiral:true,life:32,ready:0,angle:0};
  enemies.push(admiral);
  spawnOrder=[cove,jungle,crystal];
  for(let k=spawnOrder.length-1;k>0;k--){
    const j=Math.floor(random(k+1));
    [spawnOrder[k],spawnOrder[j]]=[spawnOrder[j],spawnOrder[k]];
  }
  // Palm Key is the last timed find if the summit boss is skipped.
  spawnOrder.unshift(tiny,cove);
  nextJewel=time+30+random(60);
}
function updateJewels(){
  // Four world finds plus the summit drop. A fifth timed find is a fallback.
  if(time>=nextJewel&&spawnOrder.length&&remaining()>jewels.length){
    const island=spawnOrder.pop();
    const sites=island===tiny?[local(tiny,559,391)]:marks.filter(m=>m.island===island&&!m.guarded);
    // Keep the two cove finds on opposite shores.
    const choices=island===cove?sites.filter(m=>(m.y<cove.y)===spawnOrder.includes(cove)):sites;
    const site=choices[Math.floor(random(choices.length))];
    const gem={island,x:site.x+random(190)-95,y:site.y+random(190)-95};
    inland(gem);jewels.push(gem);
    tell('A jewel sparkles on '+island.name+'!');until=time+6;
    nextJewel=time+410+random(100);
  }
  if(aboard||inTown())return;
  for(let k=jewels.length-1;k>=0;k--){
    const gem=jewels[k];
    if(gem.island!==hero.island||dist(hero,gem)>77)continue;
    jewels.splice(k,1);score+=250;burst(gem,'#41ffb3',32);
    if(remaining())heldGems++;
    tell(remaining()?'Jewel collected! '+remaining()+' left to find.':'Dock at Port Ruby ♥ to deliver your jewels!');
    if(!remaining())jewels=[];
  }
}
function summit(dt){
  if(aboard||hero.island!==volcano||dist(hero,volcano)>660){
    eruption=[];admiral.x=volcano.x;admiral.y=volcano.y;return;
  }
  const a=Math.atan2(hero.y-admiral.y,hero.x-admiral.x);
  admiral.angle=a;
  if(dist(hero,admiral)>134&&dist(admiral,volcano)<365){
    admiral.x+=Math.cos(a)*dt*106;admiral.y+=Math.sin(a)*dt*106;
  }
  if(time>=admiral.ready){
    admiral.ready=time+2.6;
    eruption.push({x:hero.x,y:hero.y,at:time+1,r:147});
    for(let j=0;j<4;j++){
      const angle=a+j*tau/4;
      eruption.push({x:volcano.x+Math.cos(angle)*365,y:volcano.y+Math.sin(angle)*365,at:time+1.45,r:102});
    }
    tell('Move out of the lava circles!');
  }
  eruption=eruption.filter(blast=>{
    if(time<blast.at)return true;
    burst(blast,'#ff8420',36);
    if(safe<time&&dist(hero,blast)<blast.r)hurt(2,'Scorched! Keep moving!');
    return false;
  });
}
function drawSummit(){
  for(const b of eruption){
    circle(b.x,b.y,b.r,'#fb320060');circle(b.x,b.y,b.r*limit(1-(b.at-time)/1.5,0,1),'#ff7d21aa');
    c.beginPath();c.arc(b.x,b.y,b.r,0,tau);c.strokeStyle='#ffea87';c.lineWidth=7;c.stroke();
  }
  for(const gem of jewels){
    circle(gem.x,gem.y,62+Math.sin(time*5)*8,'#64ffb666');
    stamp(3,gem.x,gem.y-15+Math.sin(time*4)*9,96);
  }
}

function tavernCrowd(){
  const places=[[568,594],[795,620],[1165,610],[1370,650],[582,867],[1250,890],[785,906]];
  dancers=places.filter(()=>Math.random()>.24);
  if(dancers.length<3)dancers=places.slice(0,4);
  const cast=[0,1,2,3,4];
  dancers=dancers.map(([x,y],j)=>({x:x+random(42)-21,y:y+random(40),phase:random(tau),role:cast.length?cast.splice(Math.floor(random(cast.length)),1)[0]:j%2}));
}
const snoozer=new Image();
snoozer.src='snoozer.png';
const regulars=new Image(),shipmates=new Image();
shipmates.src='shipmates.png';
regulars.src='regulars.png';
function drawRegulars(){
  const t=jigTime;
  function pose(sheet,col,row,x,y,h,angle,hop=0,face=1){
    c.save();c.translate(x,y);
    c.fillStyle='#40150255';c.beginPath();c.ellipse(0,0,h*.32,12,0,0,tau);c.fill();
    c.translate(0,-hop);c.scale(face,1);c.rotate(angle);
    const cell=sheet.height/(sheet===regulars?2:1);
    c.drawImage(sheet,col*cell,row*cell,cell,cell,-h/2,-h,h,h);
  }
  // The cook paces along the bar with a steaming pot.
  const stride=t*.62;
  pose(regulars,1,0,960+375*Math.sin(stride),485,148,.04*Math.sin(t*7),6*Math.abs(Math.sin(t*7)),Math.cos(stride)>0?-1:1);
  for(let j=0;j<3;j++){
    const f=(t+j/3)%1;
    circle(-31+6*Math.sin(f*6),-92-48*f,4+6*f,'rgba(255,248,210,'+(.6*(1-f))+')');
  }
  c.restore();
  pose(regulars,0,0,348,620,164,.085*Math.sin(t*6.8),6*Math.abs(Math.sin(t*3.4)));
  c.font='bold 38px Georgia';c.fillStyle='#51244f';
  for(let j=0;j<2;j++){
    const f=(t*.8+j*.5)%1;
    c.globalAlpha=Math.sin(f*Math.PI);c.fillText('♪',56+22*f,-108-76*f);
  }
  c.restore();
  // The concertina player keeps time with the fiddler across the room.
  pose(shipmates,0,0,1556,568,172,-.065*Math.sin(t*6.8),7*Math.abs(Math.sin(t*3.4)),-1);
  c.restore();
  pose(regulars,0,1,342,857,161,.045*Math.sin(t*2));
  // A glint picks out the X as she studies the treasure map.
  c.globalAlpha=Math.max(0,Math.cos(t*2.1))**8;
  c.fillStyle='#fff8ad';c.font='bold 32px Georgia';c.fillText('✦',20,-49);
  c.restore();
  // A tipsy sailor rocks gently with both pets in his arms.
  pose(shipmates,1,0,417,1102,204,.04*Math.sin(t*1.65));
  c.restore();
}
function drawGuests(){
  c.save();c.translate(1630,685);c.scale(-1,1);
  c.drawImage(castArt,601,728,653,491,-119,-88+3*Math.sin(jigTime*2+1630),238,179);
  c.restore();
  c.drawImage(snoozer,1370,1010+3*Math.sin(jigTime*1.7),240,160);
  for(const d of dancers){
    const beat=jigTime*6.8+d.phase,hop=Math.abs(Math.sin(beat));
    const x=d.x+Math.cos(beat/2)*43;
    c.save();c.translate(x,d.y);
    c.fillStyle='#34180055';c.beginPath();c.ellipse(0,71,50,13,0,0,tau);c.fill();
    c.translate(0,-hop*33);c.rotate(.15*Math.cos(beat));
    c.scale(Math.sin(beat/2)>0?1:-1,1);
    if(d.role===4)token(1,0,0,152);
    else if(d.role===3)stamp(2,0,14,124);
    else if(d.role===2)stamp(1,0,-12,190);
    else if(d.role===1)c.drawImage(castArt,730,53,437,590,-61,-89,122,168);
    else c.drawImage(castArt,66,652,501,602,-70,-90,140,168);
    c.restore();
  }
}
const ghostArt=new Image();
ghostArt.src='mariner.png';
const soundNorth=10890;
const patrol=[[16540,870],[18530,870],[18530,1720],[16540,1720],
  [16540,870],[15100,870],[15100,1720],[16540,1720]].map(([x,y])=>[x,soundNorth+y]);
let haunted=false;
function updateMariner(m,dt){
  const [x,y]=patrol[m.leg];
  const d=dist(ship,m);
  // The specter drifts through wreckage when pursuing a visitor.
  const hunting=haunted&&d<1450;
  const goal=hunting?ship:{x,y};
  const a=Math.atan2(goal.y-m.y,goal.x-m.x);
  const speed=hunting?limit((d-520)*.65,-145,175):132;
  m.x=limit(m.x+dt*speed*Math.cos(a),15100,19000);
  m.y=limit(m.y+dt*speed*Math.sin(a),soundNorth+360,soundNorth+2310);
  if(Math.abs(Math.cos(a))>.05)m.face=Math.sign(Math.cos(a));
  if(!hunting&&dist(m,goal)<8)m.leg=(m.leg+1)%patrol.length;
  if(!hunting||d>980){m.reload=1.8;return}
  m.reload-=dt;
  if(m.reload>0)return;
  m.reload=3.4;
  for(const spread of [-.23,0,.23])
    volley.push({x:m.x,y:m.y,a:a+spread,life:2.7,ghost:true});
  burst(m,'#73ffdc',18);
}
function drawMariner(m){
  if(Math.abs(m.x-cx-W/2)>1250||Math.abs(m.y-cy-H/2)>1000)return;
  c.save();c.translate(m.x,m.y+8*Math.sin(time*2));
  const charging=m.reload<1;
  c.save();c.scale(m.face,1);
  c.globalAlpha=.84+.12*Math.sin(time*3);
  c.drawImage(ghostArt,-198,-280,396,396);
  c.restore();
  if(charging){
    c.strokeStyle='#9bffdd';c.lineWidth=6;c.beginPath();c.arc(0,0,60+120*m.reload,0,tau);c.stroke();
    c.fillStyle='#002a34';c.font='bold 32px Georgia';c.textAlign='center';c.fillText('Dodge!',0,150);
  }
  meter(0,-301,314,m.life/24,'Midnight Mariner');
  c.restore();
}
function startQuest(){
  predators.push({ghost:true,x:patrol[0][0],y:patrol[0][1],leg:1,face:1,life:24,reload:1.8});
  score=heldGems=delivered=healClock=0;victory=false;volley=[];
  beginVoyage();
  const routes=[[2960,3520],[4660,1400],[1200,4090],[8760,3960],[10880,3100]];
  const [x,y]=routes[Math.floor(random(routes.length))];
  predators.push({flagship:true,x,y,home:{x,y},angle:0,life:36,reload:2});
}
function updateFlagship(m,dt){
  const d=dist(ship,m), alert=aboard&&d<1040;
  const goal=alert?ship:m.home;
  const angle=Math.atan2(goal.y-m.y,goal.x-m.x);
  const speed=alert?(d>610?44:d<400?-42:0):dist(m,m.home)>290?38:25;
  m.angle=alert||dist(m,m.home)>290?angle:time*.09;
  m.x+=dt*speed*Math.cos(m.angle);m.y+=dt*speed*Math.sin(m.angle);
  keepAtSea(m,315);
  if(!alert){m.reload=1.8;return}
  m.reload-=dt;
  if(m.reload<=0){
    m.reload=3.2;
    const side=ship.x<m.x?-1:1;
    for(let j=-2;j<=2;j++){
      const x=m.x+side*163,y=m.y+43+j*57;
      const a=Math.atan2(ship.y-y,ship.x-x)+j*.15;
      volley.push({x,y,a,life:3.2});
      burst({x,y},'#ffbd4a',6);
    }
    tell('Captain Lenny fires! Keep moving!');
  }
}
function cannonFire(dt){
  for(const ball of volley){
    if(ball.ghost&&!haunted){ball.life=0;continue}
    ball.x+=Math.cos(ball.a)*dt*405;ball.y+=Math.sin(ball.a)*dt*405;ball.life-=dt;
    if(aboard&&dist(ball,ship)<95){ball.life=0;hitHull(ball.ghost?1:2,ball.ghost?'Ghostly hit! Keep sailing!':'Direct hit! Dodge the next volley.')}
  }
  volley=volley.filter(b=>b.life>0);
}
function drawFlagship(m){
  c.save();c.translate(m.x,m.y+6*Math.sin(time*1.4));
  stamp(0,0,0,650);
  for(let j=0;j<10;j++){
    const x=(j%2?1:-1)*(88+5*Math.cos(time*2+j));
    const y=-107+Math.floor(j/2)*72+4*Math.sin(time*5+j);
    if(j%3===0)sprite(0,{x,y},52,x>0?-1:1);
    else token(1,x,y,53,x>0?-1:1);
  }
  stamp(1,-7,-42+3*Math.sin(time*2),188);
  stamp(2,0,119+4*Math.sin(time*3),68);
  meter(0,-337,385,m.life/36,'Captain Lenny');
  c.font='bold 25px Georgia';c.textAlign='center';c.lineWidth=7;c.strokeStyle='#251119';
  c.strokeText('First Mate Scott',0,190);c.fillStyle='#fff0bb';c.fillText('First Mate Scott',0,190);
  if(m.reload<.85&&aboard){
    for(let j=-2;j<=2;j++)circle(ship.x<m.x?-160:160,43+j*57,15+5*Math.sin(time*24),'#ffbd32');
  }
  c.restore();
}
function barScene(){
  c.drawImage(barArt,0,0,W,H);
  drawRegulars();
  drawGuests();
  sprite(0,guest,208,hero.face,Math.sin(walk)*.055,-9*Math.abs(Math.sin(walk)));
  c.save();c.textAlign='center';c.fillStyle='#24140fe8';c.beginPath();
  c.roundRect(630,35,660,112,32);c.fill();
  c.font='bold 42px Georgia';c.fillStyle='#fff1c3';
  c.fillText(hp===5?'Fully healed!':'Resting at Port Ruby',960,92);
  meter(960,113,540,hp===5?1:healClock/2,'');c.restore();
}
function victoryScene(){
  c.save();c.fillStyle='#001d36bb';c.fillRect(0,0,W,H);
  c.fillStyle='#072f46';c.strokeStyle='#fed370';c.lineWidth=9;
  c.beginPath();c.roundRect(323,290,1274,700,60);c.fill();c.stroke();
  c.textAlign='center';c.font='bold 108px Georgia';c.fillStyle='#ffda69';
  c.fillText('You won, Captain!',960,467);
  for(let j=-2;j<=2;j++)stamp(3,960+j*167,610,130);
  c.fillStyle='#fff7d8';c.font='bold 49px Georgia';
  c.fillText('Five jewels delivered to Port Ruby',960,762);
  c.fillText('Score  '+score+'   ·   +500 delivery bonus included',960,852);
  c.restore();
}
function hunt(){
  seen.clear();polarSeen.clear();danceStart=-Infinity;showInPort=null;
  digStart=-Infinity;
  shuffleSeas();
  marks=[];enemies=[];barrels.length=0;
  digSites.forEach((sites,island)=>{
    for(const [x,y] of sites){
      const m={island,...local(island,x+random(12)-6,y+random(12)-6),found:false};
      inland(m);marks.push(m);
    }
    const patrolSize=island===volcano?sites.length:5;
    for(let n=0;n<patrolSize;n++){
      const [x,y]=sites[Math.floor((n+.5)*sites.length/patrolSize)];
      const foe={island,...local(island,x+random(148)-74,y+random(148)-74),angle:random(tau),turn:0,life:2};
      if(island===volcano){
        foe.fire=true;
        foe.barrel=n%3===1;
        foe.life=foe.barrel?2:3;
      }
      inland(foe);enemies.push(foe);
    }
  });
  marks.push(...[[-1230,212],[1190,155],[0,0]].map(([x,y])=>({
    island:jungle,x:jungle.x+x,y:jungle.y+y,guarded:x===0,found:false
  })));
  for(let i=0;i<14;i++){
    const a=i*tau/14,r=.43+.32*(i%2);
    enemies.push({island:jungle,snake:true,x:jungle.x+1440*r*Math.cos(a),
      y:jungle.y+920*r*Math.sin(a),angle:a,turn:0,life:2});
  }
  boss={island:jungle,boss:true,x:jungle.x,y:jungle.y,life:16,angle:0,slam:0,ready:0};
  enemies.push(boss);
  for(const p of [...marks,...enemies])inland(p);
  predators=[[6460,1880],[5200,2350],[9340,3040],[deep.x,deep.y]]
    .map(([x,y],i)=>({x,y,home:{x,y},kraken:i===0,mega:i===3,life:[18,4,4,22][i],angle:i,turn:0}));
  startQuest();eastHunt();
  for(const r of rocks)r.used=false;
  goldShots=0;hull=10;shield=time+4;venom=0;
  shots=[]; hp=5; safe=time+2;
}
function burst(p,color,n=16) {
  for(let i=0;i<n;i++){
    const a=random(tau), v=50+random(190);
    sparks.push({x:p.x,y:p.y,vx:v*Math.cos(a),vy:v*Math.sin(a),life:.32+random(.33),color});
  }
}
// Keep the approaches to Fang Isle clear of the northern and western reefs.
const rocks=[
 [2620,4990,2,430],[3230,5340,0,315],[3660,4720,0,240],[3740,5800,0,360],
 [4260,5240,1,750],[4750,4550,0,290],[4900,6010,0,280],[5360,5200,0,390],
 [5950,5630,3,340],[6130,4600,0,285],[6680,5130,0,205],[6860,6180,0,390],
 [7190,5620,3,400],[7890,4710,0,345],[7550,3470,0,220],[9800,1760,1,760],
 [10310,2220,0,255],[9580,990,3,320],[10200,1210,0,290]
].map(([x,y,kind,w])=>({x,y,kind,w}));
// Stagger the fixed wrecks south of Port Plunder, leaving a route around both ends.
const wreckArt=new Image();
wreckArt.src='wrecks.png';
const graveyard=[
  [15500,450,0,530],[16540,350,3,400],[17560,510,1,470],[18580,390,2,560],
  [16030,1250,2,510],[17040,1350,0,610],[18090,1250,3,430],
  [15460,2070,1,480],[16530,2120,3,380],[17590,2110,2,540],[18610,2010,0,445]
].map(([x,y,frame,w])=>({x,y:soundNorth+y,frame,w,kind:3}));
const inGraveyard=p=>p.x>14900&&p.x<19300&&p.y>soundNorth;
rocks.push(...graveyard);
const shoals=rocks.flatMap(r=>r.kind===1?
  [-1,1].map(d=>({x:r.x+d*r.w*.31,y:r.y,r:158})):
  r.frame!==undefined?[{x:r.x,y:r.y,r:r.w*.39+142}]:
  [{x:r.x,y:r.y,r:r.w*.34+66}]);
const deep={x:12200,y:5130}, vortex={x:6300,y:8040};
const zones=[],fixedRocks=rocks.length,fixedShoals=shoals.length;
function shuffleSeas(){
  // Shuffle whole encounters between well-separated patches of open water.
  zones.length=0;rocks.length=fixedRocks;shoals.length=fixedShoals;
  const sites=[[1610,8420],[3990,9010],[7980,1520],[11550,9000],[13230,7040]];
  for(const [name,kind] of [['Sunken Temple',4],['Coral Maze',5],['Lost Fleet',3],['Lantern Reach',2],['Twin Arches',1]]){
    const [x,y]=sites.splice(Math.floor(random(sites.length)),1)[0];
    const z={name,kind,x:x+random(300)-150,y:y+random(300)-150};
    zones.push(z);
    const n=kind===5?9:kind===1?2:kind===3?4:6;
    for(let k=0;k<n;k++){
      const a=tau*k/n+random(.32),d=k===0&&kind!==1?0:520+random(260);
      const type=k===0||[1,3,5].includes(kind)?kind:k%2?0:5;
      const r={x:z.x+d*Math.cos(a),y:z.y+d*Math.sin(a),kind:type,
        w:type===1?740:type===4?490:type===2?435:210+random(120)};
      rocks.push(r);
      if(type===1)for(const sign of [-1,1])shoals.push({x:r.x+sign*230,y:r.y,r:156});
      else shoals.push({x:r.x,y:r.y,r:r.w*.34+66});
    }
  }
  swimmers.length=0;
  for(let n=0;n<240&&swimmers.length<24;n++){
    const x=180+random(worldW-360),y=180+random(worldH-360);
    if(coast({x,y},closest({x,y})).gap>265&&swimmers.every(a=>dist(a,{x,y})>1220))
      swimmers.push({x,y,id:swimmers.length%4,phase:random(tau)});
  }
}
function hitHull(damage,message){
  if(!aboard||time<shield)return;
  shield=time+1.6;hull=Math.max(0,hull-damage);
  burst(ship,'#ff8543',25);tell(message);
  if(!hull){
    Object.assign(ship,homeBerth);hull=10;shield=time+5;
    shots=[];tell('Ship repaired at Palm Key. Loot saved!');
  }
}
function current(dt){
  const d=dist(ship,vortex);
  if(!aboard||d>620)return;
  const angle=Math.atan2(vortex.y-ship.y,vortex.x-ship.x);
  const pull=dt*(1-d/620)*290;
  ship.x+=pull*(Math.cos(angle)+.62*Math.sin(angle));
  ship.y+=pull*(Math.sin(angle)-.62*Math.cos(angle));
  if(d<286)hitHull(2,'Whirlpool! Sail out of the spiral!');
}
function drawVortex(){
  c.save();c.translate(vortex.x,vortex.y);c.rotate(time*1.44);
  c.drawImage(depths,656,10,568,556,-356,-356,712,712);
  for(let n=0;n<32;n++){
    const r=355+n%5*39;
    c.strokeStyle='rgba(200,250,255,'+(.6-.1*(n%5))+')';
    c.lineWidth=3+n%4;c.beginPath();c.arc(0,0,r,n*2.4,n*2.4+.14);c.stroke();
  }
  c.restore();
}
function avoidRocks(){
  for(const rock of shoals){
    const d=dist(ship,rock);
    if(d>=rock.r)continue;
    const a=Math.atan2(ship.y-rock.y,ship.x-rock.x);
    ship.x=rock.x+rock.r*Math.cos(a);ship.y=rock.y+rock.r*Math.sin(a);
  }
}
const salvage=()=>aboard&&rocks.find(r=>r.kind===3&&!r.used&&
  (r.frame===undefined||r.frame===3)&&dist(r,ship)<410);
function regionName(p){
  if(fogSea(p))return 'The Forgotten Sea';
  if(p.x>19300)return 'Uncharted East';
  if(inGraveyard(p))return 'Shipwreck Sound';
  if(dist(p,vortex)<1150)return 'The Maelstrom';
  if(dist(p,deep)<1450)return 'Shark Deep';
  const zone=zones.find(z=>dist(z,p)<1250);
  if(zone)return zone.name;
  if(p.y>6750||p.x>10750)return 'Uncharted Sea';
  if(p.y<4200)return 'Open Sea';
  if(p.x<3050)return 'Beacon Bay';
  if(p.x<5500)return 'Needle Strait';
  if(p.x<8150)return 'Wreckwater';
  return 'Sunset Gate';
}
function marker(p,glyph,color){
  c.save();c.textAlign='center';c.font='bold 52px Georgia';
  const y=p.y-78+6*Math.sin(time*4);
  circle(p.x,y,39,'#fff4bf');circle(p.x,y,34,color);
  c.fillStyle='#fff';c.fillText(glyph,p.x,y+17);c.restore();
}
function drawReefs(){
  for(const r of rocks){
    if(Math.abs(r.x-cx-W/2)>W/2+500||Math.abs(r.y-cy-H/2)>H/2+600)continue;
    if(r.frame!==undefined){
      const w=r.w,h=w/2;
      c.save();c.translate(r.x,r.y);
      c.fillStyle='#00324c66';c.beginPath();c.ellipse(0,0,w*.49,h*.45,0,0,tau);c.fill();
      c.scale(r.y>soundNorth+1810?-1:1,1);
      c.drawImage(wreckArt,r.frame%2*887,r.frame<2?0:448,887,439,-w/2,-h*.73,w,h);
      c.restore();
      if(r.frame===3&&!r.used)marker(r,'+','#198259');
      continue;
    }
    const h=r.w*(r.kind===1?.8:r.kind===2?1.18:1);
    const top=r.y-h*.78;
    if(r.kind>=4)c.drawImage(depths,r.kind===4?0:642,573,r.kind===4?640:612,680,r.x-r.w/2,top,r.w,h);
    else c.drawImage(reefs,r.kind%2*627,r.kind>1?627:0,627,627,r.x-r.w/2,top,r.w,h);
    if(r.kind===2){
      c.save();c.translate(r.x,top+h*.16);c.rotate(time*.8);
      const light=c.createLinearGradient(0,0,850,0);
      light.addColorStop(0,'#fff9aad9');light.addColorStop(1,'#fffba000');
      c.fillStyle=light;c.beginPath();c.moveTo(0,0);c.lineTo(850,-155);c.lineTo(850,155);c.fill();c.restore();
    }
    if(r.kind===3&&!r.used)marker(r,'+','#198259');
  }
}
function canBoard(){if(inTown())return dist(hero,atQuay()?gangway:visiting()?pier:dock)<133;return dist(hero,ship)<410 || (landing && dist(hero,landing)<185)}
function dig(){
  if(diving)return;
  if(!live||paused||victory||aboard||inBar||inTown()||exploring())return;
  const m=near();
  if(m)hero.face=Math.sign(m.x-hero.x)||hero.face||1;
  if(!m?.dug){digStart=time;swing=0;}
  if(!m){tell('Stand on a red X to dig.');return}
  if(m.lock?.life>0){tell('Defeat '+m.lock.name+' first!');return}
  if(m.guarded&&boss.life>0){tell('Defeat the Jungle King first!');return}
  if(!m.dug){
    m.dug=true;
    venom=0;
    burst(m,'#bc733e',12);
    until=0;
    return;
  }
  digStart=-Infinity;
  m.found=true;crewCheer=time+2;
  burst(m,'#ffce21',30);
  score+=100;
  if(m.gold){score+=400;tell('Bottle treasure! +500');return}
  if(remaining()&&Math.random()<.05){
    heldGems++;
    score+=250;
    if(!remaining())jewels=[];
    tell(remaining()?'Treasure and a jewel! +350':'+350 · Dock at Port Ruby ♥ to win!');
    return;
  }
  tell(count()===marks.length?'All chests found! +100':cleared(hero.island)?'+100 · Island cleared! Board your ship.':'Treasure found! +100');
}
function interact(){
  if(!live||paused)return;
  if(victory){victory=false;resetInput();tell('Keep exploring, Captain!');return}
  if(inBar){
    hero.y=town.y-50;inBar=false;window.locationMusic?.(null);resetInput();tell('Back to the docks!');return;
  }
  if(eastService()){service();return}
  if(diving){tell("Swim to the center to surface!");return}
  if(atBar()){
    tavernCrowd();inBar=true;window.locationMusic?.('ruby');healClock=0;guest.x=960;guest.y=1010;venom=0;resetInput();return;
  }
  const wreck=salvage();
  if(wreck){
    hull=10;wreck.used=true;burst(ship,'#90ffdd');tell('Salvaged planks! Hull fully repaired.');return;
  }
  if(nearQuay()){
    Object.assign(ship,{x:gangway.x,y:quay.y+489+shipMargin,angle:Math.PI/2});
    Object.assign(hero,gangway,{island:quay});landing={...gangway};
    aboard=false;safe=time;venom=0;cooldown=0;
    tell('Merchant’s Quay · Visit the stalls up north!');return;
  }
  if(atQuay()&&!canBoard()){
    const vendor=seller();
    if(vendor)trade(vendor);
    else tell('Full healing on the left · Cannonballs on the right');
    return;
  }
  if(nearPlunder()){
    Object.assign(ship,{x:pier.x,y:plaza(768,1002).y+shipMargin,angle:Math.PI/2});
    Object.assign(hero,pier,{island:plunder});
    landing={...pier};aboard=false;cooldown=0;venom=0;
    window.locationMusic?.('plunder');
    tell('Port Plunder · Head north to the gold fountain!');
    return;
  }
  if(visiting()&&!canBoard()){
    const event=portAction();
    if(event){
      showInPort={...event,start:time};tell(event.message);
    }else tell(showInPort?showInPort.message:'Return to the anchor on the southern pier.');
    return;
  }
  if(nearPort()){
    Object.assign(ship,{x:town.x,y:town.y+620,angle:0});
    Object.assign(hero,dock,{island:town});landing={...dock};
    aboard=false;safe=time;cooldown=0;
    if(heldGems){
      delivered+=heldGems;heldGems=0;
      tell('Jewels delivered! '+delivered+' of 5 at Port Ruby.');
      if(delivered===5){victory=true;score+=500;resetInput()}
    }else tell('Walk north and use E at the tavern door.');
    return;
  }
  if(inTown()&&!canBoard()){tell('Go to the heart or return to the anchor.');return}
  if(aboard){
    if(count()===marks.length&&delivered===5){hunt();tell('New hunt! '+marks.length+' treasures await.');return}
    if(inGraveyard(ship)){tell('Sail around the wrecks · Green + repairs your hull');return}
    const island=closest(ship);
    if(radius(ship,island)>1.28){tell('Sail closer to the beach!');return}
    Object.assign(hero,offset(ship,island,-74),{island}); inland(hero);
    landing={x:hero.x,y:hero.y};
    aboard=false; safe=time+2; cooldown=0;
    if(exploring()){
      welcomeAnimals(island);
      window.locationMusic?.(island===refuge?'falls':'snow');
    }
    tell(island.east?island.tip:island===tiny?'Welcome to Palm Key! Press E to board.':exploring()?island.name+' · Walk close to spot '+wildlifeGroup().species.length+' species!':island===volcano?'Dig at red Xs. Run from flashing barrels!':island===jungle?'Follow the paths to the Jungle King!':'Hold Space or Sword to fight!');
  } else if(atStone()&&!celebrating()){
    danceStart=time;
    tell('The animals are coming! Stay for the fireworks!');
  } else if(exploring()&&!canBoard()){
    tell(wildlifeClue());
  } else if(near()){
    tell(near().dug?'Press X or tap Open!':'Press X or tap Dig!');
  } else if(canBoard()){
    danceStart=-Infinity;
    showInPort=null;
    const wildlifeVisit=exploring();
    if(visiting()||wildlifeVisit)window.locationMusic?.(null);
    aboard=true; until=0; shield=time+3;venom=0;
    if(wildlifeVisit)tell(passengers.size===2?'All four animal friends aboard!':'Two animal friends aboard!');
    if(count()===marks.length&&delivered===5) {burst(ship,'#ffd847',60);tell('Well done, Captain! All treasure aboard!')}
  } else tell('Stand on a red X to dig, or walk to your ship.');
}
// Once lit, a barrel stays on the ground even if its carrier falls.
const barrels=[],blastRadius=175;
function lightBarrel(e){
  if(e.lit)return;
  e.lit=true;
  barrels.push({x:e.x,y:e.y,at:time+1.65,carrier:e});
}
function updateBarrels(){
  for(let i=barrels.length-1;i>=0;i--){
    const b=barrels[i];
    if(time<b.at)continue;
    barrels.splice(i,1);
    b.carrier.life=0;
    burst(b,'#ff5723',45);burst(b,'#ffe486',24);
    if(!aboard&&hero.island===volcano&&safe<=time&&dist(hero,b)<blastRadius)
      hurt(1,'Boom! Run outside the flashing ring!');
  }
}
function drawBarrels(){
  for(const b of barrels){
    const t=b.at-time;
    c.save();c.translate(b.x,b.y);
    circle(0,0,blastRadius,'#ff361d42');
    c.strokeStyle=Math.sin(t*19)>0?'#fffbc1':'#ff5014';c.lineWidth=7;
    c.beginPath();c.arc(0,0,blastRadius,0,tau);c.stroke();
    circle(0,0,blastRadius*limit(1-t/1.65,0,1),'#ff920652');
    if(b.carrier.life<=0){
      c.fillStyle='#ba251a';c.strokeStyle='#481c16';c.lineWidth=5;
      c.beginPath();c.roundRect(-24,-27,48,54,9);c.fill();c.stroke();
      c.fillStyle='#ffc54a';for(const y of [-21,15])c.fillRect(-26,y,52,6);
      c.fillStyle='white';c.font='bold 26px Georgia';c.textAlign='center';c.fillText('!',0,10);
    }
    circle(0,-36,6+3*Math.sin(t*31),'#fff292');
    c.restore();
  }
}
function damage(e,amount) {
  if(e.guns?.some(g=>g.life>0)){tell('Break both cannons first!');return}
  if(e.east){
    e.life-=amount;burst(e,'#ffbe44');
    if(e.life<=0){
      score+=e.boss?500:75;
      tell(e.boss?'Victory! Dig at the center · +500':e.name+' defeated! +75');
      burst(e,'#fff4aa',42);
    }
    return;
  }
  e.life-=amount;
  if(e.barrel)lightBarrel(e);
  if(e.life<=0)score+=e.boss?500:e.snake?40:25;
  burst(e,e.life<=0?'#fff9dc':'#ffae40');
  if(e.admiral&&e.life<=0){
    eruption=[];jewels.push({x:e.x,y:e.y,island:volcano});
    burst(e,'#50ffbb',60);tell('Admiral Ash fell! Walk over his jewel.');
  }else if(e.boss&&e.life<=0){tell('The crown is yours! Dig at the center.');burst(e,'#ffcf32',48)}
  if(e.life>0&&!e.boss&&!e.lit){
    e.x+=(e.x-hero.x)*.5; e.y+=(e.y-hero.y)*.5; inland(e);
  }
}
function attack(target){
  if(diving)return;
  if(inTown()||exploring()||!live||paused||cooldown>time)return;
  cooldown=time+(aboard?.46:.34);
  if(aboard){
    const aim=target||predators.filter(e=>e.life>0&&(!e.ghost||haunted)&&dist(e,ship)<1150).sort((a,b)=>dist(a,ship)-dist(b,ship))[0]||enemies.filter(e=>!e.boss&&e.life>0&&dist(e,ship)<1450).sort((a,b)=>dist(a,ship)-dist(b,ship))[0];
    const a=aim?Math.atan2(aim.y-ship.y,aim.x-ship.x):ship.angle;
    const ball={x:ship.x+60*Math.cos(a),y:ship.y+60*Math.sin(a),a,life:1.85};
    if(goldShots){ball.gold=true;goldShots--}
    shots.push(ball);burst(ball,'#fff3c1',8);
  }else{
    digStart=-Infinity;
    swing=time+.31;
    const foe=enemies.filter(e=>e.life>0&&dist(hero,e)<230).sort((a,b)=>dist(hero,a)-dist(hero,b))[0];
    if(foe){
      hero.face=Math.sign(foe.x-hero.x)||1;
      const lunge=Math.max(0,1-90/dist(hero,foe));
      hero.x+=(foe.x-hero.x)*lunge;hero.y+=(foe.y-hero.y)*lunge;inland(hero);
    }
    for(const e of enemies) if(e.life>0 && dist(e,hero)<178){
      hero.face=e.x>hero.x?1:-1; damage(e,1);
    }
  }
}
function hurt(n,msg){
  hp=Math.max(0,hp-n);safe=time+1.65;burst(hero,venom?'#96eb23':'#ff604d');
  if(msg)tell(msg);
  if(!hp){
    aboard=true;hp=5;venom=0;shield=time+4;
    tell('Back aboard! Your treasure is safe.');
  }
}
function guardTemple(dt){
  const active=!aboard&&dist(hero,jungle)<470;
  if(!active)boss.slam=0;
  if(boss.slam){
    if(time>=boss.slam){
      if(dist(hero,boss)<220&&safe<time)hurt(2,'Ground slam! Dodge the red circle.');
      burst(boss,'#ff9f25',45);boss.slam=0;boss.ready=time+1.65;
    }
    return;
  }
  const goal=active?hero:jungle;
  boss.angle=Math.atan2(goal.y-boss.y,goal.x-boss.x);
  if(dist(boss,goal)>(active?100:4)){
    boss.x+=Math.cos(boss.angle)*dt*128;boss.y+=Math.sin(boss.angle)*dt*128;
  }
  if(active&&time>=boss.ready&&dist(boss,hero)<175){
    boss.slam=time+1.05;tell('Dodge! Leave the red circle!');
  }
}
function seaBattle(dt){
  predators=predators.filter(m=>m.life>0);
  cannonFire(dt);
  for(const m of predators){
    if(m.fleet){
      if(time>=tideEnd||tide!==7){m.life=0;continue}
      m.x=m.home.x+140*Math.sin(time*.42);m.y=m.home.y+230*Math.cos(time*.21);
      if(aboard&&dist(ship,m)<1150&&(m.reload-=dt)<=0){
        volley.push({x:m.x,y:m.y,a:Math.atan2(ship.y-m.y,ship.x-m.x),life:3});m.reload=4;
      }
      continue;
    }
    if(m.ghost){updateMariner(m,dt);continue}
    if(m.flagship){updateFlagship(m,dt);continue}
    const d=dist(ship,m);
    const hunting=aboard&&d<(m.mega?1320:m.kraken?1100:730);
    if(hunting || dist(m,m.home)>360){
      const goal=hunting?ship:m.home;
      m.angle=Math.atan2(goal.y-m.y,goal.x-m.x);
    }else if(time>=m.turn){m.turn=time+2;m.angle=random(tau)}
    const reach=m.rare?184:m.serpent?198:m.mega?233:m.kraken?202:130;
    if(hunting&&d<reach){
      hitHull(m.kraken||m.mega?2:1,m.rare?m.title+'! Hold Fire!':m.serpent?'Sea serpent! Hold Fire!':m.mega?'Megalodon! Hold Fire!':m.kraken?'Kraken! Hold Fire!':'Shark attack! Hold Fire!');
    }else{
      const step=dt*(hunting?(m.mega?370:m.kraken?228:264):56);
      m.x+=step*Math.cos(m.angle);m.y+=step*Math.sin(m.angle);
      keepAtSea(m,95);
      m.x=limit(m.x,100,worldW-100);m.y=limit(m.y,100,worldH-100);
    }
  }
  if(!aboard)hull=Math.min(10,hull+dt*.45);
}
const cells=[[36,8,353,372],[437,5,380,378],[865,26,342,349],
  [30,416,348,390],[414,388,421,424],[838,400,416,404],[5,870,410,315]];
function token(id,x,y,h,flip=1){
  const crop=cells[id],w=h*crop[2]/crop[3];
  c.save();c.translate(x,y);c.scale(flip,1);
  c.drawImage(beasts,...crop,-w/2,-h/2,w,h);c.restore();
}
function meter(x,y,w,fraction,title){
  c.fillStyle='#26182a';c.fillRect(x-w/2-3,y-3,w+6,19);
  c.fillStyle=fraction>.35?'#77e24f':'#ff593c';c.fillRect(x-w/2,y,w*fraction,13);
  if(title){
    c.save();c.textAlign='center';c.font='bold 29px Georgia';c.strokeStyle='#211525';c.lineWidth=7;
    c.strokeText(title,x,y-12);c.fillStyle='#fff5c4';c.fillText(title,x,y-12);c.restore();
  }
}
const deckArt=new Image();
deckArt.src='deckhands.png';
function deckSprite(cell,x,y,size,flip=1){
  const w=deckArt.width/2,h=deckArt.height/2;
  c.save();c.translate(x,y);c.scale(flip,1);
  c.drawImage(deckArt,cell%2*w,Math.floor(cell/2)*h,w,h,-size/2,-size/2,size,size);
  c.restore();
}
// Polar bear and penguin by the captain, macaw and jaguar beside the monkey.
const polarGuests=[[0,-42,-34],[1,42,-34]];
const forestGuests=[[0,-41,54],[10,41,54]];
const passengers=new Set();
function welcomeAnimals(island){
  passengers.add(island===glacier?polarGuests:forestGuests);
}
function drawPassenger(id,side,polar){
  const cell=id%6;
  const image=polar?polarArt:id<6?fauna:rainforest;
  const crop=polar?polarCrops[id]:[cell%3*512,Math.floor(cell/3)*512,512,512];
  const size=polar?38:36;
  const scale=size/Math.max(crop[2],crop[3]);
  const w=crop[2]*scale,h=crop[3]*scale;
  const beat=time*4+side+id;
  c.fillStyle='#46260755';c.beginPath();c.ellipse(0,13,w*.37,4,0,0,tau);c.fill();
  c.translate(0,-2*Math.abs(Math.sin(beat)));
  c.scale(-side,1);c.rotate(.09*Math.sin(beat));
  c.drawImage(image,...crop,-w/2,-h/2,w,h);
}
function vessel(){
  const angle=ship.angle+Math.PI/2,bob=4*Math.sin(time*2);
  c.save();c.translate(ship.x,ship.y+bob);c.rotate(angle);c.scale(shipScale,shipScale);
  c.drawImage(galleon,-112,-137,224,274);
  // Enlarge just the square sail around its yard without changing the hull.
  c.save();c.translate(0,-82);c.scale(1.17,1.24);c.translate(0,82);
  c.beginPath();c.moveTo(-43,-81);c.quadraticCurveTo(0,-94,43,-81);
  c.arc(43,-81,5,-Math.PI/2,Math.PI/2);
  c.lineTo(46,-54);c.quadraticCurveTo(0,-68,-46,-54);
  c.lineTo(-43,-76);c.arc(-43,-81,5,Math.PI/2,Math.PI*1.5);
  c.closePath();c.clip();
  c.drawImage(galleon,-112,-137,224,274);
  if(sailStyle){
    c.fillStyle=['','#fa343676','#17baff80','#bc58ff85','#29ed9385'][sailStyle];
    c.fillRect(-50,-98,100,48);
  }
  c.restore();
  // Keep the crew upright as the ship turns under them.
  function station(x,y,paint){
    c.save();c.translate(x,y);c.rotate(-angle);if(time<crewCheer||time%26>23)c.translate(0,-8*Math.abs(Math.sin(time*10+x)));paint();c.restore();
  }
  const stride=Math.sin(time*1.15);
  const hasGuests=passengers.size>0;
  for(const group of passengers){
    for(const [id,x,y] of group){
      station(x,y,()=>drawPassenger(id,Math.sign(x),group===polarGuests));
    }
  }
  if(aboard)station((hasGuests?4:14)*stride,-30,()=>sprite(0,{x:0,y:0},hasGuests?46:53,stride>0?1:-1,0,-2*Math.abs(Math.sin(time*6))));
  station(-31,hasGuests?10+4*stride:17+13*stride,()=>token(1,0,0,hasGuests?40:46,1));
  station(31,hasGuests?10-4*stride:7+11*Math.cos(time),()=>deckSprite(3,0,0,hasGuests?42:50,-1));
  station((passengers.has(forestGuests)?4:14)*Math.sin(time*2),51,()=>token(2,0,-3*Math.abs(Math.sin(time*7)),34));
  station(0,93,()=>{
    c.rotate(.08*Math.sin(time*2));
    deckSprite(2,0,0,hasGuests?49:57);
  });
  c.restore();
  if(aboard)meter(ship.x,ship.y+((ship.y-cy<shipMargin+30?151:-157)*shipScale),220,hull/10);
}
function drawThreats(){
  for(const m of predators){
    if(m.fleet){
      c.drawImage(ghostArt,m.x-154,m.y-190,308,308);
      eastSprite(7,m.x,m.y,85);meter(m.x,m.y-184,180,m.life/8,'Bone Fleet');continue;
    }
    if(m.rare){
      wonder(m.rare,m.x,m.y+9*Math.sin(time*2),275);
      meter(m.x,m.y-166,250,m.life/14,m.title);continue;
    }
    if(m.serpent){
      eastSprite(12,m.x,m.y+7*Math.sin(time*4),275,Math.cos(m.angle)>0);
      meter(m.x,m.y-165,244,m.life/18,'Sea serpent');continue;
    }
    if(m.ghost){drawMariner(m);continue}
    if(m.flagship){drawFlagship(m);continue}
    if(m.mega){
      c.save();c.translate(m.x,m.y+9*Math.sin(time*3));c.scale(Math.cos(m.angle)>0?1:-1,1);
      c.drawImage(depths,5,32,624,508,-208,-166,416,332);c.restore();
      meter(m.x,m.y-194,320,m.life/22,'Megalodon');continue;
    }
    const h=m.kraken?272:78;
    token(m.kraken?5:6,m.x,m.y+6*Math.sin(time*4),h,Math.cos(m.angle)>0?1:-1);
    if(dist(m,ship)<950||m.kraken)
      meter(m.x,m.y-h/2-25,h*.95,m.life/(m.kraken?18:4),m.kraken?'The Kraken':'');
  }
}

function update(dt){
  if(victory)return;
  if(!inBar){time+=dt;updateSky(dt)}
  if(showInPort&&time-showInPort.start>=showInPort.duration)showInPort=null;
  if(keys.has('Space')||keys.has('hold'))attack();
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  const x=dx+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
  const y=dy+held('KeyS','ArrowDown')-held('KeyW','ArrowUp');
  const mag=Math.hypot(x,y), p=aboard?ship:hero;
  if(inBar){
    jigTime+=dt;
    if(hp<5){
      healClock+=dt;
      if(healClock>=2){hp++;healClock-=2}
    }
    if(mag>.13){
      const step=dt*440/Math.max(1,mag);
      guest.x=limit(guest.x+x*step,465,1455);
      guest.y=limit(guest.y+y*step,535,1155);
      if(x)hero.face=Math.sign(x);walk+=dt*14;
    }
    return;
  }
  if(mag>.13){
    const step=dt*(aboard?510:310)/Math.max(1,mag);
    const onPier=visiting()&&p.y>plaza(768,734).y;
    const onGangway=atQuay()&&p.y>quay.y+235;
    p.x+=x*step;p.y+=y*step;
    if(onGangway)p.x=limit(p.x,gangway.x-45,gangway.x+45);
    if(onPier)p.x=limit(p.x,plunder.x-42*plunder.size,plunder.x+42*plunder.size);
    if(aboard){
      ship.angle=Math.atan2(y,x);
      keepAtSea(ship,150); // Keep narrow channels and landing sites accessible.
      avoidRocks();
      ship.x=limit(ship.x,100,worldW-shipMargin);ship.y=limit(ship.y,shipMargin,worldH-shipMargin);
      if(Math.random()<.5) sparks.push({x:p.x-125*shipScale*Math.cos(p.angle),y:p.y-125*shipScale*Math.sin(p.angle),vx:random(70)-35,vy:random(70)-35,life:.45,color:'#e0ffff'});
    }else{
      inland(hero);if(x)hero.face=Math.sign(x);walk+=dt*15;
    }
  }
  for(const b of shots){
    b.x+=dt*930*Math.cos(b.a);b.y+=dt*930*Math.sin(b.a);b.life-=dt;
    const monster=predators.find(e=>e.life>0&&(!e.ghost||haunted)&&(e.flagship?Math.abs(e.x-b.x)<166&&Math.abs(e.y-b.y)<305:dist(e,b)<(e.ghost?160:e.rare?115:e.fleet?123:e.serpent?115:e.mega?161:e.kraken?116:57)));
    if(monster){
      monster.life-=b.gold?4:2;b.life=0;burst(monster,'#9fefff');
      if(monster.ghost&&monster.life<=0){
        score+=750;burst(monster,'#76ffcb',65);volley=volley.filter(b=>!b.ghost);
        tell('Midnight Mariner banished! +750');
      }else if(monster.life<=0){score+=monster.flagship?1000:monster.serpent||monster.mega||monster.kraken?500:100;burst(monster,'#ffe66c',32);tell(monster.flagship?'Captain Lenny defeated! +1000':monster.rare?monster.title+' defeated!':monster.fleet?'Bone Fleet ship sunk!':monster.serpent?'Sea serpent defeated!':monster.mega?'Megalodon defeated!':monster.kraken?'Kraken defeated!':'Shark chased away!')}
      continue;
    }
    const e=enemies.find(e=>!e.boss&&e.life>0&&dist(e,b)<57);
    if(e){damage(e,2);b.life=0}
  }
  shots=shots.filter(b=>b.life>0);
  updateBarrels();
  enemies=enemies.filter(e=>e.life>0);
  const entered=aboard&&inGraveyard(ship);
  if(entered!==haunted){
    haunted=entered;
    window.locationMusic?.(haunted?'wrecks':null);
  }
  eastTick(dt);current(dt);seaBattle(dt);updateJewels();discover();
  if(venom&&time>=venom){venom=0;if(!aboard)hurt(1,'Venom!');}
  for(const e of enemies){
    if(e.east){eastFoe(e,dt);continue}
    if(e.admiral){summit(dt);continue}
    if(e.boss){guardTemple(dt);continue}
    if(e.lit)continue;
    const chase=!aboard&&hero.island===e.island&&dist(hero,e)<315&&safe<time;
    if(e.barrel&&chase&&dist(hero,e)<135){
      lightBarrel(e);tell('Run outside the flashing ring!');continue;
    }
    if(chase)e.angle=Math.atan2(hero.y-e.y,hero.x-e.x);
    else if(e.turn<time){e.turn=time+.7+random(2);e.angle=random(tau)}
    const step=dt*(chase?(e.snake?165:102):57);
    e.x+=step*Math.cos(e.angle);e.y+=step*Math.sin(e.angle);inland(e);
    if(chase&&!e.barrel&&dist(hero,e)<63){
      if(e.snake)venom=time+2;
      hurt(1,e.snake?'Snake bite! Dig or board to cure venom.':'');
    }
  }
  for(const s of sparks){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt}
  sparks=sparks.filter(s=>s.life>0);
}

// Extend the ocean beyond the painted map so the entire coast is navigable.
const fangArt=new Image();
fangArt.src='fang.png';
const seaColor='#057dd7';

// Fade only the painted water. Land, surf and piers can touch the very
// edge of an image, so a rectangular fade alone would cut into them.
function blendWater(island,g,x,y,w,h){
  // Only use the walking boundary for wild shores. Port roofs and
  // piers extend much farther than the walkable ground.
  const wild=island===jungle||island===volcano||island===crystal||island===cove;
  const mask=document.createElement('canvas');
  mask.width=W/4;mask.height=H/4;
  const m=mask.getContext('2d');
  m.imageSmoothingQuality='high';
  m.drawImage(g.canvas,0,0,mask.width,mask.height);
  let pixels;
  try{
    pixels=m.getImageData(0,0,mask.width,mask.height);
  }catch(error){
    // Browsers can block pixel reads when opening index.html from disk.
    if(error.name==='SecurityError')return;
    throw error;
  }
  const data=pixels.data;
  for(let j=0;j<mask.height;j++){
    for(let i=0;i<mask.width;i++){
      const k=4*(j*mask.width+i);
      const u=i*4+2,v=j*4+2;
      const edge=Math.min(u-x,x+w-u,v-y,y+h-v);
      if(!data[k+3]||(!wild&&edge>=155))continue;
      const red=data[k],green=data[k+1],blue=data[k+2];
      const water=limit(Math.min(blue-red-42,blue-green-10,green-red+4)/22,0,1);
      const t=limit(edge/155,0,1);
      let alpha=1-water*(1-t*t*(3-2*t));
      if(wild){
        const d=coast(local(island,(u-192)/2,(v-128)/2),island).gap/island.size;
        const f=limit((d-70)/105,0,1);
        alpha*=1-f*f*(3-2*f);
        // Ease out even white wave highlights at the crop boundary.
        alpha*=limit(edge/12,0,1);
      }
      if(island===volcano)alpha*=limit((v-y)/40,0,1);
      data[k+3]=255*alpha;
    }
  }
  m.putImageData(pixels,0,0);
  g.save();
  g.globalCompositeOperation='destination-in';
  g.drawImage(mask,0,0,W,H);
  g.restore();
}
function paintMap(island){
  if(island.east)return;
  const map=document.createElement('canvas');map.width=W;map.height=H;
  island.map=map;
  const g=map.getContext('2d');
  if(island===tiny){
    // Palm Key still shares the original atlas with Port Ruby.
    g.drawImage(coasts,409,286,274,183,1010,700,548,366);
    blendWater(island,g,1010,700,548,366);
    // The bright shallows extend past the crop. Feather them back to
    // open water without fading the palms or the western tip of the beach.
    g.save();
    g.globalCompositeOperation='destination-in';
    for(const [x,y,u,v] of [[1010,0,1110,0],[1075,772,1150,860],[0,700,0,716],[1558,0,1518,0],[0,1066,0,1038]]){
      const fade=g.createLinearGradient(x,y,u,v);
      fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
      g.fillStyle=fade;g.fillRect(0,0,W,H);
    }
    g.restore();
    return;
  }
  if(island===town){
    g.drawImage(coasts,0,512,768,512,192,128,1536,1024);
    // The tavern roof extends above the atlas cell.
    g.drawImage(coasts,193,478,371,62,578,60,742,124);
    blendWater(island,g,192,60,1536,1092);
    return;
  }
  const art=island===glacier?iceArt:island===refuge?falls:island===quay?quayArt:
    island===plunder?portArt:island===jungle?fangArt:island===volcano?craterArt:
    island===cove?coveArt:riftArt;
  g.drawImage(art,192,128,1536,1024);
  blendWater(island,g,192,128,1536,1024);
}
function circle(x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
const crops=[[90,4,501,600],[704,110,488,492],[146,631,340,622],[689,710,497,455]];
// The raised lid, dark interior and check mark identify collected treasure.
function emptyChest(m){
  c.save();c.translate(m.x,m.y);c.lineWidth=4;c.strokeStyle='#452320';
  function panel(x,y,w,h,color){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,6);c.fill();c.stroke();
  }
  panel(-39,-53,78,49,'#dfaa4e');
  panel(-32,-46,64,35,'#81462b');
  panel(-41,-6,82,43,'#92502c');
  for(const x of [-37,26])panel(x,3,11,34,'#d29948');
  panel(-45,-14,90,27,'#efb550');
  panel(-37,-8,74,15,'#271623');
  c.lineJoin=c.lineCap='round';
  c.beginPath();c.moveTo(-13,-30);c.lineTo(-4,-21);c.lineTo(14,-39);
  c.lineWidth=10;c.stroke();c.lineWidth=6;c.strokeStyle='#aaff95';c.stroke();
  c.restore();
}
function sprite(id,p,h,flip=1,angle=0,bob=0){
  const crop=crops[id],w=h*crop[2]/crop[3];
  c.save();c.translate(p.x,p.y);
  c.fillStyle='#38180a40';c.beginPath();c.ellipse(0,id===2?12:h*.34,w*.43,12,0,0,tau);c.fill();
  c.translate(0,bob);c.rotate(angle);c.scale(flip,1);
  c.drawImage(crew,...crop,-w/2,-h/2,w,h);c.restore();
}
// Swim loops stay entirely offshore. Dolphins leap at the crest of each loop.
const animalCrops=[[48,128,557,396],[680,55,523,501],[22,671,598,529],[638,665,598,535]];
const swimmers=[];
function swim(){
  for(const a of swimmers){
    if(a.x<cx-200||a.x>cx+W+200||a.y<cy-140||a.y>cy+H+140)continue;
    const t=time*(a.id===0?1.1:.63)+a.phase;
    const x=a.x+Math.sin(t)*107,y=a.y+Math.cos(t)*42;
    if(radius({x,y},closest({x,y}))<1.18||shoals.some(r=>dist({x,y},r)<r.r))continue;
    const lift=a.id===0?Math.max(0,Math.sin(t*2))*44:0;
    const crop=animalCrops[a.id],w=a.id===1?85:117,h=w*crop[3]/crop[2];
    c.save();c.translate(x,y);
    c.strokeStyle='#bffaffaa';c.lineWidth=3;c.beginPath();c.ellipse(0,12,w*.55,14,0,0,tau);c.stroke();
    c.translate(0,-lift);c.scale(Math.cos(t)>0?1:-1,1);c.rotate(.14*Math.sin(t*3));
    c.drawImage(wildlife,...crop,-w/2,-h/2,w,h);c.restore();
  }
}
const glints=Array.from({length:4300},()=>[random(worldW),random(worldH),random(tau)]);
function ocean(){
  const p=atQuay()?quay:inTown()&&!visiting()?town:aboard?ship:hero;
  // Extend the camera over open water along the narrow western passage.
  cx=limit(p.x-W/2,100-shipMargin,worldW-W);cy=limit(p.y-H/2,0,worldH-H);
  c.setTransform(.8,0,0,.8,-cx*.8,-cy*.8);
  c.fillStyle=seaColor;c.fillRect(cx,cy,W,H);
  if(cx+W>19300){
    const shade=c.createLinearGradient(19300,0,21500,0);
    shade.addColorStop(0,'#047dd700');shade.addColorStop(1,'#008fba');
    c.fillStyle=shade;c.fillRect(cx,cy,W,H);
  }
  for(const i of islands){
    if(i.east){eastIsland(i);continue}
    const x=i.x-960*i.size,y=i.y-615*i.size;
    if(x+W*i.size>=cx&&x<=cx+W&&y+H*i.size>=cy&&y<=cy+H)
      c.drawImage(i.map,x,y,W*i.size,H*i.size);
  }
  for(const [x,y,a] of glints){
    if(x<cx-35||x>cx+W||y<cy||y>cy+H||radius({x,y},closest({x,y}))<1.16)continue;
    c.fillStyle='rgba(170,243,255,'+(.26+.21*Math.sin(time*2+a))+')';
    c.fillRect(x+7*Math.sin(time+a),y,12+a*4,4);
  }
  drawVortex();swim();
  drawReefs();
}
function markerOnMap(x,y,glyph){
  c.save();c.font='bold 30px Georgia';c.textAlign='center';c.fillStyle='#ffde46';c.strokeStyle='#332119';c.lineWidth=5;
  const u=1599+x*282/worldW,v=42+y*164/worldH;
  c.strokeText(glyph,u,v);c.fillText(glyph,u,v);c.restore();
}
function chart(){
  c.setTransform(.8,0,0,.8,0,0);
  const p=aboard?ship:hero, i=closest(p);
  if(p.x-cx>1480&&p.y-cy<335)c.translate(-1558,0);
  c.fillStyle='#03243cdd';c.strokeStyle='#ffda83';c.lineWidth=4;
  c.beginPath();c.roundRect(1582,22,314,222,22);c.fill();c.stroke();
  for(const island of islands){
    if(island===lagoon&&!foundLagoon)continue;
    const x=1599+island.x*282/worldW,y=32+island.y*164/worldH;
    if(island===glacier){
      circle(x,y,16,'#3976cc');c.font='bold 28px Georgia';c.fillStyle='#fff';c.fillText('❄',x-12,y+10);continue;
    }
    if(island===refuge){
      circle(x,y,16,'#38bc68');c.font='bold 27px Georgia';c.fillStyle='#fff';c.fillText('✿',x-12,y+9);continue;
    }
    if(island===plunder||island===quay){
      circle(x,y,18,island===quay?'#00866a':'#9138ca');c.fillStyle='#fff';c.font='bold 25px Georgia';c.fillText('⚓',x-13,y+8);continue;
    }
    if(island===town){
      circle(x,y,20,'#b92138');c.fillStyle='#fff';c.font='bold 29px Georgia';c.fillText('♥',x-13,y+10);continue;
    }
    c.fillStyle=island===crystal&&!cleared(island)?'#c77aff':island===volcano&&admiral.life>0?'#ff7035':cleared(island)?'#54e3af':'#ffd26b';
    c.beginPath();
    for(const {a} of island.edges)c.lineTo(1599+a.x*282/worldW,32+a.y*164/worldH);
    c.closePath();c.fill();
    if(island.scenery||island.east)continue;
    if(cleared(island)){c.fillStyle='#143742';c.font='bold 28px Arial';c.fillText('✓',x-11,y+10)}
  }
  for(const r of rocks){
    const color=r.frame!==undefined?(r.frame===3&&!r.used?'#61ff99':'#ffa66f'):r.kind===2?'#fffd99':'#aacbd3';
    circle(1599+r.x*282/worldW,32+r.y*164/worldH,r.kind===2?6:r.frame!==undefined?4:3,color);
  }
  if(time<tideEnd){
    const [x,y]=eventsAt[tide];
    markerOnMap(x,y,'★');
  }
  for(const m of marks)if(m.gold&&!m.found)markerOnMap(m.x,m.y,'X');
  for(const p of [vortex,...predators.filter(m=>m.serpent||m.fleet||m.mega||m.kraken||m.flagship||m.ghost)]){
    for(const gem of jewels){
    const gx=1599+gem.x*282/worldW,gy=32+gem.y*164/worldH;
    circle(gx,gy,13,'#013830');stamp(3,gx,gy,23);
  }
  const x=1599+p.x*282/worldW,y=32+p.y*164/worldH;
    if(p.ghost){
      circle(x,y,13,'#152238');c.fillStyle='#94ffca';c.font='bold 22px Georgia';
      c.fillText('☠',x-10,y+8);continue;
    }
    if(p.flagship){c.fillStyle='#ffeb75';c.font='bold 26px Georgia';c.fillText('L',x-8,y+8);continue}
    circle(x,y,9,p===vortex?'#7be7ff':'#ff835e');circle(x,y,4,'#05283f');
  }
  if(!aboard){
    circle(1599+ship.x*282/worldW,32+ship.y*164/worldH,8,'#50ddff');
  }
  const x=1599+p.x*282/worldW,y=32+p.y*164/worldH;
  circle(x,y,12,'white');circle(x,y,8,'#da2438');
  c.textAlign='center';c.fillStyle='#fff3d1';c.font='bold 29px Georgia';
  const sites=marks.filter(m=>m.island===i);
  const progress=sites.length?' · '+sites.filter(m=>m.found).length+'/'+sites.length:'';
  c.fillText(radius(p,i)>1.65?regionName(p):i.name+progress,1739,228,286);
  c.textAlign='left';
}
function draw(){
  ocean();eastLife();
  for(const m of marks){
    if(m.lock?.life>0||m.guarded&&boss.life>0)continue;
    if(m.found){emptyChest(m);continue}
    if(m.dug){sprite(3,m,84);continue}
    c.save();c.translate(m.x,m.y);c.rotate(-.18);c.lineCap='round';
    c.beginPath();c.moveTo(-26,-20);c.lineTo(26,20);c.moveTo(26,-20);c.lineTo(-26,20);
    c.lineWidth=20;c.strokeStyle='#fff3ba';c.stroke();c.lineWidth=12;c.strokeStyle=m.gold?'#ffb000':'#d92c1a';c.stroke();
    c.fillStyle='#fff';c.font='bold 40px Georgia';c.fillText('✦',23,-25+6*Math.sin(time*4));c.restore();
  }
  drawGlacier();drawLandmarks();drawQuay();drawPlunder();drawSummit();drawBarrels();drawThreats();vessel();
  if(atQuay())marker(gangway,'⚓','#00866a');
  else if(visiting())marker(pier,'⚓','#9138ca');
  else if(inTown()){
    marker(doorway,'♥','#c52145');marker(dock,'⚓','#075682');
  }
  for(const e of enemies){
    if(e.east){
      const w=e.boss?290:e.id===13?140:116;
      eastSprite(e.id,e.x,e.y+(e.id===13?0:6*Math.sin(time*5)),w,Math.cos(e.angle)>0);
      meter(e.x,e.y-w*.55,w,e.life/e.max,e.name);continue;
    }
    if(e.admiral){
      c.drawImage(castArt,32,0,592,643,e.x-182,e.y-235+6*Math.sin(time*4),364,395);
      meter(e.x,e.y-264,360,e.life/32,'Admiral Ash');continue;
    }
    if(e.boss){
      if(e.slam){
        circle(e.x,e.y,220,'#ec241c5e');
        c.strokeStyle='#ffed95';c.lineWidth=7;c.beginPath();c.arc(e.x,e.y,220,0,tau);c.stroke();
        circle(e.x,e.y,220*limit(1-(e.slam-time)/1.05,0,1),'#f3292966');
      }
      token(4,e.x,e.y+4*Math.sin(time*6),222);
      meter(e.x,e.y-142,270,e.life/16,'Jungle King');continue;
    }
    if(e.fire){
      const bob=-5*Math.abs(Math.sin(time*7));
      circle(e.x,e.y+30,34,'#ff641966');
      deckSprite(e.barrel?1:0,e.x,e.y+bob,114,Math.cos(e.angle)>0?1:-1);
    }else if(e.snake)token(3,e.x,e.y+4*Math.sin(8*time),99,Math.cos(e.angle)>0?1:-1);
    else sprite(1,e,94,Math.cos(e.angle)>0?-1:1,Math.sin(time*9+e.turn)*.06,-5*Math.abs(Math.sin(time*7)));
    if(e.life===1)circle(e.x,e.y-58,7,'#da3827');
  }
  if(diving)diveView();
  if(!aboard){
    c.strokeStyle=venom?'#90ff16':'#fff8af';c.lineWidth=5;c.beginPath();c.ellipse(hero.x,hero.y+40,53,16,0,0,tau);c.stroke();
    if(time<safe)c.globalAlpha=.78+.2*Math.cos(time*17);
    sprite(0,hero,126,hero.face,Math.sin(walk)*.045,-7*Math.abs(Math.sin(walk)));
    c.globalAlpha=1;
    if(swing>time)swordArc();
    else if(time-digStart<.62)shovelSwing();
  }
  for(const b of volley){
    if(b.ghost){
      circle(b.x,b.y,35,'#17ffbc66');circle(b.x,b.y,24,'#083741');
      circle(b.x,b.y,18,'#64ffd7');circle(b.x,b.y,10,'#ffffff');continue;
    }
    circle(b.x,b.y,27,'#ff542b');circle(b.x,b.y,21,'#ffc028');circle(b.x,b.y,15,'#341413');
  }
  for(const b of shots){
    circle(b.x,b.y,19,'#ffce58');circle(b.x,b.y,15,b.gold?'#ffa600':'#1d2130');circle(b.x-5,b.y-5,5,'#a5b4be');
  }
  for(const s of sparks)circle(s.x,s.y,s.life*15,s.color);
  if(!aboard&&!diving&&(exploring()||hero.island.east||hero.island===jungle||hero.island===volcano)&&dist(hero,ship)>720){
    const a=Math.atan2(landing.y-hero.y,landing.x-hero.x);
    c.save();c.translate(hero.x+158*Math.cos(a),hero.y+158*Math.sin(a));c.rotate(a);
    c.beginPath();c.moveTo(23,0);c.lineTo(-13,-16);c.lineTo(-7,0);c.lineTo(-13,16);c.closePath();
    c.strokeStyle='#052443';c.lineWidth=6;c.stroke();c.fillStyle='#55edff';c.fill();c.restore();
  }
  if(celebrating())drawFestival();
  // Indoor backgrounds and overlays use screen coordinates, independent of the camera.
  c.setTransform(.8,0,0,.8,0,0);
  if(inBar)barScene();
  else{if(!diving){drawSky();lightSea()}c.save();chart();c.restore()}
  if(victory)victoryScene();
  if(paused){
    c.fillStyle='#03263dbb';c.fillRect(0,0,W,H);c.fillStyle='#ffe283';
    c.textAlign='center';c.font='bold 90px Georgia';c.fillText('Paused',960,660);c.textAlign='left';
  }
  $('attack').hidden=diving||inTown()||exploring();
  const event=portAction();
  const openWater=aboard&&!salvage()&&!inGraveyard(ship)&&!nearPort()&&!nearQuay()&&!nearPlunder()&&radius(ship,closest(ship))>1.28&&!(count()===marks.length&&delivered===5);
  const label=!victory&&eastService()?eastService():!victory&&openWater?'Fish':diving?'Swim':event?event.action:victory?'Continue':salvage()?'Salvage':inBar?'Leave':atBar()?'Enter':seller()===stalls[0]?'Heal':seller()?'Trade':atStone()&&!celebrating()?'Dance':inTown()||exploring()?(canBoard()?'Board':'Look'):nearPort()||nearPlunder()||nearQuay()?'Dock':aboard?(count()===marks.length&&delivered===5?'New hunt':inGraveyard(ship)?'Look':'Land'):near()?.dug?'Open':near()?'Dig':canBoard()?'Board':'Dig';
  const routeTip=eastHint();
  const hint=paused?'Press Resume to continue':victory?'Press E to keep exploring.':inBar?(hp<5?'One heart every two seconds · E to leave':'Full health · E to leave'):salvage()?'Salvage planks to repair your hull!':atBar()?'Enter the tavern to heal!':label==='Open'?'Press X again or tap Open to collect!':
    event?event.line+' · E':label==='Dance'?'Press E or tap Dance at the smiling stone!':time<until?flash:routeTip?routeTip:
    !aboard&&hero.island===volcano&&near()?'Press X or tap Dig!':
    !aboard&&hero.island===volcano&&admiral.life>0?'Reach the summit · Dodge lava and flashing barrels!':
    exploring()?hero.island.name+' · '+wildlifeGroup().seen.size+'/'+wildlifeGroup().species.length+' species · '+(canBoard()?'E to board':'E for a clue'):
    aboard&&closest(ship)===glacier?'Snowcap Sound ❄ · Look for polar wildlife!':
    aboard&&closest(ship)===refuge?'Rainbow Falls ✿ · Peaceful wildlife sanctuary':
    atQuay()?(seller()===stalls[0]?'Press E to restore all five hearts':seller()?'Trade · '+seller().label+' on the house':'Merchant’s Quay · Stalls north, ship south'):
    nearQuay()?'Dock at Merchant’s Quay · E':
    aboard&&ship.x>14800&&ship.y<2400?'Green anchor · Merchant’s Quay in the northeast':
    visiting()?(canBoard()?'Press E to board your ship':'Port Plunder · Ship at the south pier ↓'):
    nearPlunder()?'Dock at Port Plunder · E':
    heldGems+delivered===5&&heldGems>0?'Dock at Port Ruby ♥ to win!':
    inTown()?'♥ Tavern to the north · ⚓ Ship to the south':nearPort()?'Dock at Port Ruby for free healing!':
    aboard&&dist(ship,vortex)<620?'Sail away from the spiral!':
    jewels.length&&aboard?'Green jewel at '+jewels[0].island.name+' · Walk over it!':
    aboard&&inGraveyard(ship)?'Shipwreck Sound · Steer around wrecks · Green + repairs':
    aboard&&ship.x<4000&&ship.y>10200?(radius(ship,crystal)<=1.28?'Crystal Rift · Press E to land':'Crystal Rift · Sail toward the purple island'):
    aboard&&ship.y>4220&&!nearPort()&&coast(ship,closest(ship)).gap>200?'Purple anchor · Port Plunder in the southeast':
    aboard&&closest(ship)===tiny&&radius(ship,tiny)<=1.28?'Palm Key · Press E to land':
    aboard?(count()===marks.length&&delivered===5?'Treasure aboard! Explore or start again.':cleared(closest(ship))&&!closest(ship).scenery?'Sail to a gold island on the map!':radius(ship,closest(ship))<=1.28?'Land here or fire at the skeletons!':'Sail toward the island to land'):
    near()?'Press X or tap Dig!':hero.island===tiny?'Palm Key · Board to continue':!aboard&&hero.island===jungle&&cleared(jungle)?'Follow blue to the ship!':count()===marks.length?'Look for green jewels on the chart!':cleared(hero.island)?'Island cleared! Sail to a gold island.':'Find a red X · Hold Sword to fight!';
  function show(id,value){if($(id).textContent!==value)$(id).textContent=value}
  show('hint',hint);show('hearts',aboard?'Hull '+Math.ceil(hull)+'/10'+(goldShots?' · 🟡 '+goldShots:''):(venom?'☠ ':'')+'♥'.repeat(hp)+'♡'.repeat(5-hp));show('loot','Loot '+count()+'/'+marks.length);
  show('points','Score '+score);
  show('gems',delivered===5?'◆ 5/5 delivered':'◆ '+heldGems+' held · '+delivered+' delivered · '+remaining()+' left to find');
  show('action',label+(label==='Fish'?' · F':label==='Dig'||label==='Open'?' · X':' · E'));show('attack',(aboard?'Fire':'Sword')+' · Space');
}
function resetInput(){keys.clear();dx=dy=0;stick.firstElementChild.style.transform=''}
function pause(){
  if(!live)return;
  paused=!paused;resetInput();$('pause').textContent=paused?'Resume':'Pause';draw();
}
$('pause').onclick=pause;
$('action').onclick=()=>{
  if(!victory&&(eastService()||diving)){interact();return}
  if($('action').textContent.startsWith('Fish')){castLine();return}
  if(!victory&&!aboard&&!inBar&&!inTown()&&!exploring()&&(near()||!canBoard()))dig();
  else interact();
};
$('attack').onpointerdown=e=>{
  $('attack').setPointerCapture(e.pointerId);keys.add('hold');attack();
};
$('attack').onlostpointercapture=()=>keys.delete('hold');
$('attack').onclick=e=>{if(!e.detail)attack()};
window.addEventListener('keydown',e=>{
  if($('atlas').open)return;
  if(e.code==='KeyF'&&!e.repeat)castLine();
  if(e.code==='KeyM'&&!e.repeat)openAtlas();
  if(e.target===$('track')&&e.code.startsWith('Arrow'))return;
  if(!live||!['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyE','KeyX','Escape'].includes(e.code))return;
  e.preventDefault();
  if(e.repeat)return;
  if(e.code==='Escape'){pause();return}
  if(paused)return;
  keys.add(e.code);
  if(e.code==='KeyE')interact();
  if(e.code==='KeyX')dig();
  if(e.code==='Space')attack();
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{if(live&&!paused)pause()});
$('track').addEventListener('change',()=> $('track').blur());
let pointer=null;
function steer(e){
  if(pointer!==e.pointerId)return;
  const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
  const len=Math.max(24,Math.hypot(x,y));dx=x/len;dy=y/len;
  stick.firstElementChild.style.transform='translate('+dx*23+'px,'+dy*23+'px)';
}
stick.onpointerdown=e=>{pointer=e.pointerId;stick.setPointerCapture(pointer);steer(e)};
stick.onpointermove=steer;
stick.onlostpointercapture=()=>{pointer=null;resetInput()};
canvas.onpointerdown=e=>{
  const b=canvas.getBoundingClientRect();
  attack({x:cx+(e.clientX-b.left)*W/b.width,y:cy+(e.clientY-b.top)*H/b.height});
};
let last=0;
function frame(now){
  if(!paused){update(Math.min(.05,(now-last)/1000));draw()}
  last=now;requestAnimationFrame(frame);
}
Promise.all([wonderArt.decode(),eastArt.decode(),atollArt.decode(),eastCast.decode(),deckArt.decode(),fangArt.decode(),ghostArt.decode(),wreckArt.decode(),iceArt.decode(),polarArt.decode(),rainforest.decode(),falls.decode(),fauna.decode(),quayArt.decode(),traders.decode(),snoozer.decode(),regulars.decode(),shipmates.decode(),portArt.decode(),localsArt.decode(),craterArt.decode(),castArt.decode(),lennyArt.decode(),coasts.decode(),crew.decode(),coveArt.decode(),riftArt.decode(),wildlife.decode(),beasts.decode(),depths.decode(),galleon.decode(),barArt.decode(),reefs.decode()]).then(()=>{
  islands.forEach(paintMap);$('play').disabled=false;$('play').textContent='Set Sail!';
}).catch(()=>{$('intro').textContent='The artwork could not load. Refresh to try again.'});
$('play').onclick=()=>{
  document.querySelector('main').hidden=true;$('voyage').hidden=false;
  live=true;hunt();tell("Palm Key · M for eastern routes · F to fish!");window.startMusic?.();requestAnimationFrame(frame);
};
})();
