/* Small, locally synthesized audience. No microphone or sound downloads. */
export function initCrowd(overlay) {
  const labels = { cheer: '牛逼！', oooh: '哦——！', clap: '👏', nooo: '不——！', flare: '✦' };
  let context, master, noise, muted = false, last = -Infinity;
  function audio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!context) {
      context = new Audio();
      master = context.createGain();
      master.gain.value = muted ? 0 : .48;
      master.connect(context.destination);
      noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    context.resume().catch(() => {});
  }
  function voice(type,start,duration) {
    const src = context.createOscillator(), gain = context.createGain();
    const base = (type === 'oooh' ? 100 : 170) + Math.random() * 100;
    src.type = 'sawtooth';
    src.frequency.setValueAtTime(base,start);
    src.frequency.exponentialRampToValueAtTime(base * (type === 'nooo' ? .86 : 1.3),start + duration * .45);
    src.frequency.exponentialRampToValueAtTime(base * (type === 'nooo' ? .66 : .84),start + duration);
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = type === 'oooh' ? 3 : 1.6;
    filter.frequency.value = (type === 'oooh' ? 450 : 900) + Math.random() * 250;
    src.connect(filter).connect(gain).connect(master);
    gain.gain.setValueAtTime(.001,start);
    gain.gain.exponentialRampToValueAtTime(.09,start + .15);
    gain.gain.exponentialRampToValueAtTime(.001,start + duration);
    src.start(start); src.stop(start + duration);
  }
  function clap(start) {
    const src = context.createBufferSource(), gain = context.createGain(), filter = context.createBiquadFilter();
    src.buffer = noise;
    filter.type = 'bandpass'; filter.frequency.value = 1200 + Math.random() * 1200;
    src.connect(filter).connect(gain).connect(master);
    gain.gain.setValueAtTime(.23,start);
    gain.gain.exponentialRampToValueAtTime(.001,start + .12);
    src.start(start,Math.random()); src.stop(start + .13);
  }
  function puff(delay) {
    if (muted) return;
    audio();
    if (!context) return;
    const start = context.currentTime + delay;
    const buzz = context.createOscillator();
    const air = context.createBufferSource();
    const airGain = context.createGain();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    buzz.type = 'sawtooth';
    buzz.frequency.setValueAtTime(112,start);
    buzz.frequency.exponentialRampToValueAtTime(45,start+.23);
    air.buffer = noise;
    airGain.gain.value = .48;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(730,start);
    filter.frequency.exponentialRampToValueAtTime(180,start+.24);
    envelope.gain.setValueAtTime(.001,start);
    envelope.gain.linearRampToValueAtTime(.35,start+.023);
    envelope.gain.exponentialRampToValueAtTime(.07,start+.11);
    envelope.gain.linearRampToValueAtTime(.13,start+.145);
    envelope.gain.exponentialRampToValueAtTime(.001,start+.27);
    buzz.connect(filter).connect(envelope).connect(master);
    air.connect(airGain).connect(filter);
    buzz.start(start);
    air.start(start,Math.random());
    buzz.stop(start+.28);
    air.stop(start+.28);
  }
  function exhale() {
    if (muted || !context || context.state !== 'running') return;
    const start = context.currentTime + .015;
    const breath = context.createBufferSource();
    const tone = context.createBiquadFilter();
    const envelope = context.createGain();
    breath.buffer = noise;
    tone.type = 'bandpass';
    tone.Q.value = .55;
    tone.frequency.setValueAtTime(1140,start);
    tone.frequency.exponentialRampToValueAtTime(540,start + .62);
    envelope.gain.setValueAtTime(.001,start);
    envelope.gain.linearRampToValueAtTime(.36,start + .047);
    envelope.gain.exponentialRampToValueAtTime(.12,start + .28);
    envelope.gain.exponentialRampToValueAtTime(.001,start + .66);
    breath.connect(tone).connect(envelope).connect(master);
    breath.start(start,Math.random());
    breath.stop(start + .67);
  }
  function react(type) {
    if (!(type in labels) || performance.now() - last < 250) return;
    last = performance.now();
    const bubble = document.createElement('span');
    bubble.textContent = labels[type];
    bubble.style.cssText = 'position:absolute;pointer-events:none;bottom:22%;padding:6px 14px;border:1px solid #ffffff55;border-radius:18px;background:#13233dde;color:white;font:bold 16px system-ui;';
    if (type === 'flare') {
      bubble.style.background = 'radial-gradient(circle,#fff6bb,#ff673e 30%,#fc26432a 65%,transparent)';
      bubble.style.color = '#fff5c4';
      bubble.style.border = 'none';
      bubble.style.boxShadow = '0 0 45px 14px #ff3a3866';
    }
    bubble.style.left = (30 + Math.random() * 35) + '%';
    overlay.appendChild(bubble);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    bubble.animate([{opacity:1},{opacity:0,transform:reduced?'none':'translateY(-60px)'}],{duration:1600,fill:'forwards'}).finished.then(() => bubble.remove());
    if (muted || type === 'flare') return;
    audio();
    if (!context) return;
    const now = context.currentTime + .02;
    if(type==='cheer' && window.speechSynthesis && window.SpeechSynthesisUtterance){
      const shout=new SpeechSynthesisUtterance('牛逼！');shout.lang='zh-CN';shout.rate=1.12;shout.volume=.8;
      speechSynthesis.cancel();speechSynthesis.speak(shout);
    }else if(type!=='clap') voice(type,now,.95);
    if (type === 'clap') for(let i=0;i<4;i++) clap(now+i*.23);
  }
  return {react,puff,exhale,prepare:audio,mute(value){muted=Boolean(value); if(master) master.gain.setTargetAtTime(muted?0:.48,context.currentTime,.02);}};
}
