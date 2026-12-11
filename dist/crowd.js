/* Small, locally synthesized audience. No microphone or sound downloads. */
export function initCrowd(overlay) {
  const reactions = {
    cheer: {symbol: '🙌', label: '牛逼！'},
    oooh: {symbol: '😮', label: '哦——！'},
    clap: {symbol: '👏', label: '鼓掌'},
    nooo: {symbol: '😫', label: '不要啊'},
    flare: {symbol: '🎆', label: '烟花'},
    smoke: {symbol: '💨', label: '抽烟'},
    betel: {symbol: '槟', label: '吐槟榔'},
  };
  let context, master, noise, shout, muted = false, last = -Infinity;
  function audio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!context) {
      context = new Audio();
      noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (!master) {
      master = context.createGain();
      master.gain.value = muted ? 0 : .48;
      master.connect(context.destination);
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
  function react(type) {
    const reaction = reactions[type];
    if (!reaction || performance.now() - last < 250) return;
    last = performance.now();
    const effect = document.createElement('div');
    effect.className = `reaction-effect reaction-effect--${type}`;
    effect.dataset.reactionEffect = type;
    effect.setAttribute('aria-hidden', 'true');
    effect.style.left = `${30 + Math.random() * 35}%`;
    const symbol = document.createElement('span');
    symbol.className = 'reaction-effect__symbol';
    symbol.textContent = reaction.symbol;
    const label = document.createElement('span');
    label.className = 'reaction-effect__label';
    label.textContent = reaction.label;
    effect.append(symbol, label);
    overlay.append(effect);
    effect.addEventListener('animationend', () => effect.remove(), {once: true});
    if (muted || type === 'flare' || type === 'smoke' || type === 'betel') return;
    audio();
    if (!context) return;
    const now = context.currentTime + .02;
    if(type==='cheer' && window.speechSynthesis && window.SpeechSynthesisUtterance){
      const utterance = new SpeechSynthesisUtterance('牛逼！');
      utterance.lang = 'zh-CN';
      utterance.rate = 1.12;
      utterance.volume = .8;
      utterance.onend = utterance.onerror = () => { if (shout === utterance) shout = null; };
      speechSynthesis.cancel();
      shout = utterance;
      speechSynthesis.speak(utterance);
    }else if(type!=='clap') voice(type,now,.95);
    if (type === 'clap') for(let i=0;i<4;i++) clap(now+i*.23);
  }
  return {
    react,
    mute(value) {
      muted = Boolean(value);
      if (master) master.gain.setTargetAtTime(muted ? 0 : .48, context.currentTime, .02);
    },
    clear() {
      master?.disconnect();
      master = null;
      if (shout) {
        shout = null;
        speechSynthesis.cancel();
      }
      last = -Infinity;
    },
  };
}
