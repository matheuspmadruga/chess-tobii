---
name: interface-controle-por-olhar
description: Use ao criar ou revisar interfaces, jogos ou apps para quem usa rastreador ocular (Tobii, OptiKey, controle por olhar): regras de alvo, dwell, cores e testes.
---

# Interfaces para controle pelo olhar

Aplique estas regras sempre que a interface for usada por alguém que controla o computador com rastreador ocular (Tobii, OptiKey, Controle por Olhar do Windows). O objetivo é reduzir esforço visual, seleções acidentais e cansaço.

## 1. Antes de projetar, confirme
- Modelo do rastreador e software de controle.
- Quem faz o clique: o software do rastreador (dwell externo) ou o próprio app (dwell interno).
- Tamanho/resolução da tela e distância do usuário.
- Tempo de permanência que o usuário já está acostumado a usar.
Se não souber, pergunte ou deixe configurável.

## 2. Alvos
- Nenhum alvo interativo menor que ~2,5 cm na tela (≈100 px em 1080p/15,6"). Botões de menu com pelo menos 140×140 px.
- Espaço mínimo de 24 px entre alvos.
- A área de acerto pode ser um pouco maior que o desenho, mas nunca pode sobrepor outro alvo.
- No máximo 3 a 4 ações visíveis por tela.

## 3. Problema do "toque de Midas"
- Só reage ao olhar o que pode ser usado naquele momento; o resto da tela é zona segura para descanso.
- Ações destrutivas sempre pedem confirmação, com Sim e Não em lados opostos.
- Depois de uma ativação, bloquear o mesmo alvo por ~600 ms.

## 4. Proibido
Arrastar e soltar, duplo clique, clique direito, rolagem, menus suspensos, tooltips, informação só no hover, cronômetros que pressionam, pop-ups que somem rápido, animações piscando, teclado obrigatório.

## 5. Dwell interno (quando o app faz o clique)
- Iniciar o tempo em `pointerenter`, cancelar em `pointerleave`, acionar ao completar.
- Mostrar anel ou barra de progresso preenchendo sobre o alvo.
- Padrão 1,2 s, ajustável de 0,6 s a 2,5 s, com botões − e + grandes.
- Nunca deixar o dwell interno e o clique do rastreador ativos juntos; oferecer a escolha em Ajustes.

## 6. Visual de baixo cansaço
- Fundo escuro fosco em tons frios (azul ardósia), sem preto ou branco puros em áreas grandes.
- Uma fonte sem serifa; status ≥ 28 px, botões ≥ 36 px.
- Estados (selecionado, possível, alerta) diferenciados por cor e forma, não só por cor.
- Tom quente só para alertas, e suave.
- Transições ≤ 200 ms.

## 7. Técnica recomendada
- App web estático, offline, em tela cheia ou modo quiosque (Edge/Chrome), porque funciona com qualquer rastreador que emula o mouse.
- Processamento pesado em Web Worker para a interface não travar.
- Salvar estado e ajustes automaticamente (localStorage).
- Atalho na área de trabalho que abre direto em tela cheia.

## 8. Ao entregar
- Arquivos completos, comentados em português.
- Explicar como rodar, como testar com o usuário e o que observar.
- Revisar a entrega contra as seções 2 a 6 e apontar qualquer violação.

## 9. Checklist de teste com o usuário
- Usa sem ajuda do início ao fim?
- Acerta o alvo na primeira tentativa na maioria das vezes?
- Houve acionamento acidental ao passear o olhar?
- Entende o retorno visual de cada ação?
- Consegue desfazer um erro sozinho?
- Usa 20 minutos sem cansaço visual?
- O tempo de permanência está confortável?
Registrar data, observações e comentários do usuário.
