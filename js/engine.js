/* engine.js — comunicação com o Stockfish (WebAssembly) dentro de um Web Worker.
   O Worker evita que a tela trave enquanto o computador pensa.
   Usamos a versão "lite" de thread única: ~1,7 MB, abre rápido e não exige
   cabeçalhos especiais no servidor.

   ATENÇÃO: o Chrome/Edge NÃO deixa um Worker rodar se a página foi aberta direto
   do disco (file://). É preciso abrir por um servidor local (veja o README). */
const Engine = (() => {
  const PATH = "lib/stockfish/stockfish-19-lite-single.js";

  /* Níveis de dificuldade.
     elo: liga o limitador de força do Stockfish (o mínimo possível é 1320); null = força total.
     ms: tempo máximo de busca por lance.
     randomChance: chance de o computador jogar um lance qualquer (erro de iniciante);
       quem sorteia o lance é o app.js, que conhece os lances legais. */
  const LEVELS = {
    beginner: { label: "Iniciante", elo: 1320, ms: 200,  randomChance: 0.25 },
    medium:   { label: "Médio",     elo: 1800, ms: 600,  randomChance: 0 },
    advanced: { label: "Avançado",  elo: null, ms: 1500, randomChance: 0 },
  };

  let worker = null;
  let startPromise = null;
  let listener = null;           // função(linha) que recebe as mensagens do motor
  let searching = null;          // busca em andamento { resolve, cancelled }
  let queue = Promise.resolve(); // garante uma busca de cada vez

  function send(text) { worker.postMessage(text); }

  /** Cria o Worker e espera o motor responder "uciok". Chame uma vez ao abrir o app. */
  function start() {
    if (startPromise) return startPromise;
    startPromise = new Promise((resolve, reject) => {
      if (worker) { worker.terminate(); worker = null; }
      try {
        worker = new Worker(PATH);
      } catch (e) {
        reject(e);               // acontece ao abrir por file://
        return;
      }
      const timeout = setTimeout(() => reject(new Error("tempo esgotado")), 20000);
      worker.onerror = (e) => { clearTimeout(timeout); reject(e); };
      worker.onmessage = (ev) => {
        const line = String(ev.data);
        if (line === "uciok") { clearTimeout(timeout); resolve(); }
        if (listener) listener(line);
      };
      send("uci");
    });
    // Se falhar, esquece a tentativa para o botão "Tentar de novo" poder recomeçar
    startPromise.catch(() => { startPromise = null; });
    return startPromise;
  }

  /** Zera a memória do motor para uma partida nova. */
  function newGame() { if (worker) send("ucinewgame"); }

  /** Interrompe a busca atual; o resultado dela é descartado (a promessa devolve null). */
  function stop() {
    if (searching && !searching.cancelled) {
      searching.cancelled = true;
      send("stop");
    }
  }

  function search(fen, levelId) {
    return new Promise((resolve) => {
      const cfg = LEVELS[levelId];
      searching = { resolve, cancelled: false };
      listener = (line) => {
        if (!line.startsWith("bestmove")) return;
        const s = searching;
        searching = null;
        listener = null;
        const move = line.split(" ")[1];
        s.resolve(s.cancelled || !move || move === "(none)" ? null : move);
      };
      send("setoption name UCI_LimitStrength value " + (cfg.elo ? "true" : "false"));
      if (cfg.elo) send("setoption name UCI_Elo value " + cfg.elo);
      send("position fen " + fen);
      send("go movetime " + cfg.ms);
    });
  }

  /** Pede o melhor lance. Devolve "e7e5" (ou "e7e8q" em promoção), ou null se cancelado. */
  function bestMove(fen, levelId) {
    const p = queue.then(() => search(fen, levelId));
    queue = p.catch(() => {});
    return p;
  }

  return { start, newGame, stop, bestMove, LEVELS };
})();
