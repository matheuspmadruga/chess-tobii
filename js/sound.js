/* sound.js — sons das jogadas, gerados na hora pelo navegador (Web Audio).
   Não há arquivos de áudio: o app continua leve e offline.

   VOLUME: o Windows dele fica no máximo, então o app toca em 50% do volume completo
   (ganho 0,5 no controle geral). Para mudar, edite VOLUME abaixo.
   O som é curto e grave, tipo "toc" de madeira, para não assustar nem cansar. */
const Sound = (() => {
  const VOLUME = 0.5;            // 50% do volume completo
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
    const peak = capture ? 0.7 : 0.6;          // antes do controle geral de 50%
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
    if (enabled) play("move");
    return enabled;
  }

  return { play, toggle, isEnabled, build, VOLUME };
})();
