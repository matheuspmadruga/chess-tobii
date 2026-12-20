/* sound.js — sons das jogadas, gerados na hora pelo navegador (Web Audio).
   Não há arquivos de áudio: o app continua leve e offline.

   VOLUME: o Windows dele fica no máximo, então o app toca em 35% do volume completo
   (ganho 0,35 no controle geral). Para mudar, edite VOLUME abaixo.
   O som é curto e grave, tipo "toc" de madeira, para não assustar nem cansar.

   MÚSICA: 7 faixas CC0 de "música de elevador/jazz suave" em audio/, em loop, trocando a cada
   5 minutos com transição suave, sempre em ordem aleatória. Volume em MUSIC_VOLUME (sempre bem abaixo dos "tocs").
   O botão Som/Mudo liga e desliga jogadas e música juntos. */
const Sound = (() => {
  const VOLUME = 0.35;           // 35% do volume completo (era 50%)
  const MUSIC_VOLUME = 0.0672;   // música de fundo: bem abaixo dos "tocs" (era 0,096; mais 30% baixa)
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
  // 7 faixas de "música de elevador/jazz suave", todas CC0 (ver README), em loop sem corte
  // (o fim de cada arquivo já foi misturado com o começo). Cada uma toca por 5 minutos e então
  // dá lugar à próxima com uma transição suave. A primeira e as seguintes são sempre sorteadas
  // (sem sequência fixa): sorteia-se uma rodada com as 7 em ordem aleatória, e a nova rodada
  // nunca começa com a faixa que acabou de tocar. Só a faixa da vez é baixada (e a seguinte, pouco antes da troca),
  // então a abertura continua leve.
  const TRACKS = ["audio/elevator1.ogg", "audio/elevator2.ogg", "audio/jazz.ogg", "audio/taken.ogg", "audio/cafe.ogg", "audio/onestep.ogg", "audio/ladada.ogg"];
  const TRACK_MS = 5 * 60 * 1000;   // tempo de cada faixa
  const FADE_S = 5;                 // duração da transição entre faixas (segundos)
  let order = shuffledOrder(-1);
  let trackIndex = 0;
  let musicBus = null;
  let current = null;               // { src, gain } da faixa tocando
  let switchTimer = null;
  let musicOn = false;
  let tracksLoaded = 0;
  const buffers = {};               // url -> Promise do áudio decodificado

  /** Ordem aleatória de todas as faixas; a primeira nunca é `notFirst` (a que acabou de tocar). */
  function shuffledOrder(notFirst) {
    const o = TRACKS.map((_, i) => i);
    do {
      for (let i = o.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [o[i], o[j]] = [o[j], o[i]];
      }
    } while (o[0] === notFirst);
    return o;
  }

  /** Baixa e decodifica uma faixa (uma vez só). Se falhar, o jogo segue, só sem música. */
  function loadTrack(url) {
    if (!buffers[url]) {
      buffers[url] = fetch(url)
        .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })
        .then(data => new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail)))
        .then(buf => { tracksLoaded++; return buf; })
        .catch(() => { delete buffers[url]; return null; });
    }
    return buffers[url];
  }

  /** Começa a tocar `buf` em loop, entrando devagar; a faixa anterior sai no mesmo tempo. */
  function startTrack(buf, fade) {
    const c = ctx;
    const old = current;
    const src = c.createBufferSource();
    const gain = c.createGain();
    src.buffer = buf;
    src.loop = true;
    gain.gain.setValueAtTime(0, c.currentTime);
    gain.gain.linearRampToValueAtTime(1, c.currentTime + fade);
    src.connect(gain).connect(musicBus);
    src.start();
    current = { src, gain };
    if (old) fadeOut(old, fade);
  }

  function fadeOut(track, seconds) {
    const c = ctx;
    track.gain.gain.cancelScheduledValues(c.currentTime);
    track.gain.gain.setValueAtTime(track.gain.gain.value, c.currentTime);
    track.gain.gain.linearRampToValueAtTime(0, c.currentTime + seconds);
    track.src.stop(c.currentTime + seconds + 0.1);
  }

  /** Toca a faixa da vez e agenda a troca; já deixa a seguinte baixada. */
  function playCurrent(fade) {
    const url = TRACKS[order[trackIndex % order.length]];
    loadTrack(url).then(buf => {
      if (!musicOn || !buf) return;
      startTrack(buf, fade);
      clearTimeout(switchTimer);
      switchTimer = setTimeout(nextTrack, TRACK_MS);
      if ((trackIndex + 1) % order.length !== 0) loadTrack(TRACKS[order[trackIndex + 1]]);   // pré-carrega a próxima (na virada de rodada a ordem ainda será sorteada)
    });
  }

  function nextTrack() {
    if (!musicOn) return;
    trackIndex++;
    if (trackIndex % order.length === 0) order = shuffledOrder(order[order.length - 1]);   // nova rodada, ordem nova
    playCurrent(FADE_S);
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
    musicBus.gain.cancelScheduledValues(c.currentTime);
    musicBus.gain.setValueAtTime(musicBus.gain.value, c.currentTime);
    musicBus.gain.linearRampToValueAtTime(MUSIC_VOLUME, c.currentTime + 4);   // entra devagar
    if (!current) playCurrent(0.1);
  }

  function stopMusic() {
    musicOn = false;
    clearTimeout(switchTimer);
    if (ctx && musicBus) {
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
      musicBus.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
      if (current) { current.src.stop(ctx.currentTime + 0.35); current = null; }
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
  const VERSION = "áudio v6 (7 faixas)";
  function status() {
    return { versao: VERSION, som: enabled, contexto: ctx ? ctx.state : "ainda não criado", musica: musicOn, volumeMusica: musicBus ? musicBus.gain.value : 0, faixasCarregadas: tracksLoaded, faixaAtual: current ? TRACKS[order[trackIndex % order.length]] : null };
  }
  // A versão aparece no título da aba do navegador (sem mexer na tela do jogo)
  document.title = document.title.replace(/ · .*$/, "") + " · " + VERSION;
  setInterval(() => { if (enabled && musicOn && ctx && ctx.state === "suspended") ctx.resume(); }, 2000);

  return { play, toggle, isEnabled, build, status, VOLUME };
})();
