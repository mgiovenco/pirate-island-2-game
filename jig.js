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
  const selector=document.querySelector('#track');
  const tavernOption=new Option('Port Ruby Reel');
  let indoors=null;
  let index=0, changeAt=Infinity;
  const voices=new Set();
  function resetPhrase(){
    for(const osc of voices) osc.stop();
    voices.clear();
    master.gain.cancelScheduledValues(ctx.currentTime);
    next=bar=0; changeAt=Infinity;
  }
  window.portMusic=enter=>{
    if(indoors===enter)return;
    resetPhrase();
    indoors=enter;
    if(enter){
      index=selector.selectedIndex;
      tavernOption.text=enter==='plunder'?'Plunder Jig':'Port Ruby Reel';
      selector.add(tavernOption);
      tavernOption.selected=true;
    }else{
      tavernOption.remove();
      selector.selectedIndex=index;
    }
    selector.disabled=!!enter;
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
  let next = 0, bar = 0;
  function schedule() {
    if (ctx.state !== 'running') return;
    if(ctx.currentTime>=changeAt){selector.selectedIndex=index;changeAt=Infinity}
    next = Math.max(next, ctx.currentTime + 0.04);
    while (next < ctx.currentTime + 1.5) {
      const {tune,bass,step,voice,volume}=indoors==='plunder'?shanty:indoors?reel:tracks[index];
      master.gain.setTargetAtTime(volume,next,.04);
      const root = bass[bar];
      [...tune[bar].replace(' ', '')].forEach((key, i) => {
        const t = next + i * step;
        if (key !== '-') {
          tone(notes[key] + 12, t, step*2.27, 0.31, voice);
          if(indoors){
            tone(notes[key],t,.32,.34,'sine');
            if(i%3===2)tone(root+24,t,.09,.19,'square');
          }else tone(notes[key], t, 0.26, 0.24, 'triangle');
        }
        if (i % 3 === 0) {
          tone(root + (i ? 7 : 0), t, 0.45, 0.52, 'triangle');
          if(indoors||index!==3) tone(0, t, 0.18, i ? 0.3 : 0.55, 'sine', true);
        } else {
          tone(root + 19, t, 0.14, 0.14, 'triangle');
          tone(root + 24, t, 0.15, 0.1, 'triangle');
        }
      });
      next += 6 * step;
      bar = (bar + 1) % tune.length;
      if(!bar&&!indoors){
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
