/* sound.js — sons das jogadas, gerados na hora pelo navegador (Web Audio).
   Não há arquivos de áudio: o app continua leve e offline.

   VOLUME: o Windows dele fica no máximo, então o app toca em 35% do volume completo
   (ganho 0,35 no controle geral). Para mudar, edite VOLUME abaixo.
   O som é curto e grave, tipo "toc" de madeira, para não assustar nem cansar.

   MÚSICA: ambiente calmo gerado por código (sem arquivo de áudio, então não pesa na abertura).
   Notas suaves de uma escala pentatônica, em momentos e alturas sorteados: não existe
   trecho que se repete, então não há "loop" perceptível. Volume em MUSIC_VOLUME.
   O botão Som/Mudo liga e desliga jogadas e música juntos. */
const Sound = (() => {
  const VOLUME = 0.35;           // 35% do volume completo (era 50%)
  const MUSIC_VOLUME = 0.3;      // música de fundo, bem abaixo dos "tocs" (fração do VOLUME)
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
  // Ré maior pentatônica (D, E, F#, A, B): qualquer combinação soa agradável, sem tensão.
  const SCALE = [146.83, 164.81, 185.0, 220.0, 246.94, 293.66, 329.63, 369.99, 440.0];
  let musicBus = null;
  let musicTimer = null;
  let nextNoteAt = 0;

  /** Uma nota longa e suave (entra devagar, some devagar), com uma voz levemente desafinada. */
  function pad(c, freq, t0, dur, peak) {
    for (const detune of [-4, 4]) {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      o.detune.value = detune;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + dur * 0.4);
      g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(musicBus);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    }
  }

  /** Agenda as próximas notas (olhando 6 s à frente), em intervalos sorteados de 3 a 7 s. */
  function scheduleMusic() {
    const c = ctx;
    if (!c || !musicBus) return;
    if (nextNoteAt < c.currentTime) nextNoteAt = c.currentTime + 0.5;
    while (nextNoteAt < c.currentTime + 6) {
      const freq = SCALE[Math.floor(Math.random() * SCALE.length)];
      pad(c, freq, nextNoteAt, 9 + Math.random() * 4, 0.09);
      if (Math.random() < 0.3) pad(c, freq / 2, nextNoteAt, 12, 0.07);   // às vezes, uma nota grave junto
      nextNoteAt += 3 + Math.random() * 4;
    }
  }

  function startMusic() {
    if (!enabled || musicTimer) return;
    const c = ensureContext();
    if (!c) return;
    if (!musicBus) {
      musicBus = c.createGain();
      const soft = c.createBiquadFilter();      // corta os agudos: som mais "fofo"
      soft.type = "lowpass";
      soft.frequency.value = 900;
      musicBus.connect(soft).connect(master);
    }
    musicBus.gain.cancelScheduledValues(c.currentTime);
    musicBus.gain.setValueAtTime(musicBus.gain.value, c.currentTime);
    musicBus.gain.linearRampToValueAtTime(MUSIC_VOLUME, c.currentTime + 3);   // entra devagar
    scheduleMusic();
    musicTimer = setInterval(scheduleMusic, 1000);
  }

  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (ctx && musicBus) {
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
      musicBus.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
    }
    nextNoteAt = 0;
  }

  // O navegador só libera áudio depois de um clique: a música começa no primeiro clique dele.
  document.addEventListener("click", () => startMusic());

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

  return { play, toggle, isEnabled, build, VOLUME };
})();
