const deck = document.querySelector('main');
for (let i = 0; i < 14; i++) {
  const coin = document.createElement('i');
  coin.setAttribute('aria-hidden', 'true');
  coin.textContent = '✦';
  coin.style.setProperty('--x', (i % 2 ? 82 : 1) + (i * 7 % 16) + '%');
  coin.style.setProperty('--delay', -i * 0.83 + 's');
  deck.append(coin);
}

// Original 6/8 jig in D minor. Schedule against the audio clock to keep the beat.
const button = document.querySelector('#music');

const AudioEngine = window.AudioContext || window.webkitAudioContext;
if (AudioEngine) {
  const ctx = new AudioEngine();
  const master = ctx.createGain();
  master.gain.value = 0.32;
  master.connect(ctx.destination);
  const tune = [
    'DFA dAF','GAB AGF','EGC EGC','FAG FED',
    'DFA dfe','dcB AGF','EGA ^AE','D-- D-A',
    'dfa fed','cAc ecA','BGd dBG','AFA cAF',
    'GBd gfe','fda fed','e^A e^A','d-- d--'
  ];
  const notes = {C:60,D:62,E:64,F:65,G:67,A:69,B:70,'^':73,c:72,d:74,e:76,f:77,g:79,a:81};
  const bass = [38,43,36,38,38,34,33,38,38,36,43,41,43,38,33,38];
  const tracks = [
    {tune,bass,step:.154,voice:'sine',volume:.32},
    {tune:['CEG cGE','FAC fCA','GBd gBG','ecG EDC','FAc fef','EGc edc','DGB dBG','c-- G--'],
      bass:[36,41,43,36,41,36,43,36],step:.205,voice:'triangle',volume:.24},
    {tune:['D-D ADF','GGA BGA','F-F cAF','E^E A-A','DFA dAd','fef dcB','AGF E^A','d-A D--'],
      bass:[38,43,41,33,38,34,33,38],step:.127,voice:'triangle',volume:.3},
    {tune:['A-- ecA','G-- dcG','F-A c-A','E-- G--','A-c e-g','f-- e-d','cAG E-G','A-- ---'],
      bass:[33,31,29,36,33,38,36,33],step:.238,voice:'sine',volume:.23}
  ];
  // Port Ruby Reel: two strains, with a plucked offbeat and a whistle doubling the melody.
  const reel={
    tune:['CEG AGc','BAG DGB','Ace cAG','FAc AGF',
          'EGc edc','Acf ecA','GBd BAG','EGC C--',
          'ece gec','dBd gdB','Ace aec','fef cAF',
          'EGc gec','AFA cAF','GBd edB','cGE C--'],
    bass:[36,43,45,41,36,41,43,36,36,43,45,41,36,41,43,36],
    step:.154,voice:'triangle',volume:.26
  };
  // A faster call and response for Port Plunder's street band.
  const shanty={
    tune:['DDA d-A','FGA F-D','CCG c-G','EGc BAG',
          'DFA dAd','fed cAF','GAG E^A','d-A D--',
          'aaa fed','cdc AGF','GGG cde','dcB AGF',
          'D-F A-d','fef dAF','EGA ^AE','d-d d--'],
    bass:[38,38,36,36,38,41,33,38,38,41,36,36,38,34,33,38],
    step:.138,voice:'triangle',volume:.25
  };
  // Steel-pan syncopation in F, with short offbeat chords and a hand drum.
  const canopy={
    name:'Canopy Calypso',step:.205,volume:.28,
    tune:['A-c-d-cA','G-EC--EG','A-F-d-c-','B-AG--FG',
          'Ac-d-f-e','d-cA--FA','G-B-A-GE','F---C-FA',
          'c-f-gedc','A-c-e-cA','B-d-f-dB','G--Ac-GE',
          'Ac-d-f-c','d-B-G-FD','EG-c-d-G','F--A-F--'],
    bass:[41,36,38,34,41,38,36,41,41,33,34,36,41,34,36,41]
  };
  // A slow 6/8 music box with glassy bell overtones and rolling fifths.
  const snowfall={
    name:'Snowcap Bells',step:.285,volume:.31,
    tune:['d--A-F','c--G-E','B-A-F-','A-----',
          'f--e-d','c--A-F','G-A-B-','A-----',
          'a--f-d','g--e-c','f-ed-A','B-----',
          'G--B-d','A-F-E-','D--A-^','d-----'],
    bass:[38,36,34,41,38,41,31,33,38,36,41,34,31,33,38,38]
  };
  // A slow minor waltz with a low drone, hollow bells and a delayed echo.
  const dirge={
    name:'Ghost Tide',step:.32,volume:.31,
    tune:['A--F-E','D---A-','B--A-G','E--^--',
          'd--c-A','F--E-D','E--A-^','D-----',
          'f--e-d','B--G--','c--B-A','^-----',
          'A--F-D','B--A-G','E--^-A','D-----'],
    bass:[38,38,31,33,38,34,33,38,38,31,36,33,38,31,33,38]
  };
  const themes={ruby:{...reel,name:'Port Ruby Reel'},plunder:{...shanty,name:'Plunder Jig'},
    east:{name:'Eastern Trade Winds',step:.19,volume:.28,voice:'triangle',
      tune:['F-A-c-A-','d-cAG-E-','F-ACF-A-','G--EC---','A-c-d-f-','e-dcA-G-','F-GAF-E-','F---C---'],
      bass:[41,36,38,36,41,33,34,41]},
    falls:canopy,snow:snowfall,wrecks:dirge};
  function islandBeat(theme,key,root,t,i){
    if(theme===dirge){
      if(!i){
        tone(root,t,2.5,.38,'triangle');
        tone(root+7,t+.08,2.2,.19,'sine');
      }
      if(i===3)tone(root+12,t,1.35,.21,'triangle');
      if(key!=='-'){
        tone(notes[key],t,1.8,.32,'sine');
        tone(notes[key]+19,t,1.1,.10,'sine');
        tone(notes[key]+12,t+.47,1.4,.07,'sine');
      }
    }else if(theme===canopy){
      if(key!=='-'){
        tone(notes[key]+12,t,.46,.34,'sine');
        tone(notes[key]+24,t,.12,.13,'triangle');
        tone(notes[key],t,.25,.16,'sine');
      }
      if(i===0||i===3||i===6)tone(root+(i===3?7:0),t,.42,.46,'triangle');
      if(i===0||i===4)tone(0,t,.14,.29,'sine',true);
      if(i%2){
        const third=root===38||root===33?3:4;
        for(const offset of [12+third,19,24])tone(root+offset,t,.115,.105,'triangle');
      }
    }else{
      if(key!=='-'){
        tone(notes[key]+12,t,1.52,.24,'sine');
        tone(notes[key]+24,t,.66,.075,'sine');
        tone(notes[key]+31,t,.22,.035,'sine');
      }
      tone(root+[0,7,12,19,12,7][i],t,1.3,i===0?.34:.15,'sine');
    }
  }
  const selector=document.querySelector('#track');
  const themeOption=new Option();
  let theme=null;
  let index=0, changeAt=Infinity;
  const voices=new Set();
  function resetPhrase(){
    for(const osc of voices) osc.stop();
    voices.clear();
    master.gain.cancelScheduledValues(ctx.currentTime);
    next=bar=0; changeAt=Infinity;
  }
  window.locationMusic=place=>{
    const selected=themes[place]||null;
    if(theme===selected)return;
    resetPhrase();
    if(!theme)index=selector.selectedIndex;
    if(theme===dirge||selected===dirge)master.gain.setValueAtTime(0,ctx.currentTime);
    theme=selected;
    if(theme){
      themeOption.text=theme.name;
      selector.add(themeOption);
      themeOption.selected=true;
    }else{
      themeOption.remove();
      selector.selectedIndex=index;
    }
    selector.disabled=!!theme;
    schedule();
  };
  selector.onchange=()=>{
    resetPhrase();
    index=selector.selectedIndex;
    ctx.resume().then(schedule).catch(sync);
  };
  function tone(note, time, length, volume, wave, drop = false) {
    const osc = ctx.createOscillator(), amp = ctx.createGain();
    osc.type = wave;
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    if (drop) {
      osc.frequency.setValueAtTime(140, time);
      osc.frequency.exponentialRampToValueAtTime(44, time + length);
    }
    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(volume, time + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + length);
    osc.connect(amp).connect(master);
    voices.add(osc);
    osc.onended=()=>voices.delete(osc);
    osc.start(time);
    osc.stop(time + length);
  }
  window.whaleSong=()=>{
    if(ctx.state!=='running')return;
    for(let n=0;n<3;n++){
      const at=ctx.currentTime+n*1.35,osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.frequency.setValueAtTime(190+n*30,at);
      osc.frequency.exponentialRampToValueAtTime(410-n*45,at+.65);
      osc.frequency.exponentialRampToValueAtTime(160,at+1.7);
      gain.gain.setValueAtTime(0,at);
      gain.gain.linearRampToValueAtTime(.26,at+.55);
      gain.gain.linearRampToValueAtTime(0,at+1.7);
      osc.connect(gain).connect(master);
      osc.start(at);osc.stop(at+1.7);
    }
  };
  let next = 0, bar = 0;
  function schedule() {
    if (ctx.state !== 'running') return;
    if(ctx.currentTime>=changeAt){selector.selectedIndex=index;changeAt=Infinity}
    next = Math.max(next, ctx.currentTime + 0.04);
    while (next < ctx.currentTime + 1.5) {
      const {tune,bass,step,voice,volume}=theme||tracks[index];
      master.gain.setTargetAtTime(volume,next,.04);
      const root = bass[bar];
      const beats=tune[bar].replace(' ', '');
      [...beats].forEach((key, i) => {
        const t = next + i * step;
        if(theme===dirge||theme===canopy||theme===snowfall)return islandBeat(theme,key,root,t,i);
        if (key !== '-') {
          tone(notes[key] + 12, t, step*2.27, 0.31, voice);
          if(theme){
            tone(notes[key],t,.32,.34,'sine');
            if(i%3===2)tone(root+24,t,.09,.19,'square');
          }else tone(notes[key], t, 0.26, 0.24, 'triangle');
        }
        if (i % 3 === 0) {
          tone(root + (i ? 7 : 0), t, 0.45, 0.52, 'triangle');
          if(theme||index!==3) tone(0, t, 0.18, i ? 0.3 : 0.55, 'sine', true);
        } else {
          tone(root + 19, t, 0.14, 0.14, 'triangle');
          tone(root + 24, t, 0.15, 0.1, 'triangle');
        }
      });
      next += beats.length * step;
      bar = (bar + 1) % tune.length;
      if(!bar&&!theme){
        index=(index+1)%tracks.length;
        changeAt=next;
      }
    }
  }
  function sync() {
    const playing = ctx.state === 'running';
    button.textContent = playing ? '♫ On' : '♫ Off';
    schedule();
  }
  ctx.onstatechange = sync;
  button.onclick = () => (ctx.state === 'running' ? ctx.suspend() : ctx.resume()).catch(sync);
  window.startMusic = () => ctx.resume().catch(sync);
  setInterval(schedule, 250);
  sync();
} else {
  button.hidden = true; document.querySelector('#track').hidden = true;
}
