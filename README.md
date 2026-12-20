# Xadrez Tobii

Jogo de xadrez minimalista para ser jogado apenas com o olhar (Tobii Eye Tracker 5 + Controle por olhar do Windows 11). Funciona offline.

Veja o `CONTEXTO.md` para requisitos, fases e decisões.

## Estado atual: Fase 2 (computador como adversário)

Ele joga de Brancas contra o Stockfish, só com o clique esquerdo (Modo A).

- **Abertura:** tela de carregamento com o logotipo e depois 3 botões de nível: Iniciante, Médio, Avançado. O nível já começa a partida (1 clique).
- **Jogada:** 2 cliques (a peça e o destino). O computador responde sozinho ("Pensando…").
- **Peças comidas:** aparecem no painel da esquerda (só para olhar), com uma entrada suave.
- **Som:** cada jogada faz um "toc" baixo (50% do volume completo, ajustável em `VOLUME` no `js/sound.js`). O botão "Som / Mudo" desliga e a escolha fica guardada.
- **Desfazer:** 1 clique volta a jogada dele e a resposta do computador.
- **Menu:** volta à tela de níveis, com "Voltar ao jogo". Trocar de partida com uma em andamento pede confirmação (Não à esquerda, Sim à direita).
- **Fim de jogo:** aviso grande sobre o tabuleiro (xeque-mate, empate) com "Nova partida" no mesmo nível.
- Só reagem ao clique as peças que podem jogar e os destinos possíveis. A faixa do topo (10% da altura; era 20%) fica livre para o launchpad: ajuste `--top-strip` em `css/style.css`.
- Ainda não há: escolha de cor, Dica, escolha de promoção (sempre Dama), salvamento, ajustes.

### Níveis

| Nível | Força do Stockfish | Tempo por lance |
|---|---|---|
| Iniciante | Elo 1320 (mínimo) + 25% de lances aleatórios | 0,2 s |
| Médio | Elo 1800 | 0,6 s |
| Avançado | força total (versão lite) | 1,5 s |

Para mudar, edite `LEVELS` em `js/engine.js`.

## Como rodar

O motor roda num Web Worker, que o Chrome/Edge **não permitem** com `file://`. Abra por um servidor local:

```
cd chess-tobii
python -m http.server 8000
```

e acesse `http://localhost:8000` no Edge ou Chrome (F11 para tela cheia). Se abrir o `index.html` direto do disco, aparece um aviso com o botão "Tentar de novo". O atalho de um clique (servidor local + tela cheia) fica para a Fase 6.

## Estrutura

```
index.html          página única (carregando, menu, confirmação, jogo)
css/style.css       estilos (medidas em vh/vmin; tabuleiro no esquema do Lichess)
js/app.js           telas e fluxo da partida
js/board.js         desenho do tabuleiro
js/engine.js        Stockfish em Web Worker e níveis
js/sound.js         sons das jogadas (Web Audio, sem arquivos)
js/gaze.js          bloqueio de 600 ms contra acionamento duplo
lib/chess.js        regras do xadrez
lib/stockfish/      Stockfish 19 lite (WASM, thread única)
pecas/              peças em SVG
img/logo.webp       logotipo (512 px); favicon-32/48.png; logo.ico (256 px, para o atalho da Fase 6)
```

## Licenças de terceiros

- **Fonte Nunito** (SIL Open Font License 1.1, via pacote `@fontsource/nunito`), embutida em `fonts/` (licença em `fonts/OFL-Nunito.txt`).
- **chess.js** 1.4.0, de Jeff Hlywa: BSD-2-Clause (`lib/chess.js-LICENSE.txt`).
- **Stockfish.js** 19 (build WASM de Nathan Rugg, a partir do Stockfish): GPL-3.0 (`lib/stockfish/Copying.txt`). Fonte: https://github.com/nmrugg/stockfish.js
- **Músicas de fundo** (todas **CC0**, domínio público, do OpenGameArt; em `audio/`, versões em mono, comprimidas, com o fim misturado ao começo para o loop não ter corte):
  - `elevator1.ogg`: "Elevator Music", de Pro Sensory, https://opengameart.org/content/elevator-music
  - `elevator2.ogg`: "Elevator Music 2", de Pro Sensory, https://opengameart.org/content/elevator-music-2
  - `jazz.ogg`: "Jazz Take 2", de Pro Sensory, https://opengameart.org/content/jazz-slower
  - `taken.ogg`: "Taken Lightly", de Pro Sensory, https://opengameart.org/content/taken-lightly
  - `cafe.ogg`: "Little Cafe" (Coffee House Bump), de OatCog, https://opengameart.org/content/coffee-house-bump
  - `onestep.ogg`: "One Step at a Time", de Pro Sensory, https://opengameart.org/content/one-step-at-a-time
  - `ladada.ogg`: "La Da Da Guitar", de Pro Sensory, https://opengameart.org/content/ladada-guitar
- **Peças Staunty**, de sadsnake1 (conjunto do Lichess, extraído do pacote `cm-chessboard`): **CC BY-NC-SA 4.0**, https://creativecommons.org/licenses/by-nc-sa/4.0/ . Apenas as cores foram trocadas. Uso **não comercial**; se o projeto for distribuído de forma comercial, troque o conjunto (a versão anterior usava "cburnett", GPLv2+, no histórico do Git).
- **Logotipo** (`img/logo.webp`): cavalo de xadrez, imagem fornecida pelo Matheus (gerada por IA). O `img/logo.ico` fica guardado para o atalho da Fase 6.
