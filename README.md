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

O motor roda num Web Worker, que o Chrome/Edge **não permitem** com `file://`. Por isso o jogo precisa de um servidor local. Há duas formas:

### Opção 1: um clique, sem Python (recomendada, é a do computador do seu pai)

Usa só o que já vem no Windows 11 (PowerShell e Edge). Sem administrador, sem instalar nada.

1. Copie a pasta `chess-tobii` inteira (pelo pen drive) para o computador, por exemplo em `Documentos`.
2. Na pasta, dê duplo clique em **`criar-atalho.vbs`**. Aparece "Pronto!" e o atalho **Xadrez** (com o cavalo) surge na Área de Trabalho.
3. Para jogar, dê duplo clique no atalho **Xadrez** (ou em `iniciar-xadrez.vbs`). O jogo abre em janela maximizada (a barra de tarefas e os botões de minimizar e fechar continuam visíveis), sem barra de endereço e sem janela de console.
4. Para sair, use o botão **Sair** (no menu ou na tela de jogo, com confirmação) ou feche a janela. O servidor se encerra sozinho nos dois casos.

Se mudar a pasta de lugar, rode `criar-atalho.vbs` de novo. Se não abrir, veja o log em `%LOCALAPPDATA%\XadrezTobii\log.txt`.

Como funciona: `iniciar-xadrez.vbs` chama `servidor.ps1` com a janela oculta. O script serve a pasta do jogo em `http://localhost:8765/` (se a porta estiver ocupada, tenta as seguintes), abre o Edge em modo aplicativo maximizado com um perfil próprio (não mexe no Edge normal; o volume e as preferências ficam guardados nesse perfil) e encerra o servidor quando a janela fecha. Sem Edge, usa o Chrome.

### Opção 2: com Python (para desenvolver)

```
cd chess-tobii
python -m http.server 8000
```

e acesse `http://localhost:8000` no Edge ou Chrome (F11 para tela cheia). Se abrir o `index.html` direto do disco, aparece um aviso com o botão "Tentar de novo".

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
iniciar-xadrez.vbs  duplo clique: servidor + jogo em tela cheia (sem console)
servidor.ps1        servidor local em PowerShell (HttpListener) e abertura do Edge
criar-atalho.vbs    cria o atalho "Xadrez" na Área de Trabalho com o logo.ico
img/logo.webp       logotipo (512 px); favicon-32/48.png; logo.ico (256 px, ícone do atalho)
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
