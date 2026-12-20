/* board.js — desenho do tabuleiro. Não conhece as regras do xadrez:
   recebe do app.js o que desenhar e devolve o clique de uma casa. */
const Board = (() => {
  const FILES = "abcdefgh";
  const NAMES = { k: "Rei", q: "Dama", r: "Torre", b: "Bispo", n: "Cavalo", p: "Peão" };
  // Só a Dama e a Torre são femininas
  const FEMININE = { q: true, r: true };

  const el = document.getElementById("board");

  /** "Cavalo branco" / "Dama preta" (concordância em português). */
  function pieceName(type, color) {
    const fem = FEMININE[type];
    const adj = color === "w" ? (fem ? "branca" : "branco") : (fem ? "preta" : "preto");
    return NAMES[type] + " " + adj;
  }

  /**
   * Redesenha as 64 casas.
   * @param grid     game.board() do chess.js (8x8, linha 0 = 8ª fileira)
   * @param state    { selected, targets:Set, active:Set, last:{from,to}|null, check:casa|null }
   * @param onClick  função(casa) chamada quando uma casa ATIVA é clicada
   */
  function draw(grid, state, onClick) {
    el.replaceChildren();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const name = FILES[c] + (8 - r);
        const piece = grid[r][c];
        const b = document.createElement("button");
        b.type = "button";
        b.className = "square" + ((r + c) % 2 === 1 ? " dark" : "");
        b.dataset.square = name;

        if (state.last && (state.last.from === name || state.last.to === name)) b.classList.add("last");
        if (state.selected === name) b.classList.add("selected");
        if (state.targets.has(name)) {
          b.classList.add("target");
          if (piece) b.classList.add("capture");
        }
        if (state.check === name) b.classList.add("check");

        let label = name;
        if (piece) {
          const img = document.createElement("img");
          img.src = "pecas/" + piece.color + piece.type.toUpperCase() + ".svg";
          img.alt = "";
          label = pieceName(piece.type, piece.color) + " em " + name;
          b.appendChild(img);
        }
        b.setAttribute("aria-label", label);

        // Toque de Midas: casa que não pode ser usada agora fica desativada
        // (não recebe clique algum, é zona segura para os olhos).
        if (state.active.has(name)) {
          b.addEventListener("click", () => Gaze.activate("square-" + name, () => onClick(name)));
        } else {
          b.disabled = true;
        }
        el.appendChild(b);
      }
    }
  }

  return { draw, pieceName, NAMES };
})();
