(() => {
'use strict';
const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas'), c = canvas.getContext('2d');
const W = 1920, H = 1280, tau = Math.PI*2;
const sea = new Image(), crew = new Image();
sea.src='island.png'; crew.src='crew.png';
const regions=new Image(), wildlife=new Image();
regions.src='regions.png'; wildlife.src='wildlife.png';
const beasts=new Image(),forest=new Image(),galleon=new Image();
beasts.src='beasts.png';forest.src='forest.png';galleon.src='galleon.png';
const portArt=new Image(),reefs=new Image(),barArt=new Image();
portArt.src='harbor.png';reefs.src='reefs.png';barArt.src='tavern.png';
const worldW=10800,worldH=6900;
const islands=[
  [960,615,'Skull Cove'],[3200,1900,'Ember Peak'],[5370,730,'Frost Keep'],
  [1010,3060,'Blossom Bay'],[5340,3070,'Sunstone Sands'],[8410,1920,'Fang Isle',2.4],[1060,5330,'Port Ruby']
].map(([x,y,name,size=1])=>({x,y,name,size}));
const jungle=islands[5], town=islands[6];
let inBar=false;
const doorway={x:town.x,y:town.y-100};
const inTown=()=>!aboard&&hero.island===town;
const atBar=()=>inTown()&&dist(hero,doorway)<118;
const dock={x:town.x,y:town.y+318};
const nearPort=()=>aboard&&radius(ship,town)<1.29;
let hull=10, shield=0, venom=0, boss, predators=[], landing=null;
let cx=0,cy=0;
const keys = new Set(), stick = $('stick');
const random = n => Math.random()*n;
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const limit = (x,a,b) => Math.max(a,Math.min(b,x));
const ship = {x:140,y:640,angle:0}, hero = {x:0,y:0,face:1};
let aboard=true, live=false, paused=false, hp=5, time=0, cooldown=0, safe=0;
let dx=0,dy=0,walk=0,swing=0,flash='',until=0;
let enemies=[], marks=[], shots=[], sparks=[];
const near = () => marks.find(m=>!m.found && dist(hero,m)<105);
const count = () => marks.filter(m=>m.found).length;
const cleared = island=>!marks.some(m=>m.island===island&&!m.found);
const tell = msg => { flash=msg; until=time+2; };

// Separate contours keep the ship offshore and feet on the sand.
function radius(p,i) {return Math.hypot((p.x-i.x)/680,(p.y-i.y)/431)/i.size}
function closest(p){
  return islands.reduce((a,b)=>radius(p,a)<radius(p,b)?a:b);
}
function shore(p,level,i){
  const r=radius(p,i)||1;
  return {x:i.x+(p.x-i.x)*level/r,y:i.y+(p.y-i.y)*level/r};
}
function inland(p){
  const i=p.island;
  if(i===town){
    p.y=limit(p.y,town.y-110,town.y+335);
    const width=p.y<town.y+70?265:373;
    p.x=limit(p.x,town.x-width,town.x+width);
    return;
  }
  if(radius(p,i)>.85) Object.assign(p,shore(p,.85,i));
  if(i!==jungle)p.y=Math.max(p.y,i.y-(Math.abs(p.x-i.x)<235?189:220));
}
function hunt(){
  marks=islands.slice(0,5).flatMap(island=>[[-410,-13],[70,215],[365,-85]].map(([x,y])=>({
    island,x:island.x+x+random(110)-55,y:island.y+y+random(112)-56,found:false
  })));
  enemies=islands.slice(0,5).flatMap(island=>[[-215,-105],[190,-60],[-256,175],[400,116],[-12,-130]].map(([x,y])=>({
    island,x:x+island.x,y:y+island.y,angle:random(tau),turn:0,life:2
  })));
  marks.push(...[[-1040,0],[1000,0],[0,0]].map(([x,y])=>({
    island:jungle,x:jungle.x+x,y:jungle.y+y,guarded:x===0,found:false
  })));
  for(let i=0;i<14;i++){
    const a=i*tau/14,r=.43+.32*(i%2);
    enemies.push({island:jungle,snake:true,x:jungle.x+1440*r*Math.cos(a),
      y:jungle.y+920*r*Math.sin(a),angle:a,turn:0,life:2});
  }
  boss={island:jungle,boss:true,x:jungle.x,y:jungle.y,life:16,angle:0,slam:0,ready:0};
  enemies.push(boss);
  predators=[[6460,1880],[1980,930],[4200,1750],[6890,3000],[9210,5740]]
    .map(([x,y],i)=>({x,y,home:{x,y},kraken:i===0,life:i?4:18,angle:i,turn:0}));
  for(const r of rocks)r.used=false;
  hull=10;shield=time+4;venom=0;
  shots=[]; hp=5; safe=time+2;
}
function burst(p,color,n=16) {
  for(let i=0;i<n;i++){
    const a=random(tau), v=50+random(190);
    sparks.push({x:p.x,y:p.y,vx:v*Math.cos(a),vy:v*Math.sin(a),life:.32+random(.33),color});
  }
}
// The southern passage has solid shoals and two navigable stone arches.
const rocks=[
 [2620,4990,2,430],[3230,5340,0,315],[3660,4720,0,240],[3740,5800,0,360],
 [4260,5240,1,750],[4750,4550,0,290],[4900,6010,0,280],[5360,5200,0,390],
 [5950,5630,3,340],[6130,4600,0,285],[6680,5130,0,205],[6860,6180,0,390],
 [7460,5470,3,400],[7890,4710,0,345],[8220,6030,0,220],[8840,5210,1,760],
 [9650,4840,0,255],[9980,6090,3,320],[10260,5350,0,290]
].map(([x,y,kind,w])=>({x,y,kind,w}));
const shoals=rocks.flatMap(r=>r.kind===1?
  [-1,1].map(d=>({x:r.x+d*r.w*.31,y:r.y,r:158})):
  [{x:r.x,y:r.y,r:r.w*.34+66}]);
function avoidRocks(){
  for(const rock of shoals){
    const d=dist(ship,rock);
    if(d>=rock.r)continue;
    const a=Math.atan2(ship.y-rock.y,ship.x-rock.x);
    ship.x=rock.x+rock.r*Math.cos(a);ship.y=rock.y+rock.r*Math.sin(a);
  }
}
const salvage=()=>aboard&&rocks.find(r=>r.kind===3&&!r.used&&dist(r,ship)<410);
function regionName(p){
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
    const h=r.w*(r.kind===1?.8:r.kind===2?1.18:1);
    const top=r.y-h*.78;
    c.drawImage(reefs,r.kind%2*627,r.kind>1?627:0,627,627,r.x-r.w/2,top,r.w,h);
    if(r.kind===2){
      c.save();c.translate(r.x,top+h*.16);c.rotate(time*.8);
      const light=c.createLinearGradient(0,0,850,0);
      light.addColorStop(0,'#fff9aad9');light.addColorStop(1,'#fffba000');
      c.fillStyle=light;c.beginPath();c.moveTo(0,0);c.lineTo(850,-155);c.lineTo(850,155);c.fill();c.restore();
    }
    if(r.kind===3&&!r.used)marker(r,'+','#198259');
  }
}
function canBoard(){if(inTown())return dist(hero,dock)<133;return dist(hero,ship)<410 || (landing && dist(hero,landing)<185)}
function interact(){
  if(!live||paused)return;
  if(inBar){
    inBar=false;resetInput();tell('Back to the docks!');return;
  }
  if(atBar()){
    inBar=true;hp=5;venom=0;resetInput();return;
  }
  const wreck=salvage();
  if(wreck){
    hull=10;wreck.used=true;burst(ship,'#90ffdd');tell('Salvaged planks! Hull fully repaired.');return;
  }
  if(nearPort()){
    Object.assign(ship,{x:town.x,y:town.y+502,angle:0});
    Object.assign(hero,dock,{island:town});landing={...dock};
    aboard=false;safe=time;cooldown=0;tell('Walk north to the heart for a free drink!');return;
  }
  if(inTown()&&!canBoard()){tell('Go to the heart or return to the anchor.');return}
  if(aboard){
    if(count()===marks.length){hunt();tell('New hunt! Eighteen new treasures await.');return}
    const island=closest(ship);
    if(radius(ship,island)>1.28){tell('Sail closer to the beach!');return}
    Object.assign(hero,shore(ship,.81,island),{island}); inland(hero);
    landing={x:hero.x,y:hero.y};
    aboard=false; safe=time+2; cooldown=0; tell(island===jungle?'Follow the paths to the Jungle King!':'Hold Space or Sword to fight!');
  } else if(near()){
    const m=near();
    if(m.guarded&&boss.life>0){tell('Defeat the Jungle King first!');return}
    m.found=true; venom=0; burst(m,'#ffce21',45);
    hp=Math.min(5,hp+1);
    tell(count()===marks.length?'All 18! Return to your ship.':cleared(hero.island)?'Island cleared! Board your ship.':'Treasure found!');
  } else if(canBoard()){
    aboard=true; until=0; shield=time+3;venom=0;
    if(count()===marks.length) {burst(ship,'#ffd847',60);tell('Well done, Captain! All treasure aboard!')}
  } else tell('Stand on a red X to dig, or walk to your ship.');
}
function damage(e,amount) {
  e.life-=amount;
  burst(e,e.life<=0?'#fff9dc':'#ffae40');
  if(e.boss&&e.life<=0){tell('The crown is yours! Dig at the center.');burst(e,'#ffcf32',48)}
  if(e.life>0&&!e.boss){
    e.x+=(e.x-hero.x)*.5; e.y+=(e.y-hero.y)*.5; inland(e);
  }
}
function attack(target){
  if(inTown()||!live||paused||cooldown>time)return;
  cooldown=time+(aboard?.46:.34);
  if(aboard){
    const aim=target||predators.filter(e=>e.life>0&&dist(e,ship)<1150).sort((a,b)=>dist(a,ship)-dist(b,ship))[0]||enemies.filter(e=>!e.boss&&e.life>0&&dist(e,ship)<1450).sort((a,b)=>dist(a,ship)-dist(b,ship))[0];
    const a=aim?Math.atan2(aim.y-ship.y,aim.x-ship.x):ship.angle;
    const ball={x:ship.x+60*Math.cos(a),y:ship.y+60*Math.sin(a),a,life:1.85};
    shots.push(ball);burst(ball,'#fff3c1',8);
  }else{
    swing=time+.27;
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
  for(const m of predators){
    const d=dist(ship,m);
    const hunting=aboard&&d<(m.kraken?1100:730);
    if(hunting || dist(m,m.home)>360){
      const goal=hunting?ship:m.home;
      m.angle=Math.atan2(goal.y-m.y,goal.x-m.x);
    }else if(time>=m.turn){m.turn=time+2;m.angle=random(tau)}
    const reach=m.kraken?202:130;
    if(hunting&&d<reach){
      if(time>shield){
        shield=time+1.6;hull=Math.max(0,hull-(m.kraken?2:1));
        burst(ship,'#ff8543',25);tell(m.kraken?'Kraken! Hold Fire!':'Shark attack! Hold Fire!');
        if(!hull){
          Object.assign(ship,{x:140,y:640,angle:0});hull=10;shield=time+5;
          shots=[];tell('Ship repaired at Skull Cove. Loot saved!');
        }
      }
    }else{
      const step=dt*(hunting?(m.kraken?228:264):56);
      m.x+=step*Math.cos(m.angle);m.y+=step*Math.sin(m.angle);
      const i=closest(m);
      if(radius(m,i)<1.13)Object.assign(m,shore(m,1.13,i));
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
function vessel(){
  const angle=ship.angle+Math.PI/2,bob=4*Math.sin(time*2);
  c.save();c.translate(ship.x,ship.y+bob);c.rotate(angle);
  c.drawImage(galleon,-112,-137,224,274);
  // Deck positions turn with the ship, while the crew remain upright.
  for(let j=0;j<3;j++){
    const t=time*(j===2?1.85:1.1)+j*2;
    c.save();c.translate(33*Math.sin(t),-31+j*41+10*Math.cos(t*2));
    c.rotate(-angle);
    const face=Math.cos(t+angle)>0?1:-1;
    const bounce=-3*Math.abs(Math.sin(t*5));
    if(j===0)sprite(0,{x:0,y:0},49,face,0,bounce);
    else token(j,0,bounce,j===1?49:38,face);
    c.restore();
  }
  c.restore();
  if(aboard)meter(ship.x,ship.y+(ship.y-cy<180?151:-157),170,hull/10);
}
function drawThreats(){
  for(const m of predators){
    const h=m.kraken?272:78;
    token(m.kraken?5:6,m.x,m.y+6*Math.sin(time*4),h,Math.cos(m.angle)>0?1:-1);
    if(dist(m,ship)<950||m.kraken)
      meter(m.x,m.y-h/2-25,h*.95,m.life/(m.kraken?18:4),m.kraken?'The Kraken':'');
  }
}
function update(dt){
  if(inBar)return;
  time+=dt;
  if(keys.has('Space')||keys.has('hold'))attack();
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  const x=dx+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
  const y=dy+held('KeyS','ArrowDown')-held('KeyW','ArrowUp');
  const mag=Math.hypot(x,y), p=aboard?ship:hero;
  if(mag>.13){
    const step=dt*(aboard?510:310)/Math.max(1,mag);
    p.x+=x*step;p.y+=y*step;
    if(aboard){
      ship.angle=Math.atan2(y,x);
      const island=closest(ship);
      if(radius(ship,island)<1.1) Object.assign(ship,shore(ship,1.1,island));
      avoidRocks();
      ship.x=limit(ship.x,138,worldW-138);ship.y=limit(ship.y,138,worldH-138);
      if(Math.random()<.5) sparks.push({x:p.x-125*Math.cos(p.angle),y:p.y-125*Math.sin(p.angle),vx:random(70)-35,vy:random(70)-35,life:.45,color:'#e0ffff'});
    }else{
      inland(hero);if(x)hero.face=Math.sign(x);walk+=dt*15;
    }
  }
  for(const b of shots){
    b.x+=dt*930*Math.cos(b.a);b.y+=dt*930*Math.sin(b.a);b.life-=dt;
    const monster=predators.find(e=>e.life>0&&dist(e,b)<(e.kraken?116:57));
    if(monster){
      monster.life-=2;b.life=0;burst(monster,'#9fefff');
      if(monster.life<=0){burst(monster,'#ffe66c',32);tell(monster.kraken?'Kraken defeated!':'Shark chased away!')}
      continue;
    }
    const e=enemies.find(e=>!e.boss&&e.life>0&&dist(e,b)<57);
    if(e){damage(e,2);b.life=0}
  }
  shots=shots.filter(b=>b.life>0);
  enemies=enemies.filter(e=>e.life>0);
  seaBattle(dt);
  if(venom&&time>=venom){venom=0;if(!aboard)hurt(1,'Venom!');}
  for(const e of enemies){
    if(e.boss){guardTemple(dt);continue}
    const chase=!aboard&&dist(hero,e)<315&&safe<time;
    if(chase)e.angle=Math.atan2(hero.y-e.y,hero.x-e.x);
    else if(e.turn<time){e.turn=time+.7+random(2);e.angle=random(tau)}
    const step=dt*(chase?(e.snake?165:102):57);
    e.x+=step*Math.cos(e.angle);e.y+=step*Math.sin(e.angle);inland(e);
    if(chase&&dist(hero,e)<63){
      if(e.snake)venom=time+2;
      hurt(1,e.snake?'Snake bite! Dig or board to cure venom.':'');
    }
  }
  for(const s of sparks){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt}
  sparks=sparks.filter(s=>s.life>0);
}

// Extend the ocean beyond the painted map so the entire coast is navigable.
function paintMap(island,id){
  const map=document.createElement('canvas');map.width=W;map.height=H;
  island.map=map;
  const g=map.getContext('2d');
  if(island===town)g.drawImage(portArt,192,128,1536,1024);
  else if(island===jungle)g.drawImage(forest,192,128,1536,1024);
  else if(!id) g.drawImage(sea,192,128);
  else g.drawImage(regions,(id-1)%2*768,id>2?512:0,768,512,192,128,1536,1024);
  // Blend the map edges into the open sea.
  const water='#057dd7';
  g.fillStyle=water;
  g.fillRect(0,0,W,128);g.fillRect(0,H-128,W,128);
  g.fillRect(0,128,192,1024);g.fillRect(W-192,128,192,1024);
  for(const [x,y,u,v] of [[192,0,255,0],[W-192,0,W-255,0],[0,128,0,144],[0,H-128,0,H-204]]){
    const fade=g.createLinearGradient(x,y,u,v);
    fade.addColorStop(0,water);fade.addColorStop(1,water+'00');
    g.fillStyle=fade;g.fillRect(0,0,W,H);
  }
  for(let i=0;i<750;i++){
    const x=random(W),y=random(H);
    if(x>230&&x<W-230&&y>136&&y<H-162)continue;
    g.fillStyle=i%2?'#0055aa21':'#62e8ff35';
    g.beginPath();g.ellipse(x,y,random(28)+4,random(6)+1,random(.25)-.125,0,tau);g.fill();
  }
}
function circle(x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
const crops=[[90,4,501,600],[704,110,488,492],[146,631,340,622],[689,710,497,455]];
function sprite(id,p,h,flip=1,angle=0,bob=0){
  const crop=crops[id],w=h*crop[2]/crop[3];
  c.save();c.translate(p.x,p.y);
  c.fillStyle='#38180a40';c.beginPath();c.ellipse(0,id===2?12:h*.34,w*.43,12,0,0,tau);c.fill();
  c.translate(0,bob);c.rotate(angle);c.scale(flip,1);
  c.drawImage(crew,...crop,-w/2,-h/2,w,h);c.restore();
}
// Swim loops stay entirely offshore. Dolphins leap at the crest of each loop.
const swimmers=[];
for(const [j,i] of islands.entries()){
  for(let k=0;k<7;k++){
    const a=k*tau/7+.36;
    swimmers.push({x:i.x+880*Math.cos(a),y:i.y+592*Math.sin(a),
      id:[0,1,2+j%2,1,0,1,3-j%2][k],phase:a*3});
  }
}
for(let x=350;x<worldW;x+=520)for(let y=330;y<worldH;y+=580){
  if(radius({x,y},closest({x,y}))>1.8)
    swimmers.push({x,y,id:Math.floor(random(4)),phase:random(tau)});
}
const animalCrops=[[48,128,557,396],[680,55,523,501],[22,671,598,529],[638,665,598,535]];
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
const glints=Array.from({length:2200},()=>[random(worldW),random(worldH),random(tau)]);
function ocean(){
  const p=inTown()?town:aboard?ship:hero;
  cx=limit(p.x-W/2,0,worldW-W);cy=limit(p.y-H/2,0,worldH-H);
  c.setTransform(.8,0,0,.8,-cx*.8,-cy*.8);
  c.fillStyle='#057dd7';c.fillRect(cx,cy,W,H);
  for(const i of islands){
    const x=i.x-960*i.size,y=i.y-615*i.size;
    if(x+W*i.size>=cx&&x<=cx+W&&y+H*i.size>=cy&&y<=cy+H)
      c.drawImage(i.map,x,y,W*i.size,H*i.size);
  }
  for(const [x,y,a] of glints){
    if(x<cx-35||x>cx+W||y<cy||y>cy+H||radius({x,y},closest({x,y}))<1.16)continue;
    c.fillStyle='rgba(170,243,255,'+(.26+.21*Math.sin(time*2+a))+')';
    c.fillRect(x+7*Math.sin(time+a),y,12+a*4,4);
  }
  swim();
  drawReefs();
}
function chart(){
  c.setTransform(.8,0,0,.8,0,0);
  const p=aboard?ship:hero, i=closest(p);
  if(p.x-cx>1480&&p.y-cy<335)c.translate(-1558,0);
  c.fillStyle='#03243cdd';c.strokeStyle='#ffda83';c.lineWidth=4;
  c.beginPath();c.roundRect(1582,22,314,222,22);c.fill();c.stroke();
  for(const island of islands){
    const x=1599+island.x*282/worldW,y=32+island.y*164/worldH;
    if(island===town){
      circle(x,y,20,'#b92138');c.fillStyle='#fff';c.font='bold 29px Georgia';c.fillText('♥',x-13,y+10);continue;
    }
    c.fillStyle=cleared(island)?'#54e3af':'#ffd26b';
    c.beginPath();c.ellipse(x,y,18*island.size,10*island.size,0,0,tau);c.fill();
    if(cleared(island)){c.fillStyle='#143742';c.font='bold 28px Arial';c.fillText('✓',x-11,y+10)}
  }
  for(const r of rocks)circle(1599+r.x*282/worldW,32+r.y*164/worldH,r.kind===2?6:3,r.kind===2?'#fffd99':'#aacbd3');
  if(!aboard){
    circle(1599+ship.x*282/worldW,32+ship.y*164/worldH,8,'#50ddff');
  }
  const x=1599+p.x*282/worldW,y=32+p.y*164/worldH;
  circle(x,y,12,'white');circle(x,y,8,'#da2438');
  c.textAlign='center';c.fillStyle='#fff3d1';c.font='bold 29px Georgia';
  c.fillText(radius(p,i)>1.65?regionName(p):i===town?'Port Ruby':i.name+' · '+marks.filter(m=>m.island===i&&m.found).length+'/3',1739,228);
  c.textAlign='left';
}
function draw(){
  ocean();
  for(const m of marks){
    if(m.guarded&&boss.life>0)continue;
    if(m.found){sprite(3,m,84);continue}
    c.save();c.translate(m.x,m.y);c.rotate(-.18);c.lineCap='round';
    c.beginPath();c.moveTo(-26,-20);c.lineTo(26,20);c.moveTo(26,-20);c.lineTo(-26,20);
    c.lineWidth=20;c.strokeStyle='#fff3ba';c.stroke();c.lineWidth=12;c.strokeStyle='#d92c1a';c.stroke();
    c.fillStyle='#fff';c.font='bold 40px Georgia';c.fillText('✦',23,-25+6*Math.sin(time*4));c.restore();
  }
  drawThreats();vessel();
  if(inTown()){
    marker(doorway,'♥','#c52145');marker(dock,'⚓','#075682');
  }
  for(const e of enemies){
    if(e.boss){
      if(e.slam){
        circle(e.x,e.y,220,'#ec241c5e');
        c.strokeStyle='#ffed95';c.lineWidth=7;c.beginPath();c.arc(e.x,e.y,220,0,tau);c.stroke();
        circle(e.x,e.y,220*limit(1-(e.slam-time)/1.05,0,1),'#f3292966');
      }
      token(4,e.x,e.y+4*Math.sin(time*6),222);
      meter(e.x,e.y-142,270,e.life/16,'Jungle King');continue;
    }
    if(e.snake)token(3,e.x,e.y+4*Math.sin(8*time),99,Math.cos(e.angle)>0?1:-1);
    else sprite(1,e,94,Math.cos(e.angle)>0?-1:1,Math.sin(time*9+e.turn)*.06,-5*Math.abs(Math.sin(time*7)));
    if(e.life===1)circle(e.x,e.y-58,7,'#da3827');
  }
  if(!aboard){
    c.strokeStyle=venom?'#90ff16':'#fff8af';c.lineWidth=5;c.beginPath();c.ellipse(hero.x,hero.y+40,53,16,0,0,tau);c.stroke();
    if(time<safe)c.globalAlpha=.78+.2*Math.cos(time*17);
    sprite(0,hero,126,hero.face,Math.sin(walk)*.045,-7*Math.abs(Math.sin(walk)));
    c.globalAlpha=1;
    if(swing>time){
      const a=(1-(swing-time)/.27)*tau;
      c.save();c.translate(hero.x,hero.y);c.scale(hero.face,1);
      c.rotate(a-2);
      for(let n=0;n<12;n++){
        c.globalAlpha=(12-n)/12;c.strokeStyle=n<3?'#fff':'#ffe066';
        c.lineWidth=19-n;c.beginPath();c.arc(0,0,149,-n*.34-.37,-n*.34);c.stroke();
      }
      c.restore();
    }
  }
  for(const b of shots){
    circle(b.x,b.y,19,'#ffce58');circle(b.x,b.y,15,'#1d2130');circle(b.x-5,b.y-5,5,'#a5b4be');
  }
  for(const s of sparks)circle(s.x,s.y,s.life*15,s.color);
  if(!aboard&&hero.island===jungle&&dist(hero,ship)>720){
    const a=Math.atan2(landing.y-hero.y,landing.x-hero.x);
    c.save();c.translate(hero.x+158*Math.cos(a),hero.y+158*Math.sin(a));c.rotate(a);
    c.beginPath();c.moveTo(23,0);c.lineTo(-13,-16);c.lineTo(-7,0);c.lineTo(-13,16);c.closePath();
    c.strokeStyle='#052443';c.lineWidth=6;c.stroke();c.fillStyle='#55edff';c.fill();c.restore();
  }
  c.save();chart();c.restore();
  if(inBar){
    c.drawImage(barArt,0,0,W,H);
    c.fillStyle='#271508df';c.fillRect(0,1070,W,210);c.textAlign='center';
    c.fillStyle='#ffd867';c.font='bold 65px Georgia';c.fillText('A round of pirate punch!',960,1150);
    c.fillStyle='#fff';c.font='bold 50px Georgia';c.fillText('♥  Full health  ·  5 / 5',960,1227);
    c.textAlign='left';
  }
  if(paused){
    c.fillStyle='#03263dbb';c.fillRect(0,0,W,H);c.fillStyle='#ffe283';
    c.textAlign='center';c.font='bold 90px Georgia';c.fillText('Paused',960,660);c.textAlign='left';
  }
  $('attack').hidden=inTown();
  const label=salvage()?'Salvage':inBar?'Leave':atBar()?'Enter':inTown()?(canBoard()?'Board':'Look'):nearPort()?'Dock':aboard?(count()===marks.length?'New hunt':'Land'):near()?'Dig':canBoard()?'Board':'Dig';
  const hint=paused?'Press Resume to continue':inBar?'Press E or Leave to return to town.':salvage()?'Salvage planks to repair your hull!':atBar()?'Enter the tavern to heal!':time<until?flash:
    inTown()?'♥ Tavern to the north · ⚓ Ship to the south':nearPort()?'Dock at Port Ruby for free healing!':
    aboard&&ship.y>4220&&!nearPort()?'♥ Port Ruby on the map · Look for shipwrecks':
    aboard?(count()===marks.length?'Treasure aboard! Explore or start again.':cleared(closest(ship))?'Sail to a gold island on the map!':radius(ship,closest(ship))<=1.28?'Land here or fire at the skeletons!':'Sail toward the island to land'):
    near()?'Dig here!':!aboard&&hero.island===jungle&&cleared(jungle)?'Follow blue to the ship!':count()===marks.length?'Return to the ship with your loot!':cleared(hero.island)?'Island cleared! Sail to a gold island.':'Find a red X · Hold Sword to fight!';
  function show(id,value){if($(id).textContent!==value)$(id).textContent=value}
  show('hint',hint);show('hearts',aboard?'Hull '+Math.ceil(hull)+'/10':(venom?'☠ ':'')+'♥'.repeat(hp)+'♡'.repeat(5-hp));show('loot','Loot '+count()+'/'+marks.length);
  show('action',label+' · E');show('attack',(aboard?'Fire':'Sword')+' · Space');
}
function resetInput(){keys.clear();dx=dy=0;stick.firstElementChild.style.transform=''}
function pause(){
  if(!live)return;
  paused=!paused;resetInput();$('pause').textContent=paused?'Resume':'Pause';draw();
}
$('pause').onclick=pause;
$('action').onclick=interact;
$('attack').onpointerdown=e=>{
  $('attack').setPointerCapture(e.pointerId);keys.add('hold');attack();
};
$('attack').onlostpointercapture=()=>keys.delete('hold');
$('attack').onclick=e=>{if(!e.detail)attack()};
window.addEventListener('keydown',e=>{
  if(e.target===$('track')&&e.code.startsWith('Arrow'))return;
  if(!live||!['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyE','Escape'].includes(e.code))return;
  e.preventDefault();
  if(e.repeat)return;
  if(e.code==='Escape'){pause();return}
  if(paused)return;
  keys.add(e.code);
  if(e.code==='KeyE')interact();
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
Promise.all([sea.decode(),crew.decode(),regions.decode(),wildlife.decode(),beasts.decode(),forest.decode(),galleon.decode(),portArt.decode(),barArt.decode(),reefs.decode()]).then(()=>{
  islands.forEach(paintMap);$('play').disabled=false;$('play').textContent='Set Sail!';
}).catch(()=>{$('intro').textContent='The artwork could not load. Refresh to try again.'});
$('play').onclick=()=>{
  document.querySelector('main').hidden=true;$('voyage').hidden=false;
  live=true;hunt();tell("Sail south to the ♥ for Port Ruby!");window.startMusic?.();requestAnimationFrame(frame);
};
})();
