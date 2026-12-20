/* sound.js — sons das jogadas, gerados na hora pelo navegador (Web Audio).
   Não há arquivos de áudio: o app continua leve e offline.

   VOLUME: o Windows dele fica no máximo, então o app toca em 35% do volume completo
   (ganho 0,35 no controle geral). Para mudar, edite VOLUME abaixo.
   O som é curto e grave, tipo "toc" de madeira, para não assustar nem cansar.

   MÚSICA: ambiente contínuo e calmo gerado por código (sem arquivo de áudio, então não pesa
   na abertura): um acorde suave que muda devagar, em ordem sorteada, sem "loop" perceptível.
   Volume em MUSIC_VOLUME.
   O botão Som/Mudo liga e desliga jogadas e música juntos. */
const Sound = (() => {
  const VOLUME = 0.35;           // 35% do volume completo (era 50%)
  const MUSIC_VOLUME = 0.3;      // música de fundo: bem abaixo dos "tocs", mas audível (fração do VOLUME)
  const STORAGE_KEY = "xadrez.sound";

  let ctx = null;
  let master = null;
  let limiter = null;            // trava de segurança: nenhum pico passa do teto, mesmo que alguém mude o som
  let enabled = readSetting();

  function readSetting() {
    try { return localStorage.getItem(STORAGE_KEY) !== "off"; } catch (e) { return true; }
  }

  /** Cria o áudio na primeira vez que é preciso (o navegador exige um clique antes). */
  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = VOLUME;
      master.connect(ctx.destination);
      limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.ratio.value = 20;
      limiter.connect(master);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  /**
   * Monta um "toc" no contexto dado, ligado a `dest`, começando em `t0`.
   * kind: "move" (peça pousando) ou "capture" (um pouco mais grave e cheio).
   */
  function build(c, dest, kind, t0) {
    const capture = kind === "capture";
    const peak = capture ? 0.7 : 0.6;          // antes do controle geral
    const freq = capture ? 130 : 190;
    const dur = capture ? 0.16 : 0.11;

    // Corpo do toc: onda senoidal grave que cai de tom e some rápido
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 1.5, t0);
    osc.frequency.exponentialRampToValueAtTime(freq, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);

    // Estalo curto de ruído filtrado (o "bater" da peça na madeira)
    const len = Math.floor(c.sampleRate * 0.03);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = capture ? 900 : 1400;
    const gn = c.createGain();
    gn.gain.value = peak * 0.4;
    src.connect(f).connect(gn).connect(dest);
    src.start(t0);
  }

  // ---------- Música de fundo ----------
  // Contínua: um acorde suave que nunca para e muda devagar (a cada 18–30 s, em ordem sorteada),
  // com leve ondulação de volume. Fica em notas médias (220–660 Hz) porque as caixinhas do
  // notebook não reproduzem graves. Não há trecho que se repita, então não há "loop" perceptível.
  const CHORDS = [
    [220.0, 293.66, 369.99, 554.37],   // Ré maior
    [246.94, 293.66, 369.99, 587.33],  // Si menor
    [196.0, 293.66, 392.0, 587.33],    // Sol maior
    [220.0, 277.18, 329.63, 554.37],   // Lá maior
  ];
  let musicBus = null;
  let voices = [];
  let chordTimer = null;
  let chordIndex = 0;
  let musicOn = false;

  function setChord() {
    const chord = CHORDS[chordIndex];
    voices.forEach((o, i) => o.frequency.setTargetAtTime(chord[i], ctx.currentTime, 4));  // desliza em ~10 s
  }

  function nextChord() {
    let n;
    do { n = Math.floor(Math.random() * CHORDS.length); } while (n === chordIndex);
    chordIndex = n;
    setChord();
    chordTimer = setTimeout(nextChord, 18000 + Math.random() * 12000);
  }

  function buildMusic(c) {
    musicBus = c.createGain();
    musicBus.gain.value = 0;
    const soft = c.createBiquadFilter();        // corta os agudos: som mais "fofo"
    soft.type = "lowpass";
    soft.frequency.value = 1800;
    musicBus.connect(soft).connect(master);
    // Ondulação lenta do volume (um "respirar" a cada ~12 s), sem nunca chegar ao silêncio
    const swell = c.createGain();
    swell.gain.value = 1;
    const lfo = c.createOscillator();
    const lfoDepth = c.createGain();
    lfo.frequency.value = 0.08;
    lfoDepth.gain.value = 0.25;
    lfo.connect(lfoDepth).connect(swell.gain);
    lfo.start();
    swell.connect(musicBus);
    CHORDS[0].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.value = f;
      o.detune.value = (i % 2 ? 5 : -5);
      g.gain.value = 0.25;                      // 4 vozes somam ~1,0
      o.connect(g).connect(swell);
      o.start();
      voices.push(o);
    });
  }

  function startMusic() {
    if (!enabled) return;
    const c = ensureContext();
    if (!c) return;
    if (!musicBus) buildMusic(c);
    if (!musicOn) {
      musicOn = true;
      chordTimer = setTimeout(nextChord, 18000 + Math.random() * 12000);
    }
    musicBus.gain.cancelScheduledValues(c.currentTime);
    musicBus.gain.setValueAtTime(musicBus.gain.value, c.currentTime);
    musicBus.gain.linearRampToValueAtTime(MUSIC_VOLUME, c.currentTime + 4);   // entra devagar
  }

  function stopMusic() {
    musicOn = false;
    if (chordTimer) { clearTimeout(chordTimer); chordTimer = null; }
    if (ctx && musicBus) {
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
      musicBus.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
    }
  }

  // O navegador só libera o áudio depois de um gesto: tenta em todo clique/toque até funcionar
  // (captura = antes de qualquer outro tratador, caso algum deles pare o evento).
  for (const ev of ["pointerdown", "mousedown", "click", "keydown"]) {
    document.addEventListener(ev, () => { if (enabled && !(ctx && ctx.state === "running" && musicOn)) startMusic(); }, true);
  }

  /** Toca o som de uma jogada ("move" ou "capture"), se o som estiver ligado. */
  function play(kind) {
    if (!enabled) return;
    const c = ensureContext();
    if (c) build(c, limiter, kind, c.currentTime);
  }

  function isEnabled() { return enabled; }

  /** Liga/desliga e guarda a escolha. Ao ligar, toca um toc para ele ouvir o volume. */
  function toggle() {
    enabled = !enabled;
    try { localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off"); } catch (e) { /* sem armazenamento: vale só nesta sessão */ }
    if (enabled) { startMusic(); play("move"); } else stopMusic();
    return enabled;
  }

  /** Para conferir a versão e o estado do áudio: no Console do navegador, digite Sound.status() */
  const VERSION = "áudio v3 (acorde contínuo)";
  function status() {
    return { versao: VERSION, som: enabled, contexto: ctx ? ctx.state : "ainda não criado", musica: musicOn, volumeMusica: musicBus ? musicBus.gain.value : 0 };
  }
  // A versão aparece no título da aba do navegador (sem mexer na tela do jogo)
  document.title = document.title.replace(/ · .*$/, "") + " · " + VERSION;
  // Se o navegador suspender o áudio (ex.: aba em segundo plano), o próximo clique retoma a música
  setInterval(() => { if (enabled && musicOn && ctx && ctx.state === "suspended") ctx.resume(); }, 2000);

  return { play, toggle, isEnabled, build, status, VOLUME };
})();
