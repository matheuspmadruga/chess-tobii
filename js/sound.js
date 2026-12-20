/* sound.js — sons das jogadas, gerados na hora pelo navegador (Web Audio).
   Não há arquivos de áudio: o app continua leve e offline.

   VOLUME: o Windows dele fica no máximo, então o app toca em 35% do volume completo
   (ganho 0,35 no controle geral). Para mudar, edite VOLUME abaixo.
   O som é curto e grave, tipo "toc" de madeira, para não assustar nem cansar.

   MÚSICA: faixa de "música de elevador" (CC0) em audio/elevator.ogg, em loop, baixada só no
   primeiro clique. Volume em MUSIC_VOLUME (sempre bem abaixo dos "tocs").
   O botão Som/Mudo liga e desliga jogadas e música juntos. */
const Sound = (() => {
  const VOLUME = 0.35;           // 35% do volume completo (era 50%)
  const MUSIC_VOLUME = 0.12;     // música de fundo: bem abaixo dos "tocs" (pico ~0,04 contra ~0,2 dos tocs)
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
  // Faixa real de "música de elevador" (CC0, ver README), em loop sem corte: o fim já foi
  // misturado com o começo no arquivo. Só é baixada no primeiro clique, então não atrasa a abertura.
  const MUSIC_URL = "audio/elevator.ogg";
  let musicBus = null;
  let musicBuffer = null;       // faixa já decodificada
  let musicSource = null;       // fonte tocando agora
  let musicLoading = false;
  let musicOn = false;

  /** Baixa e decodifica a faixa (uma vez só); depois liga a música se ainda for para tocar. */
  function loadMusic() {
    if (musicBuffer || musicLoading) return;
    musicLoading = true;
    fetch(MUSIC_URL)
      .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })
      .then(data => new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail)))
      .then(buf => { musicBuffer = buf; musicLoading = false; if (musicOn) playMusic(); })
      .catch(() => { musicLoading = false; });   // sem a faixa o jogo segue normal, só sem música
  }

  function playMusic() {
    if (!musicBuffer || musicSource) return;
    const c = ctx;
    musicSource = c.createBufferSource();
    musicSource.buffer = musicBuffer;
    musicSource.loop = true;
    musicSource.connect(musicBus);
    musicSource.start();
    musicBus.gain.cancelScheduledValues(c.currentTime);
    musicBus.gain.setValueAtTime(0, c.currentTime);
    musicBus.gain.linearRampToValueAtTime(MUSIC_VOLUME, c.currentTime + 4);   // entra devagar
  }

  function startMusic() {
    if (!enabled) return;
    const c = ensureContext();
    if (!c) return;
    if (!musicBus) {
      musicBus = c.createGain();
      musicBus.gain.value = 0;
      musicBus.connect(master);
    }
    musicOn = true;
    if (musicBuffer) playMusic(); else loadMusic();
  }

  function stopMusic() {
    musicOn = false;
    if (ctx && musicBus && musicSource) {
      const src = musicSource;
      musicSource = null;
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
      musicBus.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
      src.stop(ctx.currentTime + 0.35);
    }
  }

  // O navegador só libera o áudio depois de um gesto: tenta em todo clique/toque até funcionar
  for (const ev of ["pointerdown", "mousedown", "click", "keydown"]) {
    document.addEventListener(ev, () => { if (enabled && !musicOn) startMusic(); else if (ctx && ctx.state === "suspended") ctx.resume(); }, true);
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
  const VERSION = "áudio v4 (elevador)";
  function status() {
    return { versao: VERSION, som: enabled, contexto: ctx ? ctx.state : "ainda não criado", musica: musicOn, volumeMusica: musicBus ? musicBus.gain.value : 0, faixaCarregada: !!musicBuffer };
  }
  // A versão aparece no título da aba do navegador (sem mexer na tela do jogo)
  document.title = document.title.replace(/ · .*$/, "") + " · " + VERSION;
  setInterval(() => { if (enabled && musicOn && ctx && ctx.state === "suspended") ctx.resume(); }, 2000);

  return { play, toggle, isEnabled, build, status, VOLUME };
})();
