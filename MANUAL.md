# Manual — V-Space

> Escrito para a Vetorial Tech. Não contém segredos: só diz ONDE ficam. Visão de todos os apps: Manual da Vetorial Tech (Drive).

Tela inicial (launcher) para Android, com widgets reais de outros apps.

## Onde fica cada coisa
- `app/src/`: interface (`telas/Externos.tsx` desenha o widget real por cima). `nativo/src/`: `VSpacePlugin.java`, `WidgetsPlugin.java`, `MainActivity.java` (margem entre as barras do Android).
- Pede `QUERY_ALL_PACKAGES` de propósito. Só se testa no aparelho.

## Padrão da suíte (vale para este app)
- `novidades.ts` / `Novidades.kt`: tela "O que há de novo"; `apresentacao.ts`: tour e termos (`VERSAO_DOS_TERMOS`).
- `teste/` (lógica) e `teste/seguranca.test.mjs` (segurança; se falha, a publicação para); `teste-visual/` (7 tamanhos).
- `FeedbackDoApp`: "Enviar feedback / Reportar erro" abre a página do servidor.
- Atualização por dentro: o app pergunta ao servidor `/atualizacao`, que olha as publicações (tags) deste repositório.
- A chave de assinatura dos APKs não está aqui: o fluxo pede ao servidor (`REPOS_PERMITIDOS`).


## Como voltar atrás se algo quebrar
- No GitHub: aba **Actions** mostra o fluxo vermelho; **Code › Commits** mostra o commit culpado; abra o commit e toque em **⋯ › Revert** (cria um commit novo que desfaz o anterior).
- O número da versão sempre sobe: a versão boa volta como número novo, nunca se republica um número antigo.
- Banco de dados e dados dos usuários não voltam com o código (migrações só andam para frente).

## Movimentações importantes
Uma linha por mudança que valha lembrar (a mais nova em cima). O Painel Dev também mostra os últimos commits automaticamente.

| Data | O que mudou | Onde |
| --- | --- | --- |
| 2026-12-21 | Estúdio/Configurações reorganizados por assunto: 5 seções e 27 partes (eram 6/38), cada parte compondo os painéis internos do mesmo assunto com subtítulo (`SECOES`/`paineis`/`ROTULOS_PAINEL` em `Estudio.tsx`), destinos antigos valendo como apelidos (`APELIDOS`/`resolverDestino`) para busca/Orbit/menus caírem na parte nova, Visão geral das Configurações com cartões, seleção óbvia e duplicados removidos (relógio/selos/player/dicas num lugar só; seletor de rótulos do trilho restaurado) | `app/src/telas/Estudio.tsx`, `app/src/busca.ts`, `index.css`, `app/teste-visual/config.mjs` |
| 2026-12-21 | Segurar widget sem pular (caixinha Editar/OK ancorada perto do widget, sem espaçador no fluxo nem rolagem automática; Editar abre o menu com prévia viva), segurar o relógio abre o editor dele (modelo/fonte/cores/tamanho/segundos/24 h/data em `visual`, prévia viva; vale categorias, topo e minimalista) e botão Adicionar arredondado no padrão Vetorial | `app/src/telas/Widgets.tsx`, `app/src/telas/Relogio.tsx`, `app/src/telas/Inicio.tsx`, `app/src/App.tsx`, `index.css`, `app/teste-visual/config.mjs` |
| 2026-12-21 | Ilha única e sem Marvin (pedido do Toni): saiu a integração com o Marvin da ilha (botão no painel, segurar para falar, métodos no plugin — o Marvin em si não muda); a ilha por cima dos outros apps virou a MESMA da tela inicial (olhinhos, player de traço sem emoji/círculo, tamanhos, painel ao tocar, gestos), com o desenho numa fonte só (`ILHA_DESENHO` em `app/src/ilha.ts` → variáveis `--ilha-*` no CSS e constantes `ILHA_*` no Java; `app/teste/ilha.test.mjs` quebra se um lado divergir). Forma/carinha/barra preta do Estúdio chegam à flutuante por `configurarIlha` | `app/src/ilha.ts`, `app/src/telas/Ilha.tsx`, `index.css`, `app/src/motor.ts`, `app/src/demo.ts`, `app/src/App.tsx`, `app/src/apresentacao.ts`, `nativo/src/IlhaFlutuante.java`, `nativo/src/VSpacePlugin.java`, `app/teste/ilha.test.mjs`, `app/teste-visual/config.mjs` |
| 2026-12-19 | Modelos de movimento do trilho de categorias (`trilhoMovimento`, padrão Onda): Salto (círculo elevado com entalhe via máscara, indicador viajante com o ícone, acompanha o dedo) e Pílula deslizante, além da Onda atual; escolha com miniaturas em Estúdio › Configurações › Geral; vale lateral e inferior, respeita movimento reduzido | `app/src/dados.ts`, `telas/Inicio.tsx`, `telas/Estudio.tsx`, `busca.ts`, `index.css` |
| 2026-12-19 | Lupinha fixa embaixo na barra lateral (sempre visível, fora da rolagem do trilho; na barra de baixo segue no trilho) e segurar um aplicativo na pesquisa abre as opções dele (favoritos, mover para categoria/pasta, tela inicial, dock, ocultar, desinstalar — mesmo menu da gaveta, origem "gaveta"), inclusive nos recentes e no melhor resultado | `app/src/telas/Inicio.tsx`, `app/src/telas/Busca.tsx`, `app/src/App.tsx`, `index.css`, `app/teste-visual/config.mjs` |
| 2026-12-19 | Ajuste da ilha interligada (pedido do Toni): a ilha NÃO vira Marvin — continua preta, minimalista, olhinhos se movimentando, sem luz dourada em volta e sem "Marvin" escrito; sem ícone ao lado dos olhinhos (Toni não gostou do símbolozinho em 2026-12-19; sinalização pensamos depois). Toque abre a ilha normal; dentro dela o botãozinho do Marvin cresce ao abrir e clicar abre o Marvin; segurar ~800ms abre já falando (progresso discreto em branco, arrastar cancela). Segurança igual: só abre, nunca manda texto/comando | `app/src/telas/Ilha.tsx`, `app/src/ilha.ts`, `index.css`, `app/teste/ilha.test.mjs`, `app/teste-visual/config.mjs` |
| 2026-12-19 | Super ilha Fase 1: com o Marvin instalado (`tech.vetorial.marvin`, sem permissão nova), a ilha da home ganha identidade âmbar/M orbital; toque parada abre a janela do Marvin (`PopupActivity`), segurar ~800ms (barra de progresso, arrastar cancela) abre já ouvindo (ação `tech.vetorial.marvin.OUVIR`), botão no painel expandido; com música/aviso o toque segue abrindo o painel e arrastar p/ baixo/direita não mudou; sem Marvin, ilha como antes. SEGURANÇA: a ilha só abre o Marvin, nunca manda texto/comando por Intent (sem extras) — quem ouve/confirma/executa é o Marvin. Fases 2 (ilha flutuante) e 3 (estado do Marvin na ilha) ficam para depois | `app/src/telas/Ilha.tsx`, `app/src/ilha.ts`, `app/src/motor.ts`, `app/src/demo.ts`, `nativo/src/VSpacePlugin.java`, `index.css` |
| 2026-12-19 | Orbit direcional (segurar → arrastar → soltar entra; soltar no centro mantém aberto), Papel de parede dentro de Visual no Estúdio e trilho lateral fininho só com ícones, com onda tipo dock ao segurar e correr o dedo (nome em pílula só durante a onda) | `app/src/dados.ts`, `telas/Orbe.tsx`, `telas/Estudio.tsx`, `telas/Inicio.tsx`, `busca.ts`, `index.css` |
| 2026-12-19 | Publicação das mudanças de 18/12 retomada: a release da main (9e7ae52) não saiu, então este registro redispara o fluxo do APK | `MANUAL.md` |
| 2026-12-19 | Orbit com 4 modelos (Roda/Leque/Lista/Grade), Configurações fixa nos atalhos e pincel do Estúdio funcionando; painel ao segurar widget mais claro; segundos do relógio sem estourar cartões/tela e nomes inteiros; C-013: Saudação "Boa madrugada" cabe em tela pequena (teste visual com hora fixa 03:30) e widget recém-criado protegido na reconciliação (recentes gravados + banco gravado já) | `app/src/dados.ts`, `telas/Orbe.tsx`, `telas/Estudio.tsx`, `telas/Widgets.tsx`, `telas/Relogio.tsx`, `App.tsx`, `index.css` |
| 2026-12-18 | Estúdio com busca + padrão recomendado; dicas de gestos (`vspace.dicas.v1`); rótulos no trilho; acessibilidade (fonte/movimento/contraste/papel claro); Vetorial ID sem bloquear a home; timer central de selos e gravação com debounce (envelope `vspace-banco`); widgets externos reconciliados/religáveis (órfãos apagados, backup inválido vira `appId:-1`), cache de prévias web + arquivos, segurar sem disparar clique | `app/src/dados.ts`, `dicas.ts`, `armazem.ts`, `selos.ts`, `papel.ts`, `busca.ts`, `motor.ts`, `demo.ts`, `telas/Estudio.tsx`, `telas/Inicio.tsx`, `telas/Externos.tsx`, `telas/Widgets.tsx`, `App.tsx`, `index.css`, `nativo/src/WidgetsPlugin.java` |
| 2026-12-17 | Olhinhos com gracinhas sorteadas; ilha flutuante desce da barra e volta | `telas/Ilha.tsx`, `index.css`, `IlhaFlutuante.java` |
| 2026-12-18 | Widgets de outros apps: foto guardada de cada um (`filesDir/widgets-cache`), vigia que insiste até desenhar, prévias pedidas uma a uma, edição com o widget à vista | `nativo/src/WidgetsPlugin.java`, `telas/Externos.tsx`, `telas/Widgets.tsx` |
| 2026-12-18 | Relógio com 21 estilos, 11 fontes (arquivos em `node_modules/@fontsource*`, declaradas em `src/fontes.css`), cores, segundos, 12/24 h, data e tamanho | `telas/Relogio.tsx`, `visual.ts`, `telas/Estudio.tsx` |
| 2026-12-17 | Arrastar a ilha para a direita dispensa player/corrida/aviso; ícone de engrenagem refeito | `telas/Ilha.tsx`, `icones.tsx` |
| 2026-12-17 | Barra de notificações preta com a ilha encaixada (opção em Visual › Ilha) | `app/src/index.css`, `visual.ts` |
| 2026-12-17 | Ilha por cima dos outros apps (permissão de sobreposição); lista de apps guardada para abrir completo | `nativo/src/IlhaFlutuante.java`, `app/src/appsGuardados.ts` |
| 2026-12-17 | Ilha com prioridade: corrida e música ficam, mensagem passa; responder e marcar como lido; carrinho andando | `app/src/ilha.ts`, `telas/Ilha.tsx`, `MusicaListener.java`, `VSpacePlugin.java` |
| 2026-12-17 | Ilha só mostra o que se mexe (regra em um arquivo); busca no topo; relógio fixo nas categorias; organizador com limite de tempo | `app/src/ilha.ts`, `telas/Inicio.tsx`, `telas/Busca.tsx`, `telas/Organizar.tsx` |
| 2026-12-17 | Temas entrou em Visual; favoritos embaixo; telas abertas em duplicidade passam a ler o mesmo estado; Organizar ganhou opção sem IA | `app/src/telas/Estudio.tsx`, `App.tsx`, `telas/Organizar.tsx` |
| 2026-12-17 | Visual da prévia aprovada: cenas, relógio grande, ilha com notificações (título e texto, só na tela) | `visual.ts`, `cenas.js`, `telas/Ilha.tsx`, `telas/Relogio.tsx`, `MusicaListener.java` |
| 2026-12-16 | Orbe de atalhos, barra de categorias lateral ou embaixo, permissões com botão na abertura | `telas/Orbe.tsx`, `telas/Apresentacao.tsx`, `dados.ts` |
| 2026-12-16 | Saída de emergência para o launcher anterior (queda repetida, tela que não abre, erro na interface) | `nativo/src/MainActivity.java`, `telas/Socorro.tsx` |
| 2026-11-28 | Emojis usados como ícone de tela viraram desenhos no padrão de ícones do app (apresentação, permissões e botões). Regra: ícone novo nunca é emoji; o teclado de emojis do chat continua. | `app/src/icones.tsx` e telas |
| 2026-11-27 | Manual criado | `MANUAL.md` |
