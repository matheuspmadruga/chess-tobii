# Xadrez Tobii

Jogo de xadrez minimalista para ser jogado apenas com o olhar (Tobii Eye Tracker 5 + Controle por olhar do Windows 11). Funciona offline, sem instalar nada.

Veja o `CONTEXTO.md` para requisitos, fases e decisões.

## Estado atual: Fase 1 (tabuleiro jogável)

Humano contra humano, só com o clique esquerdo (Modo A). Cada jogada são 2 cliques: a peça e depois o destino.

- Clicar na mesma peça de novo cancela; clicar em outra peça sua troca a seleção.
- Só reagem as peças de quem joga (que têm lance) e os destinos possíveis.
- A faixa do topo (20% da altura) fica livre para o launchpad. Para mudar, edite `--faixa-topo` em `css/style.css`.
- Ainda não há: computador como adversário, Desfazer, Dica, escolha de promoção (sempre vira Dama), salvamento.

## Como rodar

Abra o `index.html` no Edge ou Chrome e aperte F11 (tela cheia). Não precisa de servidor nem de internet.

## Estrutura

```
index.html        página única
css/style.css     estilos (medidas em vh/vmin, paleta fria e fosca)
js/app.js         fluxo da partida e status
js/board.js       desenho do tabuleiro
js/gaze.js        bloqueio de 600 ms contra acionamento duplo
lib/chess.js      regras do xadrez
pecas/            peças em SVG
```

## Licenças de terceiros

- **chess.js** 1.4.0, de Jeff Hlywa: licença BSD-2-Clause (`lib/chess.js-LICENSE.txt`). O arquivo `lib/chess.js` é a build ESM da biblioteca empacotada como script comum, sem alteração de lógica.
- **Peças de xadrez** (conjunto "cburnett"), de Colin M. L. Burnett, obtidas do repositório do Lichess (`lichess-org/lila`): licença GPLv2+. Apenas as cores foram trocadas, para combinar com a paleta do projeto. Texto da licença: https://www.gnu.org/licenses/gpl-2.0.txt
