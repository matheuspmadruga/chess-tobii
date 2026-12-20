/* app.js — telas e fluxo da partida (Fase 2: humano de Brancas contra o computador, Modo A).
   Jogada = 2 cliques: peça, depois destino. A resposta do computador é automática. */
(() => {
  const HUMAN = "w";          // ele joga sempre de Brancas por enquanto (escolha de cor: Fase 4)
  const COMPUTER = "b";
  const COLOR_NAME = { w: "Brancas", b: "Pretas" };

  let game = null;            // partida do chess.js (null = ainda não começou)
  let levelId = null;         // "beginner" | "medium" | "advanced"
  let selected = null;        // casa da peça selecionada
  let targets = new Map();    // casa de destino -> lance do chess.js
  let last = null;            // { from, to } do último lance
  let thinking = false;       // o computador está pensando
  let pendingLevel = null;    // nível escolhido, aguardando a confirmação de descartar a partida
  let confirmBack = "game";   // tela para onde o "Não" volta (jogo ou menu)
  let confirmYes = null;      // o que o "Sim" faz na tela de confirmação
  let shownSignature = "";       // assinatura da lista de peças comidas já desenhada
  let shownCaptures = {};     // contagem já mostrada, para animar só a peça nova
  let engineFailed = false;   // o motor falhou no meio da partida
  let ticket = 0;             // identifica a jogada pendente do computador (descarta respostas antigas)

  const $ = (id) => document.getElementById(id);
  const screens = { loading: $("screen-loading"), menu: $("screen-menu"), confirm: $("screen-confirm"), game: $("screen-game") };
  const elTurn = $("status-turn");
  const elAlert = $("status-alert");
  const elLast = $("status-last");
  const elEndCard = $("end-card");
  const buttonUndo = $("button-undo");
  const buttonBack = $("button-back");

  function showScreen(name) {
    for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
  }

  // ---------- Início: o motor carrega em segundo plano ----------
  function loadEngine() {
    $("loading-text").textContent = "Preparando o computador…";
    $("loading-text").classList.remove("error");
    $("button-retry").hidden = true;
    document.querySelector(".spinner").classList.remove("stopped");
    Engine.start().then(() => showScreen("menu")).catch(() => {
      // Quase sempre é porque o arquivo foi aberto direto do disco (file://)
      $("loading-text").textContent = "Não foi possível iniciar o computador. Abra o jogo pelo atalho do jogo (veja o README).";
      $("loading-text").classList.add("error");
      $("button-retry").hidden = false;
      document.querySelector(".spinner").classList.add("stopped");
    });
  }
  loadEngine();
  $("button-retry").addEventListener("click", () => Gaze.activate("retry", loadEngine));

  // Nunca arrastar nem menu de clique direito (seção 4, regra 5)
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("dragstart", (e) => e.preventDefault());

  // ---------- Menu ----------
  for (const b of document.querySelectorAll("[data-level]")) {
    b.addEventListener("click", () => Gaze.activate("level-" + b.dataset.level, () => chooseLevel(b.dataset.level)));
  }
  buttonBack.addEventListener("click", () => Gaze.activate("back", () => showScreen("game")));

  function openMenu() {
    buttonBack.hidden = !(game && !game.isGameOver());   // "Voltar ao jogo" só com partida em andamento
    showScreen("menu");
  }

  /** Mostra a confirmação grande (Não à esquerda, Sim à direita) — regra 6. */
  function askConfirm({ title, detail, no, yes, back, onYes }) {
    $("confirm-title").textContent = title;
    $("confirm-detail").textContent = detail;
    $("label-no").textContent = no;
    $("label-yes").textContent = yes;
    confirmBack = back;
    confirmYes = onYes;
    showScreen("confirm");
  }

  /** Escolheu um nível: se há partida em andamento, pede confirmação antes de descartá-la (regra 6). */
  function chooseLevel(id) {
    if (game && !game.isGameOver() && game.history().length > 0) {
      pendingLevel = id;
      askConfirm({
        title: "Começar uma nova partida?", detail: "A partida atual será perdida.",
        no: "Não, continuar", yes: "Sim, começar", back: "game", onYes: () => startGame(pendingLevel),
      });
    } else {
      startGame(id);
    }
  }
  // Não e Sim ficam em lados opostos da tela
  $("button-no").addEventListener("click", () => Gaze.activate("no", () => showScreen(confirmBack)));
  $("button-yes").addEventListener("click", () => Gaze.activate("yes", () => confirmYes && confirmYes()));

  // ---------- Sair do jogo (menu e tela de jogo): confirmação e depois fecha tudo ----------
  function askQuit(from) {
    askConfirm({
      title: "Sair do jogo?",
      detail: game && !game.isGameOver() && game.history().length > 0 ? "A partida atual será perdida." : "O jogo será fechado.",
      no: "Não, ficar", yes: "Sim, sair", back: from, onYes: quit,
    });
  }
  /** Pede ao servidor local (servidor.ps1) para fechar a janela e se encerrar. */
  function quit() {
    Engine.stop();
    $("loading-text").textContent = "Até logo!";
    $("loading-text").classList.remove("error");
    $("button-retry").hidden = true;
    document.querySelector(".spinner").classList.add("stopped");
    showScreen("loading");
    // O cabeçalho X-Xadrez impede que outra página qualquer dispare a saída
    fetch("/sair", { method: "POST", headers: { "X-Xadrez": "1" } }).then((r) => {
      if (!r.ok) throw new Error("sair");
    }).catch(() => {
      // Sem o servidor do atalho (ex.: python -m http.server) não há como fechar sozinho
      $("loading-text").textContent = "Pode fechar esta janela.";
      $("button-retry").hidden = false;     // saída: volta ao menu em vez de ficar sem botão
      window.close();
    });
  }
  $("button-exit").addEventListener("click", () => Gaze.activate("exit-menu", () => askQuit("menu")));
  $("button-exit-game").addEventListener("click", () => Gaze.activate("exit-game", () => askQuit("game")));

  function startGame(id) {
    engineFailed = false;
    shownCaptures = {};
    shownSignature = "";
    ticket++;
    Engine.stop();
    Engine.newGame();
    levelId = id;
    game = new Chess();
    last = null;
    thinking = false;
    select(null);
    showScreen("game");
    render();
  }

  // ---------- Textos de status ----------
  function kingSquare(color) {
    for (const row of game.board())
      for (const p of row) if (p && p.type === "k" && p.color === color) return p.square;
    return null;
  }

  /** Último lance em duas linhas: rótulo e "Cavalo preto → f6" (a caixa alta vem do CSS). */
  function lastMoveText() {
    const h = game.history({ verbose: true });
    if (!h.length) return "";
    const m = h[h.length - 1];
    let t = Board.pieceName(m.piece, m.color) + " → " + m.to;
    if (m.promotion) t += ", promovido a Dama";
    return t;
  }

  /** Resultado do fim de jogo: { title, detail, mate } ou null se a partida continua. */
  function endResult() {
    if (game.isCheckmate()) {
      const humanWon = game.turn() === COMPUTER;       // quem está de vez foi mateado
      return { title: "Xeque-mate!", detail: humanWon ? "Você venceu!" : "O computador venceu", mate: true };
    }
    if (game.isStalemate()) return { title: "Empate", detail: "Afogamento: sem lances possíveis" };
    if (game.isInsufficientMaterial()) return { title: "Empate", detail: "Material insuficiente" };
    if (game.isThreefoldRepetition()) return { title: "Empate", detail: "Repetição de posição" };
    if (game.isDrawByFiftyMoves()) return { title: "Empate", detail: "Regra dos 50 lances" };
    if (game.isDraw()) return { title: "Empate", detail: "" };
    return null;
  }

  // ---------- Peças comidas (painel da esquerda) ----------
  const CAP_ORDER = ["q", "r", "b", "n", "p"];   // da mais valiosa para a menos

  function renderCaptured() {
    // Conta, a partir do histórico, o que cada lado comeu: counts[cor da peça comida][tipo]
    const counts = { w: {}, b: {} };
    for (const m of game.history({ verbose: true })) {
      if (!m.captured) continue;
      const lost = m.color === "w" ? "b" : "w";
      counts[lost][m.captured] = (counts[lost][m.captured] || 0) + 1;
    }
    // Só refaz a lista quando algo mudou; senão a animação da peça nova seria cortada por outro render()
    const signature = JSON.stringify(counts);
    if (signature === shownSignature) return;
    shownSignature = signature;
    const lists = { b: $("cap-you"), w: $("cap-computer") };   // ele come as pretas; o computador, as brancas
    const now = {};
    for (const color of ["b", "w"]) {
      lists[color].replaceChildren();
      for (const type of CAP_ORDER) {
        const n = counts[color][type];
        if (!n) continue;
        const key = color + type;
        now[key] = n;
        const item = document.createElement("div");
        item.className = "cap-item" + (n > (shownCaptures[key] || 0) ? " new" : "");
        const img = document.createElement("img");
        img.src = "pecas/" + color + type.toUpperCase() + ".svg";
        img.alt = Board.pieceName(type, color);
        item.appendChild(img);
        if (n > 1) {
          const badge = document.createElement("b");
          badge.textContent = n;
          item.appendChild(badge);
        }
        lists[color].appendChild(item);
      }
    }
    shownCaptures = now;
  }

  function updateStatus() {
    const end = endResult();
    elAlert.classList.remove("alert");
    elAlert.textContent = "";
    if (end) {
      elTurn.textContent = "Fim de jogo";
    } else {
      elTurn.textContent = thinking ? "Pensando…" : "Sua vez";
      if (game.inCheck()) {
        elAlert.textContent = "Xeque!";
        elAlert.classList.add("alert");
      }
    }
    const lastText = lastMoveText();
    elLast.textContent = "";
    if (lastText) {
      const label = document.createElement("span");
      label.className = "last-label";
      label.textContent = "Último lance:";
      const move = document.createElement("span");
      move.className = "last-move";
      move.textContent = lastText;
      elLast.append(label, move);
    }
    renderCaptured();
    if (engineFailed) elAlert.textContent = "O computador falhou. Use Desfazer.";

    // Aviso grande de fim de jogo, com "Nova partida" em destaque
    elEndCard.hidden = !end;
    if (end) {
      $("end-title").textContent = end.title;
      $("end-detail").textContent = end.detail;
      elEndCard.classList.toggle("mate", !!end.mate);
    }
  }

  // ---------- Desenho ----------
  function render() {
    const over = game.isGameOver();
    // Só reagem: peças de quem joga (com lance) e os destinos da peça selecionada.
    // Enquanto o computador pensa ou a partida acabou, o tabuleiro inteiro descansa.
    const active = new Set();
    if (!over && !thinking) {
      for (const m of game.moves({ verbose: true })) active.add(m.from);
      for (const d of targets.keys()) active.add(d);
    }
    Board.draw(game.board(), {
      selected,
      targets: new Set(targets.keys()),
      active,
      last,
      check: game.inCheck() ? kingSquare(game.turn()) : null,
    }, onSquareClick);
    updateStatus();
    buttonUndo.disabled = thinking || game.history().length === 0;
  }

  function select(square) {
    selected = square;
    targets = new Map();
    if (square) for (const m of game.moves({ square, verbose: true })) targets.set(m.to, m);
  }

  // ---------- Jogada dele ----------
  function onSquareClick(square) {
    if (targets.has(square)) {
      // 2º clique: faz a jogada. Promoção provisória: sempre Dama (a escolha vem na Fase 4).
      const m = targets.get(square);
      const done = game.move({ from: m.from, to: m.to, promotion: "q" });
      Sound.play(done.captured ? "capture" : "move");
      last = { from: m.from, to: m.to };
      select(null);
      render();
      if (!game.isGameOver()) computerTurn();
    } else if (square === selected) {
      select(null);            // mesma peça de novo: cancela
      render();
    } else {
      select(square);          // peça sua: seleciona (ou troca a seleção) — 1 clique só
      render();
    }
  }

  // ---------- Jogada do computador ----------
  function randomMove() {
    const moves = game.moves({ verbose: true });
    return moves[Math.floor(Math.random() * moves.length)];
  }

  function applyComputerMove(from, to, promotion) {
    const done = game.move({ from, to, promotion });
    Sound.play(done.captured ? "capture" : "move");
    last = { from, to };
    thinking = false;
    render();
  }

  function computerTurn() {
    const mine = ++ticket;
    thinking = true;
    render();
    const cfg = Engine.LEVELS[levelId];

    // Iniciante: de vez em quando joga um lance qualquer (erro de principiante)
    if (Math.random() < cfg.randomChance) {
      setTimeout(() => {
        if (mine !== ticket) return;
        const m = randomMove();
        applyComputerMove(m.from, m.to, m.promotion);
      }, 400);
      return;
    }

    Engine.bestMove(game.fen(), levelId).then((uci) => {
      if (mine !== ticket || !uci) return;      // jogada cancelada (Desfazer, Menu, nova partida)
      applyComputerMove(uci.slice(0, 2), uci.slice(2, 4), uci[4]);
    }).catch(() => {
      if (mine !== ticket) return;
      thinking = false;
      engineFailed = true;
      render();
    });
  }

  // ---------- Controles ----------
  buttonUndo.addEventListener("click", () => Gaze.activate("undo", () => {
    if (thinking || !game.history().length) return;
    ticket++;                                    // descarta qualquer resposta pendente
    engineFailed = false;
    // Volta a jogada do computador (se houver) e a dele. Se ele acabou de dar mate, volta só a dele.
    if (game.history({ verbose: true }).at(-1).color === COMPUTER) game.undo();
    game.undo();
    const h = game.history({ verbose: true });
    last = h.length ? { from: h.at(-1).from, to: h.at(-1).to } : null;
    select(null);
    render();
  }));

  // Som das jogadas: liga/desliga (a escolha fica guardada)
  const buttonSound = $("button-sound");
  function updateSoundButton() {
    const on = Sound.isEnabled();
    buttonSound.classList.toggle("off", !on);
    $("sound-label").textContent = on ? "Som" : "Mudo";
  }
  buttonSound.addEventListener("click", () => Gaze.activate("sound", () => { Sound.toggle(); updateSoundButton(); }));
  updateSoundButton();

  $("button-menu").addEventListener("click", () => Gaze.activate("menu", openMenu));

  // Nova partida no mesmo nível: 1 clique (para trocar o nível, use o Menu)
  $("button-again").addEventListener("click", () => Gaze.activate("again", () => startGame(levelId)));
})();
