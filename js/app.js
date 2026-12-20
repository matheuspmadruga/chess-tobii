/* app.js — fluxo da partida (Fase 1: humano contra humano, só Modo A).
   Jogada = 2 cliques: peça, depois destino. */
(() => {
  let jogo = new Chess();
  let selecionada = null;      // casa da peça selecionada
  let destinos = new Map();    // casa de destino -> lance do chess.js
  let ultimo = null;           // { from, to } do último lance

  const elVez = document.getElementById("status-vez");
  const elAviso = document.getElementById("status-aviso");
  const elLance = document.getElementById("status-lance");
  const botaoNova = document.getElementById("botao-nova");

  const COR = { w: "Brancas", b: "Pretas" };

  function casaDoRei(cor) {
    for (const linha of jogo.board())
      for (const p of linha) if (p && p.type === "k" && p.color === cor) return p.square;
    return null;
  }

  /** Texto do último lance, ex.: "Cavalo branco para f3". */
  function textoUltimoLance() {
    const h = jogo.history({ verbose: true });
    if (!h.length) return "";
    const m = h[h.length - 1];
    let t = "Último lance: " + Tabuleiro.nomePeca(m.piece, m.color) + " para " + m.to;
    if (m.promotion) t += ", promovido a Dama";
    return t;
  }

  /** Atualiza o painel: vez, xeque, fim de jogo. */
  function atualizarStatus() {
    const vez = jogo.turn();
    let principal = "Vez das " + COR[vez];
    let aviso = "";
    elAviso.classList.remove("alerta");
    if (jogo.isCheckmate()) {
      principal = "Xeque-mate!";
      aviso = "As " + COR[vez === "w" ? "b" : "w"] + " vencem";
    } else if (jogo.isStalemate()) {
      principal = "Empate";
      aviso = "Afogamento: sem lances possíveis";
    } else if (jogo.isInsufficientMaterial()) {
      principal = "Empate";
      aviso = "Material insuficiente";
    } else if (jogo.isThreefoldRepetition()) {
      principal = "Empate";
      aviso = "Repetição de posição";
    } else if (jogo.isDrawByFiftyMoves()) {
      principal = "Empate";
      aviso = "Regra dos 50 lances";
    } else if (jogo.isDraw()) {
      principal = "Empate";
    } else if (jogo.inCheck()) {
      aviso = "Xeque!";
      elAviso.classList.add("alerta");
    }
    elVez.textContent = principal;
    elAviso.textContent = aviso;
    elLance.textContent = textoUltimoLance();
    botaoNova.hidden = !jogo.isGameOver();
  }

  function render() {
    // Casas que reagem agora: peças de quem joga que têm lance + destinos da selecionada
    const ativas = new Set();
    if (!jogo.isGameOver()) {
      for (const m of jogo.moves({ verbose: true })) ativas.add(m.from);
      for (const d of destinos.keys()) ativas.add(d);
    }
    Tabuleiro.desenhar(jogo.board(), {
      selecionada,
      destinos: new Set(destinos.keys()),
      ativas,
      ultimo,
      xeque: jogo.inCheck() ? casaDoRei(jogo.turn()) : null,
    }, aoClicarCasa);
    atualizarStatus();
  }

  function selecionar(casa) {
    selecionada = casa;
    destinos = new Map();
    if (casa) for (const m of jogo.moves({ square: casa, verbose: true })) destinos.set(m.to, m);
  }

  function aoClicarCasa(casa) {
    if (destinos.has(casa)) {
      // 2º clique: faz a jogada. Promoção provisória: sempre Dama (a escolha vem na Fase 4).
      const m = destinos.get(casa);
      jogo.move({ from: m.from, to: m.to, promotion: "q" });
      ultimo = { from: m.from, to: m.to };
      selecionar(null);
    } else if (casa === selecionada) {
      selecionar(null);          // mesma peça de novo: cancela
    } else {
      selecionar(casa);          // peça sua: seleciona (ou troca a seleção) — 1 clique só
    }
    render();
  }

  botaoNova.addEventListener("click", () => Olhar.ativar("nova", () => {
    jogo = new Chess();
    ultimo = null;
    selecionar(null);
    render();
  }));

  render();
})();
