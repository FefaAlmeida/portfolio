# Handoff do portfólio

## Repositório e estado local

- Diretório de trabalho: `/home/efpatti/Documents/Projects/portfolio`.
- A branch ativa é a `main` local. Na última consulta, ela estava sete commits atrás da referência local de `origin/main`. O pedido é implementar localmente sobre a `main` atual.
- A versão de referência da `dev` está no commit `35b1d9c` (`Refine portfolio storytelling and section transitions`). O usuário pediu que as mudanças anteriores da `dev` fossem commitadas em inglês antes da troca para a `main`.
- Ferramentas e tecnologias, Educação e idiomas, os dois links da navbar e o encaixe de rolagem dessas duas seções já foram aplicados na `main`, na árvore de trabalho. Foram verificados no Chromium em desktop e celular, incluindo mouse, teclado, toque e rótulos em inglês.
- A implementação da nova sequência foi interrompida logo após copiar `connection-story.jsx` e `magnifier-particles.jsx` da `dev` para a árvore de trabalho. Esses dois arquivos são mudanças parciais desta etapa. O primeiro já importa `storyRevealTiming`, export ainda ausente no `typewritten-text.jsx` local. Completar essa integração é necessário para voltar a compilar.
- As mudanças estão sem commit. Começar com `git status --short --branch` e comparar arquivos seletivamente com `git diff HEAD dev -- <caminho>`. A árvore tem trabalho local que faz parte do resultado.

## Resultado pedido

O usuário escolheu partes específicas de cada branch. A sequência pública deve ser **Hero → retrato → cérebro → engrenagem com o convite de projetos → grade dos projetos**.

1. Usar a Hero e o comportamento da `dev` para a passagem da Hero ao Sobre e para o avanço travado pelas primeiras cenas do Sobre. As primeiras legendas são “A minha ambição de entender o mundo e seus porquês me leva a questionar profundamente cada cenário que encontro.” e “Ao observar as partes, procuro entender o que as conecta, o que está por trás de cada situação e quais consequências cada caminho pode trazer.”
2. Na última cena, reproduzir a apresentação da `main` mostrada na Imagem 1. A legenda “É desse processo que surgem as conexões que me ajudam a pensar em soluções.” fica à esquerda da engrenagem no desktop. Preservar a ilustração, as palavras destacadas, o círculo em “soluções” e a seta rosa. A seta aponta para o convite abaixo, na mesma tela.
3. Preservar o convite e a tipografia da `main`, com a escrita animada, o destaque nas palavras e o convite final em itálico. O título acessível é “Projetos de tecnologia”. O texto é “Uso a tecnologia para dar forma a essas ideias, pensando em quem vai usar o que construo e no porquê de cada escolha.” seguido de “Confira alguns dos projetos que desenvolvi durante o curso no SENAI:”. A escolha de conteúdo e traduções continua usando o perfil publicado com os padrões existentes.
4. O gesto seguinte entra na grade das Imagens 2 e 3 com a transição travada da `dev`. São a mesma referência de grade, com Wisen, Lector Hub, Luminar e Snack Point. Os quatro cards devem ficar inteiros num painel, sem precisar rolar para ver a segunda linha no tamanho da captura. No desktop, manter a grade 2×2 e os elementos dos cards da `main`. No celular, compactar o layout para caber quando possível. Em altura muito baixa ou com zoom, permitir rolar dentro do painel para preservar a legibilidade.
5. A grade é o destino de `#projetos`, do link Projetos na navbar e do botão “Conheça meus projetos” da Hero. O visitante pode acessar a grade pulando o convite. Ao rolar para cima a partir do topo da grade, o destino é a última cena do Sobre.
6. Manter o encaixe de Ferramentas e Educação e os links da navbar já aplicados. As demais áreas continuam com a rolagem da `main`. O resultado fica na `main` local, sem commit ou push.

As capturas originais ainda estavam disponíveis nestes caminhos temporários ao escrever este arquivo:

- [Imagem 1, engrenagem com seta e convite](/tmp/codex-clipboard-on1e02.png)
- [Imagem 2, grade de projetos](/tmp/codex-clipboard-0pSsMC.png)
- [Imagem 3, a mesma grade como painel travado](/tmp/codex-clipboard-zHFWNh.png)

## Implementação

- A marcação da Hero e os textos padrão da Hero e Sobre já coincidem nas duas branches. Portar apenas os estilos da `dev` que dão altura de painel à Hero e ao Sobre, posicionam a área sticky abaixo da navbar e animam a saída da Hero. Usar o estilo global da `main` como base. Em `typewritten-text.jsx`, adicionar `storyRevealTiming` como na `dev` e preservar a opção `revealOnce` usada pela Educação na árvore local.
- Reusar a captura de roda, toque e teclado de `connection-story.jsx` da `dev` para os passos dentro do Sobre. Integrar a cena final com o convite dentro do mesmo quadro sticky. Extrair a apresentação do convite de `projects/index.jsx` para um componente reutilizável e renderizá-lo no último slide público. Manter a apresentação atual de Projetos no preview administrativo. Se o Sobre vier sem parágrafos, exibir o convite com a grade como fallback. Se faltar o convite, renderizar a cena e a grade normalmente.
- Adaptar `projects-arrow.jsx` para mirar o convite dentro do slide final, calculando a origem e o destino em relação à história. O desenho sai do círculo em “soluções” e termina antes do convite. No encaixe final, ele deve ficar visível sem depender de a área sticky já ter saído da tela. Preservar a geometria e a animação da `main`, além do tratamento de tela estreita e movimento reduzido.
- Manter os cards da `main`, com as capas, ordem publicada, descrições, tecnologias, estilos de hover e foco e modal de detalhes. No painel público, compactar altura das capas, espaçamentos e layout a partir da altura disponível abaixo da navbar. Preservar o comportamento dos cards do admin. Se o conteúdo publicado tiver mais de quatro projetos, deixar os adicionais acessíveis por rolagem dentro da seção. Manter os avisos de carregamento e indisponibilidade acessíveis quando aplicáveis.
- Desvincular a revelação dos cards públicos da conclusão da escrita do convite, pois ele passa a ocupar outra tela. Reusar `useSectionReveal` para que os cards apareçam ao entrar no painel, inclusive por âncora, e preservar a revelação atual na prévia administrativa. Manter o modal navegável por teclado e com a própria rolagem.
- Estender o controlador local `frontend/src/components/portfolio/panel-scroll.jsx` para incluir as fronteiras da Hero, do Sobre e do painel de Projetos, além de Ferramentas e Educação. O controlador já tem transição animada de 480 ms, agrupamento de eventos de roda e tratamento de toque e teclado. A Hero começa em `scrollY = 0`. A captura interna do Sobre tem prioridade entre os seus slides. Nas fronteiras, avançar ou voltar uma tela por gesto, sem competir com a captura do Sobre durante a transição ou quando há menu ou modal aberto. Resolver as seções aninhadas de Projetos considerando a renderização assíncrona de `PortfolioLists`. Aplicar o encaixe só aos trechos definidos.

## Critérios de aceitação

- Em desktop, testar nas dimensões aproximadas da referência (1912×905) e também em 1440×900. A rolagem da Hero entra na primeira cena do Sobre com a animação da `dev`. Um gesto por vez percorre as cenas, e o gesto reverso faz o caminho correspondente.
- Confirmar que a última tela mostra juntos a legenda, a engrenagem, a seta e o convite. O gesto seguinte mostra os quatro cards inteiros abaixo da navbar. Não deve ser preciso rolar até a segunda linha no desktop de referência.
- Testar link da navbar, botão da Hero e acesso direto a `/#projetos` e `/en#projetos`. A grade deve aparecer sem aguardar a animação do convite. Conferir o modal dos cards, o foco e a volta ao painel.
- No celular, verificar toque, menu, ordem dos cards, ausência de overflow horizontal e acesso ao conteúdo num painel estreito ou com zoom. Verificar teclado e `prefers-reduced-motion` em ambos os idiomas.
- Adaptar os testes existentes em `frontend/tests/projects-layout.spec.js`, que atualmente localizam o convite dentro de `#projetos`. Usar os cenários de transição da `dev` em `frontend/tests/landing-v3.spec.js` como referência, além de verificar que Ferramentas e Educação continuam encaixando. Rodar Biome a partir de `frontend` e `git diff --check`.

## Retomada

Há um `frontend/AGENTS.md` que orienta consultar a documentação da versão local do Next antes de editar. Na sessão anterior, o frontend local respondia em `http://localhost:3184`. Conferir as portas e processos disponíveis na nova sessão. Se o Playwright procurar uma revisão de Chromium que não está instalada, verificar o cache em `~/.cache/ms-playwright`. O navegador já instalado foi usado via `executablePath` para a verificação anterior.

Se o usuário pedir “mostra a imagem”, executar `/home/efpatti/.local/bin/codex-show-image /caminho/absoluto/imagem.png` para exibir no Kitty.
