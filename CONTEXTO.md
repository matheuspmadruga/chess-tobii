# Projeto: Xadrez Acessível por Rastreamento Ocular (Tobii)

> Documento de contexto do projeto. Coloque-o no conhecimento do Projeto no Claude e atualize a seção "Registro de decisões" quando algo for definido.

---

## 1. Contexto

- **Usuário final:** meu pai. Ele convive com ELA (esclerose lateral amiotrófica) e controla o computador apenas com o olhar, usando um rastreador ocular **Tobii**.
- **Desenvolvedor:** Matheus, desenvolvedor backend (Java, Spring Boot). Tem pouca experiência com front-end, então o código precisa vir completo e bem explicado.
- **Objetivo:** um jogo de xadrez contra o computador que meu pai consiga jogar **sozinho, sem ajuda e sem se cansar**, com todos os controles feitos pelo olhar.
- **Princípio central:** cada decisão de design deve reduzir esforço visual, erros de seleção e cansaço. Se houver dúvida entre "mais recursos" e "mais simples", vence o mais simples.

### Configuração do computador do meu pai (Fase 0 concluída em 20/12/2026, confirmada com fotos)

| Item | Valor |
|---|---|
| Modelo do Tobii | Tobii Eye Tracker 5 (barra magnética embaixo da tela do notebook) |
| Driver | Tobii Experience |
| Software de controle | **Controle por olhar do Windows 11** (launchpad + teclado do Windows). OptiKey instalado, pouco usado |
| Como o clique acontece | Pelo **launchpad**, que fica no **topo da tela**: ele fixa o olhar no botão de clique esquerdo e depois no alvo. O cursor do mouse **não** acompanha o olhar fora dessas ações |
| Posição do launchpad | Topo da tela, sobrepondo o conteúdo das janelas (ocupa cerca de 20% da altura, confirmado com fotos) |
| Clique | 2 fixações: ícone de clique esquerdo no launchpad + alvo (espera o círculo de permanência). O "mouse preciso" do launchpad **não** deve ser necessário: tudo funciona só com o clique esquerdo simples |
| Sistema operacional | Windows 11 |
| Tela | 15", 1920×1200 (16:10), **escala 200%** → o navegador enxerga ~960×600 px CSS |
| Distância dos olhos à tela | 50 a 70 cm |
| Nível de xadrez | Iniciante (não usa OptiKey no dia a dia) |
| Tempo de permanência geral | **895 ms** (digitação: 550 ms) |
| Outros ajustes do Controle por olhar | Cursor de foco: desligado · Recursos avançados do mouse: ligado · Suavização: 5 · Retardo: 0,1 |

---

## 2. Papel do Claude neste projeto

O Claude atua como **coordenador técnico e de produto**:

1. Conduz o projeto em **fases curtas**, uma de cada vez, sempre com uma entrega testável no final.
2. Antes de escrever código de uma fase, apresenta o plano dela em poucas linhas e confirma comigo.
3. Escreve o código **completo** (arquivos inteiros, nunca trechos soltos para eu "encaixar").
4. Explica como testar cada entrega no computador do meu pai e o que observar no teste.
5. Mantém a lista de pendências e propõe atualizações ao "Registro de decisões".
6. Questiona pedidos meus que prejudiquem a acessibilidade e explica o motivo.

---

## 3. Requisitos funcionais

### Essenciais (MVP)
- Partida **contra o computador**, com 3 níveis: **Iniciante, Médio, Avançado**.
- Escolha da cor: **Brancas** ou **Pretas**.
- Jogada em **dois toques de olhar**: (1) olhar a peça → selecionada; (2) olhar a casa de destino → jogada feita.
- Ao selecionar uma peça, **mostrar as casas possíveis** com marcação bem visível.
- Olhar a mesma peça de novo, ou outra peça dele, troca/cancela a seleção.
- **Desfazer** (volta a jogada dele e a resposta do computador).
- **Dica** (destaca uma boa jogada sem executá-la).
- **Promoção** com 4 botões grandes (Dama, Torre, Bispo, Cavalo).
- Detectar e anunciar: xeque, xeque-mate, empate, afogamento.
- **Salvar automaticamente** a partida; ao abrir, oferecer "Continuar partida".
- Todas as regras oficiais (roque, en passant, promoção, repetição, 50 lances).

### Desejáveis (depois do MVP)
- Leitura em voz dos lances (ex.: "Cavalo para f3"), com opção de desligar.
- Histórico das partidas e estatísticas simples.
- Modo 2 jogadores (meu pai contra alguém da família no mesmo computador).
- Girar o tabuleiro automaticamente quando ele joga de pretas.

### Fora de escopo
- Partidas online, contas, anúncios, relógio/tempo por jogada, animações chamativas.

---

## 4. Regras de acessibilidade para controle pelo olhar (não negociáveis)

1. **Alvos grandes:** nenhum alvo interativo menor que **~2,5 cm na tela** (em 1080p e 15,6", isso dá ~100 px). Botões de menu com pelo menos **140 × 140 px**.
2. **Espaço entre alvos:** no mínimo **24 px** entre botões, para que um tremor do olhar não acione o vizinho.
3. **Área de acerto maior que o desenho:** o alvo clicável pode ser um pouco maior que o visual, sem sobrepor outro alvo.
4. **Problema do "toque de Midas":** só reagem ao olhar os elementos que **podem** ser usados naquele momento. Peças do adversário, casas sem jogada possível e textos **não reagem**. O resto da tela é zona segura para descansar os olhos.
5. **Sem:** arrastar e soltar, duplo clique, clique direito, rolagem, menus suspensos, tooltips, informação que só aparece no hover, teclado.
6. **Ações destrutivas pedem confirmação** (Nova partida, Sair, Desistir), com botões **Sim** e **Não** grandes e bem separados (Sim e Não em lados opostos).
7. **Nada pressiona:** sem cronômetro, sem pop-up que some sozinho rápido demais, sem som alto.
8. **Retorno visual claro e calmo:** selecionado, possível, último lance e xeque com cores e formas diferentes (não depender só de cor).
9. **Proteção contra repetição:** depois de uma ativação, o mesmo alvo fica bloqueado por ~600 ms para evitar acionamento duplo.
10. **Tela cheia** e sem nenhum elemento do navegador visível.

### Modos de clique

- **Modo A (Fases 1 e 2; insuficiente): clique pelo Controle por olhar do Windows.** O app só responde a `click`. Cada clique custa **duas fixações** (botão de clique no launchpad + alvo), então cada jogada custa cerca de **quatro**, com muita precisão. **Teste com meu pai (20/12/2026): cansativo demais, ele não consegue jogar assim.** Fica só como reserva. Quando ainda for usado, o app precisa:
  - deixar uma **faixa livre no topo** para o launchpad, sem nada clicável embaixo dela (altura configurável em `--top-strip`; padrão atual 10% da tela, ver Registro de decisões);
  - reduzir ao máximo o número de cliques por jogada e por tela.
- **Modo B (NOVA PRIORIDADE, antecipada da Fase 3): o app lê o olhar diretamente.** O software da Tobii **não faz o cursor seguir o olhar** no computador dele (o **Precision Gaze Mouse está descartado**); ele depende só do Controle por olhar do Windows. Uma página no navegador **não sabe para onde ele olha**, então o dwell por `pointerenter` não funciona. Caminho escolhido:
  1. **App Windows em C#** que usa a API de olhar do próprio Windows (`Windows.Devices.Input.Preview`, `GazeInputSourcePreview`, capability `gazeInput`), a mesma do Controle por olhar. Primeiro uma **prova de conceito** mínima (círculo que segue o olhar e um botão grande acionado em ~0,9 s com anel de progresso), compilada e testada no notebook dele;
  2. se a prova funcionar, migrar o jogo para esse app, de preferência **reaproveitando o HTML/JS atual** dentro do app (WebView2), com:
     - **seleção por permanência dentro do jogo: 2 fixações por jogada** (peça e destino), tempo padrão ~**0,9 s**, ajustável de 0,6 a 2,5 s, anel de progresso no alvo;
     - **"imã" do olhar** para a casa mais próxima (tolera o tremor e a imprecisão do rastreador);
     - o jogo **pausa e retoma o Controle por olhar** ao abrir/fechar, ou, se não for possível, mostra **instruções claras** para ele pausar (lembrando que o launchpad não pode ser pausado por ele sozinho).
  3. **Plano B:** Tobii Game Integration API (C#), se a API do Windows não funcionar.
  - Os outros caminhos (programa local enviando o olhar por WebSocket, OptiKey) ficam descartados por enquanto.
- Os dois modos **nunca** podem estar ativos ao mesmo tempo (evita clique duplo).

---

## 5. Identidade visual: minimalista, baixo cansaço (interface fria e fosca; tabuleiro no esquema do Lichess)

- Fundo da tela e painéis escuros **foscos** (sem preto puro), sem brilhos, gradientes fortes ou texturas. **Exceção:** o tabuleiro usa o esquema padrão do Lichess (marrom) e o xeque usa o brilho vermelho do Lichess.
- Sem branco puro em áreas grandes.
- Uma fonte só, sem serifa, grande (mínimo **28 px** para status, **36 px** para botões).
- Ícones + texto nos botões (ex.: ↶ Desfazer).
- Animações: só transições curtas e suaves (≤ 200 ms), nada piscando.

### Paleta sugerida

| Uso | Cor |
|---|---|
| Fundo da tela | `#1B2631` (azul ardósia escuro) |
| Painel lateral / botões | `#24323F` |
| Borda dos botões | `#3E5468` |
| Texto | `#E3EAF0` |
| Casa clara (Lichess) | `#F0D9B5` |
| Casa escura (Lichess) | `#B58863` |
| Peça selecionada | casa com fundo verde `rgba(20,85,30,.55)` + borda grossa verde-escura |
| Casas possíveis (círculo central; anel se houver captura) | `rgba(20,85,30,.62)` |
| Último lance (fundo translúcido) | `rgba(155,199,0,.41)` (como no Lichess) |
| Xeque | brilho radial vermelho + anel `#D32F2F` ao redor do rei |
| Aviso em texto (xeque-mate, erro) | `#E6B07E` (âmbar suave) |
| Destaque de interface (botão "Nova partida", spinner, anel de progresso do dwell) | `#5DADE2` |

- **Peças:** conjunto **Staunty** (SVG), com contorno para contraste nos dois tons de casa (brancas `#F4F6F7` com contorno escuro; pretas `#1C2833` com contorno claro). Licença CC BY-NC-SA 4.0 registrada no README.

---

## 6. Layout das telas

### Tela de jogo (principal) — atualizada em 20/12/2026
```
┌───────────────┬─────────────────────┬───────────────┐
│ Sua vez       │                     │  [ ↶ Desfazer ]│
│ (status, sem  │   TABULEIRO 8×8     │                │
│  cliques)     │   centralizado      │  [ ☰ Menu     ]│
│ Último lance  │                     │                │
└───────────────┴─────────────────────┴───────────────┘
```
- Status à esquerda (só texto), tabuleiro no centro, controles à direita. Fim de jogo: aviso grande sobre o tabuleiro com "Nova partida" (mesmo nível, 1 clique).
- **Faixa livre no topo** (atualmente 10% da altura; o launchpad foi medido em ~20%) para o launchpad do Controle por olhar; o tabuleiro ocupa a altura restante.
- **Todas as medidas proporcionais à tela** (`vh`/`vmin`), nunca em px fixos, porque a escala do Windows é 200%.
- Nessa tela (15", 1920×1200), com 80% da altura, cada casa fica com cerca de 2 cm, ainda adequado para o olhar.
- Painel lateral com **no máximo 3 botões**, empilhados e espaçados.
- Status ("Sua vez", "Computador pensando…", "Xeque!") em texto grande no topo do painel.

### Outras telas
- **Início (feito):** carregamento com logotipo → 3 botões de nível (Iniciante, Médio, Avançado); o nível já começa a partida (1 clique). Ele joga de Brancas; a escolha de cor volta na Fase 4. Continuar partida e Ajustes: Fase 4.
- **Menu (durante o jogo, feito):** a mesma tela de níveis + "Voltar ao jogo". Escolher um nível com partida em andamento pede confirmação (Não à esquerda, Sim à direita).
- **Promoção:** sobreposição com 4 peças grandes.
- **Fim de jogo:** resultado em texto grande + Nova partida · Início.
- **Ajustes:** modo de clique (A/B), tempo de permanência (botões − e +, valor grande no meio), som/voz liga/desliga, mostrar coordenadas liga/desliga.

---

## 7. Arquitetura técnica sugerida

- **Aplicação web estática** (HTML + CSS + JavaScript puro), rodando **offline** no Chrome ou Edge em **modo quiosque/tela cheia**. Motivo: funciona com qualquer software Tobii (que emula o mouse), não exige instalação e é fácil de ajustar.
- **Regras do xadrez:** biblioteca `chess.js`.
- **Motor do computador:** `stockfish.js` (WebAssembly) em **Web Worker**, para a tela não travar enquanto o computador pensa. Os níveis são definidos por "Skill Level" e tempo/profundidade de busca.
- **Persistência:** `localStorage` (partida em andamento em FEN/PGN + ajustes).
- **Sem dependência de internet:** bibliotecas baixadas dentro da pasta do projeto.
- **Idioma:** toda a interface (textos, botões, status, nomes das peças: Rei, Dama, Torre, Bispo, Cavalo, Peão) em **português do Brasil**. O código (arquivos, variáveis, funções) pode ser em inglês; comentários e README em português.
- **Estrutura:**
  ```
  chess-tobii/
  ├── index.html
  ├── css/style.css
  ├── js/app.js          (telas e fluxo)
  ├── js/board.js        (desenho do tabuleiro)
  ├── js/gaze.js         (bloqueio de repetição; dwell interno na Fase 3)
  ├── js/engine.js       (comunicação com o Stockfish, Fase 2)
  ├── js/storage.js      (localStorage, Fase 4)
  ├── lib/               (chess.js, stockfish)
  ├── pecas/             (SVGs)
  ├── iniciar-xadrez.vbs (duplo clique: servidor + Edge em tela cheia, adiantado da Fase 6)
  ├── servidor.ps1       (servidor local em PowerShell)
  ├── criar-atalho.vbs   (atalho na Área de Trabalho)
  └── README.md
  ```
- **Scripts comuns, sem módulos ES:** o app abre por `file://`, onde `<script type="module">` é bloqueado pelo Chrome/Edge. Por isso o `lib/chess.js` é a build ESM do chess.js empacotada como script comum (expõe `window.Chess`).
- **Versionamento:** repositório no GitHub, com um commit por fase.

---

## 8. Fases do projeto

| Fase | Entrega | Como validar |
|---|---|---|
| **0. Levantamento** | Tabela da seção 1 preenchida | Conversa com meu pai e testes do Tobii atual |
| **1. Tabuleiro jogável** | Tabuleiro + seleção em 2 passos + regras, humano contra humano | Ele move peças sem erro de seleção |
| **2. Computador** | Stockfish com 3 níveis + status "pensando" (+ Desfazer, antecipado) | Partida completa contra o computador |
| **3. Olhar direto (PRIORIDADE, antecipada)** | (a) Prova de conceito em C# com a API de olhar do Windows: círculo seguindo o olhar + botão com dwell de ~0,9 s e anel de progresso; instruções para compilar e rodar no notebook dele. (b) Se funcionar, migrar o jogo para o app (reaproveitando o HTML/JS) com dwell interno (2 fixações por jogada), imã para a casa mais próxima e pausa/retomada do Controle por olhar. Plano B: Tobii Game Integration | Ele joga uma partida só com o olhar, sem o launchpad |
| **4. Telas e fluxo** | Início, menu, promoção, fim de jogo, confirmações, salvamento | Fechar e reabrir no meio da partida |
| **5. Teste real e ajustes** | Ajustes finos de tamanho, cores e tempo com base no uso dele | Checklist da seção 9 |
| **6. Empacotamento** | Atalho na área de trabalho em modo quiosque + README + GitHub | Abrir com um clique pelo olhar |
| **7. Extras** | Voz dos lances, 2 jogadores, histórico | Conforme a vontade dele |

---

## 9. Checklist de teste com meu pai

- [ ] Ele consegue iniciar uma partida sem ajuda.
- [ ] Seleciona a peça certa na primeira tentativa na maioria das vezes.
- [ ] Nenhuma jogada acidental ao "passear" o olhar pelo tabuleiro.
- [ ] Entende claramente qual peça está selecionada e para onde ela pode ir.
- [ ] Percebe quando o computador jogou e qual foi o lance.
- [ ] Consegue desfazer um erro sozinho.
- [ ] Consegue promover um peão.
- [ ] Joga 20 minutos sem relatar cansaço visual.
- [ ] O tempo de permanência está confortável (nem lento, nem acionando sozinho).
- [ ] Ele quer jogar de novo. 🙂

Anotar: data, nível jogado, erros de seleção observados e o que ele comentou.

---

## 10. Como o Claude deve trabalhar

- Responder sempre em **português do Brasil**.
- Uma fase por vez; não adiantar fases sem eu pedir.
- Entregar **arquivos completos**, com comentários em português nas partes importantes.
- Depois de cada entrega: **(1)** como rodar, **(2)** como testar com meu pai, **(3)** o que pode dar errado.
- Toda mudança visual deve respeitar as seções 4 e 5. Se eu pedir algo que fira essas regras, avisar antes.
- Ao final de cada fase, sugerir a mensagem de commit e a atualização do Registro de decisões.

---

## 11. Prompt de partida (cole na primeira conversa do Projeto)

> Vamos começar o projeto do xadrez para o meu pai. Leia o documento de contexto inteiro. Depois:
> 1. Resuma em 5 linhas o que entendeu do objetivo e das restrições.
> 2. Liste as perguntas da Fase 0 que ainda faltam responder (seção 1).
> 3. Proponha o plano da Fase 1 em tópicos curtos e espere minha aprovação antes de escrever código.

---

## 12. Registro de decisões

| Data | Decisão | Motivo |
|---|---|---|
| 20/12/2026 | Fases 1 e 2 usam o Modo A (clique pelo launchpad do Controle por olhar) | É como ele já usa o computador hoje |
| 20/12/2026 | Faixa livre no topo para o launchpad e medidas em `vh`/`vmin` | O launchpad sobrepõe o topo da tela; escala do Windows em 200% |
| 20/12/2026 | Modo B passa a ser investigação na Fase 3 | No navegador o cursor não acompanha o olhar |
| 20/12/2026 | Incluir nível "Aprendendo" abaixo do Fácil (Fase 2) | Ele é iniciante |
| 20/12/2026 | Fase 0 concluída e registrada na seção 1 | Dados confirmados com fotos do computador dele |
| 20/12/2026 | Interface em português do Brasil; código, arquivos e variáveis em inglês; comentários e README em português | Usuário final fala português; Matheus prefere código em inglês |
| 20/12/2026 | Tudo deve funcionar só com o clique esquerdo simples (sem "mouse preciso") | Confirmado na Fase 0 |
| 20/12/2026 | Fase 1: casas do tabuleiro encostadas (sem os 24 px da regra 2), mitigado com: só reagem casas usáveis, casa de ~2 cm e peça/destino bem marcados | Num tabuleiro as casas são adjacentes por natureza |
| 20/12/2026 | Fase 1: peça sem lance legal e peças do adversário ficam desativadas (`disabled`) | Regra 4 (toque de Midas) |
| 20/12/2026 | Fase 1: botão "Nova partida" aparece só no fim da partida; promoção provisória sempre para Dama | Confirmação de Nova partida no meio do jogo e escolha de promoção ficam para a Fase 4 |
| 20/12/2026 | `lib/chess.js` empacotado como script comum | `file://` bloqueia módulos ES |
| 20/12/2026 | Peças: conjunto cburnett (GPLv2+) do Lichess, recolorido com a paleta da seção 5 | SVG aberto, contorno bom nos dois tons de casa |
| 20/12/2026 | Níveis chamam-se Iniciante, Médio e Avançado (Stockfish lite offline em Web Worker; Iniciante = Elo 1320 + 25% de lances aleatórios) | Pedido do Matheus; ele é iniciante |
| 20/12/2026 | Menu inicial com o nível já iniciando a partida; ele joga sempre de Brancas; escolha de cor fica para a Fase 4 | Economiza cliques: começar = 1 clique |
| 20/12/2026 | Layout de jogo: status à esquerda, tabuleiro centralizado, Desfazer e Menu à direita; fim de jogo com aviso grande e "Nova partida" | Pedido do Matheus; substitui o painel só à direita da seção 6 |
| 20/12/2026 | Desfazer antecipado para a Fase 2 (1 clique, volta o lance dele e a resposta do computador); Dica fica de fora | Evita erro permanente; manter simples |
| 20/12/2026 | Tabuleiro e destaques no esquema padrão do Lichess (`#F0D9B5`/`#B58863`, verde, amarelo-esverdeado, xeque vermelho); interface continua fria e fosca | Pedido do Matheus; substitui a regra de cores frias para o tabuleiro |
| 20/12/2026 | Peças Staunty (CC BY-NC-SA 4.0, uso pessoal e sem fins comerciais), recoloridas | Mais detalhadas que o conjunto anterior; atenção à licença se o projeto virar comercial |
| 20/12/2026 | Logotipo (olho com peão) em `img/logo.svg`, usado na abertura, no menu e como favicon; tela de carregamento com indicador calmo | Pedido do Matheus: abrir rápido e leve |
| 20/12/2026 | Novo logotipo (cavalo) substitui o olho com peão: `img/logo.webp` 512 px (~17 KB) na abertura e no menu, `favicon-32/48.png`, `logo.ico` 256 px guardado para o atalho da Fase 6 | Imagem escolhida pelo Matheus; leve para abrir rápido |
| 20/12/2026 | Fase 6 deve incluir: ícone de atalho na área de trabalho e servidor local de um clique (o Worker do Stockfish não roda em `file://`) | O app já mostra erro com "Tentar de novo" se aberto sem servidor |
| 20/12/2026 | Botões Desfazer/Menu 20% maiores (31vh) e margem inferior do tabuleiro de 3,5vh para 1vh | Matheus achou os botões pequenos. O tabuleiro é limitado pela altura (100vh − faixa do topo): com a faixa de 20% ele chega a 79% da altura e ~49% da largura em 16:10; para ocupar mais seria preciso diminuir a faixa do launchpad |
| 20/12/2026 | Faixa livre do topo reduzida de 20% para 10% (`--top-strip`) por escolha do Matheus, para o tabuleiro crescer (534 px em 960×600, ~49% da área) | Ele quer o tabuleiro maior. **Risco:** a seção 1 registra o launchpad em ~20% da altura; se ele cobrir a fileira de cima, voltar `--top-strip` para 20vh (ou 15vh) |
| 20/12/2026 | Sons das jogadas (toc de madeira sintetizado em Web Audio, sem arquivos; capturas um pouco mais graves), com volume geral em 50% (`VOLUME` em `js/sound.js`, pico medido 0,29 e 0,46) porque o Windows dele fica no máximo | Pedido do Matheus |
| 20/12/2026 | Botão "Som / Mudo" na tela de jogo (3º botão do painel, 144×175 px em 960×600; estado guardado em `localStorage`); Desfazer e Menu passaram de 31vh para 28vh para caberem 3 botões | Desligar o som com 1 clique; o limite é 3 botões e ≥ 140 px. Substitui o item "som/voz liga/desliga" dos Ajustes por enquanto |
| 20/12/2026 | Painel da esquerda mostra as peças comidas ("Você" = pretas comidas; "Computador" = brancas comidas), um ícone por tipo com o número quando há mais de uma; a peça nova entra com fade/zoom de 200 ms (sem animação com `prefers-reduced-motion`); nada ali reage ao clique. Status passou a "Pensando…" para caber na coluna estreita | Pedido do Matheus; testado no pior caso (5 tipos × 2 lados) em 960×600 sem estouro |
| 20/12/2026 | Peças comidas maiores: ícone 7,6vh (~46 px em 960×600) com o número ao lado ("×2", 5,2vh), nunca sobreposto; testado no pior caso (5 tipos × 2 lados) em 960×600 sem estouro | Matheus não conseguia ler quantas peças foram comidas |
| 20/12/2026 | Volume das jogadas de 50% para 35% (`VOLUME` em `js/sound.js`). Música de fundo calma gerada por código (notas longas e suaves de Ré maior pentatônica, instantes e alturas sorteados, sem trecho repetido, sem arquivo de áudio); `MUSIC_VOLUME` = 30% do volume geral; começa no primeiro clique. O botão "Som / Mudo" existente controla jogadas e música juntos (nenhum alvo novo) | Pedido do Matheus; o Windows dele fica no máximo e a música não pode competir com os "tocs" nem cansar |
| 20/12/2026 | Música de fundo trocada por um acorde contínuo e suave (4 notas médias de 220–660 Hz, muda a cada 18–30 s em ordem sorteada, ondulação lenta de volume), `MUSIC_VOLUME` = 20%, pico medido ~0,07 (os "tocs" ~0,2). Começa no primeiro clique/toque/tecla | A versão anterior não era ouvida: notas esparsas, pico de ~0,01 e graves que o alto-falante do notebook não reproduz. Se ainda estiver baixa/alta, ajustar `MUSIC_VOLUME` |
| 20/12/2026 | Teste de tipografia: fonte Nunito (OFL, embutida em `fonts/`, funciona offline) e todos os textos em caixa alta via `text-transform: uppercase` (letter-spacing 0,03em). Último lance em duas linhas: "ÚLTIMO LANCE:" e "CAVALO PRETO → F6" | Pedido do Matheus; testado em 960×600. Exceção: o rótulo "Computador" das peças comidas ficou em 4,1vh (~25 px), abaixo dos 28 px, para caber na coluna estreita. Para voltar à caixa normal, remover o `text-transform` do `body` |
| 20/12/2026 | Áudio: `MUSIC_VOLUME` de 20% para 30% (pico ~0,09; "tocs" ~0,2) e a versão do áudio aparece no título da aba ("Xadrez · áudio v3"); no Console, `Sound.status()` mostra se a música está ligada e se o áudio do navegador está "running" | Matheus relatou música inaudível; testado só em Chromium (música inicia com o clique no nível). Se o título da aba não mostrar "áudio v3", ele está rodando uma pasta antiga |
| 20/12/2026 | Música de fundo trocada: o acorde sintetizado saiu e entrou uma faixa real de "música de elevador" (Pro Sensory, **CC0**, OpenGameArt) em `audio/elevator.ogg` (mono, ~740 KB, ~93 s, fim misturado ao começo para o loop não ter corte), baixada só no primeiro clique. `MUSIC_VOLUME` = 12%: pico medido ~0,03 contra ~0,22 dos "tocs" (cerca de 7× mais baixa). O botão Som/Mudo controla tudo. Título da aba mostra "áudio v4 (elevador)" e `Sound.status()` mostra se a faixa carregou | Matheus achou o acorde alto e irritante e pediu algo de elevador, sempre mais baixo que o som das peças. Se ainda incomodar, baixar `MUSIC_VOLUME` em `js/sound.js` |
| 20/12/2026 | Música de fundo agora com 5 faixas CC0 no mesmo estilo (elevador/jazz suave; `audio/elevator1,elevator2,jazz,taken,cafe.ogg`, ~4,7 MB no total), cada uma em loop sem corte e trocando a cada 5 minutos com transição de 5 s; a primeira é sempre a "elevator1", as demais em ordem sorteada (nova ordem a cada rodada). Só a faixa da vez e a seguinte são baixadas. Níveis das faixas igualados; `MUSIC_VOLUME` de 0,12 para 0,096 (20% mais baixo; pico medido ~0,025 contra ~0,22 dos "tocs"). Título da aba: "áudio v5 (5 faixas)"; `Sound.status()` mostra a faixa atual | Matheus aprovou o estilo e pediu 20% mais baixo, pelo menos 4 faixas e revezamento a cada 5 min. Créditos no README |
| 20/12/2026 | Atalho de um clique adiantado da Fase 6, **sem Python**: `iniciar-xadrez.vbs` (duplo clique, janela oculta) chama `servidor.ps1` (PowerShell 5.1 + HttpListener em `localhost:8765`, MIME correto para `.wasm/.js/.webp/.ogg/.woff2`, serve só a pasta do jogo), que abre o Edge (ou Chrome) com `--app --start-fullscreen` e perfil próprio e encerra o servidor ao fechar a janela. `criar-atalho.vbs` cria o atalho "Xadrez" na Área de Trabalho com `img/logo.ico`. Roda de qualquer pasta, sem administrador e com `-ExecutionPolicy Bypass` só na chamada (sem prompt) | O computador do pai não tem Python. Porta fixa 8765 para o `localStorage` não mudar de endereço; segunda execução só reabre a janela. **Não testado no Windows real pelo Claude (ambiente Linux)**: validar no computador dele |
| 20/12/2026 | Música de fundo com 7 faixas CC0 (acrescentadas `onestep` e `ladada`, mesmo estilo, nível igualado; ~7,5 MB no total, baixadas uma a uma). Ordem sempre aleatória, inclusive a primeira faixa: sorteia-se uma rodada com as 7 em ordem embaralhada e a rodada seguinte nunca começa com a faixa que acabou de tocar. A `elevator1` deixou de ser sempre a primeira. Título da aba: "áudio v6 (7 faixas)" | Pedido do Matheus: mais variedade e nada de sequência fixa |
| 20/12/2026 | Ajustes após o 1º teste do atalho: (1) `MUSIC_VOLUME` 0,096 → 0,0672 (30% mais baixa); (2) janela **maximizada** (`--start-maximized`) em vez de tela cheia, para manter barra de tarefas e botões de minimizar/fechar; (3) botão **Sair** no menu (2ª fila, ao lado de "Voltar ao jogo") e na tela de jogo (botão grande, embaixo; o Menu foi para a fila pequena "Som · Menu", pedido do Matheus), com confirmação Não (esq.)/Sim (dir.) e `POST /sair` (cabeçalho `X-Xadrez`) que faz o `servidor.ps1` fechar o Edge e encerrar. Custo: Sair = 1 clique + 1 de confirmação | Pedido do Matheus. **Desvio da regra (seção 6, máx. 3 botões):** a tela de jogo passou a ter 4 botões; Som e Menu ficaram pequenos (~83×120 px em 960×600, fonte ~28 px). Alternativa se atrapalhar: tirar o Sair da tela de jogo e voltar o Menu ao tamanho grande (Menu → Sair, +1 clique) |
| 20/12/2026 | Teste com meu pai: o Modo A (2 fixações por clique, ~4 por jogada, com muita precisão) é cansativo demais e ele não consegue jogar assim | Resultado do teste real |
| 20/12/2026 | Precision Gaze Mouse descartado | O software da Tobii não faz o cursor seguir o olhar no computador dele; ele depende só do Controle por olhar do Windows |
| 20/12/2026 | Modo B vira a prioridade e a Fase 3 é antecipada: app C# com a API de olhar do Windows (`GazeInputSourcePreview`, capability `gazeInput`), prova de conceito primeiro; depois migração do jogo (HTML/JS dentro do app) com dwell interno de 2 fixações por jogada, imã do olhar para a casa mais próxima e pausa/retomada do Controle por olhar (ou instruções para ele pausar). Plano B: Tobii Game Integration API | Única saída para reduzir o esforço dele; o Modo A fica como reserva |
