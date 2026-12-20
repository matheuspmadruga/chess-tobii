/* board.js — desenho do tabuleiro. Não conhece as regras do xadrez:
   recebe do app.js o que desenhar e devolve o clique de uma casa. */
const Tabuleiro = (() => {
  const COLUNAS = "abcdefgh";
  const NOMES = { k: "Rei", q: "Dama", r: "Torre", b: "Bispo", n: "Cavalo", p: "Peão" };
  // Peão e Bispo etc. são masculinos; só a Dama e a Torre são femininas
  const FEMININO = { q: true, r: true };

  const el = document.getElementById("tabuleiro");

  /** "Cavalo branco" / "Dama preta" (concordância em português). */
  function nomePeca(tipo, cor) {
    const fem = FEMININO[tipo];
    const adj = cor === "w" ? (fem ? "branca" : "branco") : (fem ? "preta" : "preto");
    return NOMES[tipo] + " " + adj;
  }

  /**
   * Redesenha as 64 casas.
   * @param grade     game.board() do chess.js (8x8, linha 0 = 8ª fileira)
   * @param estado    { selecionada, destinos:Set, ativas:Set, ultimo:{from,to}|null, xeque:casa|null }
   * @param aoClicar  função(casa) chamada quando uma casa ATIVA é clicada
   */
  function desenhar(grade, estado, aoClicar) {
    el.replaceChildren();
    for (let l = 0; l < 8; l++) {
      for (let c = 0; c < 8; c++) {
        const nome = COLUNAS[c] + (8 - l);
        const peca = grade[l][c];
        const b = document.createElement("button");
        b.type = "button";
        b.className = "casa" + ((l + c) % 2 === 1 ? " escura" : "");
        b.dataset.casa = nome;

        if (estado.ultimo && (estado.ultimo.from === nome || estado.ultimo.to === nome)) b.classList.add("ultimo");
        if (estado.selecionada === nome) b.classList.add("selecionada");
        if (estado.destinos.has(nome)) {
          b.classList.add("destino");
          if (peca) b.classList.add("captura");
        }
        if (estado.xeque === nome) b.classList.add("xeque");

        let rotulo = nome;
        if (peca) {
          const img = document.createElement("img");
          img.src = "pecas/" + (peca.color === "w" ? "w" : "b") + peca.type.toUpperCase() + ".svg";
          img.alt = "";
          rotulo = nomePeca(peca.type, peca.color) + " em " + nome;
          b.appendChild(img);
        }
        b.setAttribute("aria-label", rotulo);

        // Toque de Midas: casa que não pode ser usada agora fica desativada
        // (não recebe clique algum, é zona segura para os olhos).
        if (estado.ativas.has(nome)) {
          b.addEventListener("click", () => Olhar.ativar("casa-" + nome, () => aoClicar(nome)));
        } else {
          b.disabled = true;
        }
        el.appendChild(b);
      }
    }
  }

  return { desenhar, nomePeca, NOMES };
})();
