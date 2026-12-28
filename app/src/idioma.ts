// Idioma da interface: português (padrão) ou inglês.
// A escolha fica no aparelho (localStorage) e trocar recarrega o app, para
// nenhuma tela ficar meio traduzida. Os textos nascem em português no código;
// em inglês, traduzir() troca pelo dicionário abaixo e aplicarTraducao()
// cobre o que aparece na tela (texto, aria-label, title e placeholder),
// sempre por frase inteira — nome de app ou texto da pessoa não é mexido
// a não ser que seja exatamente uma frase da interface.
export type Idioma = "pt" | "en";
export const CHAVE_IDIOMA = "vspace.idioma";

export const normalizarIdioma = (v: unknown): Idioma => (v === "en" ? "en" : "pt");

export function idiomaAtual(): Idioma {
  try { return normalizarIdioma(localStorage.getItem(CHAVE_IDIOMA)); } catch { return "pt"; }
}

export const localeIdioma = (): string => (idiomaAtual() === "en" ? "en-US" : "pt-BR");

export function definirIdioma(idioma: Idioma): void {
  try { localStorage.setItem(CHAVE_IDIOMA, idioma); } catch { /* sem espaço: vale só agora */ }
  if (typeof document !== "undefined") document.documentElement.lang = idioma === "en" ? "en" : "pt-BR";
  if (typeof location !== "undefined") location.reload();
}

export const TRADUCOES: Record<string, string> = {
  // Navegação e telas principais
  "Estúdio": "Studio", "Abrir o Estúdio": "Open Studio", "Todos os apps": "All apps",
  "Pesquisar": "Search", "Pesquisar apps": "Search apps", "Pesquise qualquer coisa": "Search anything",
  "Fechar": "Close", "Fechar a gaveta": "Close the app drawer", "Fechar a pesquisa": "Close search",
  "Limpar a busca": "Clear search", "Limpar": "Clear", "Entendi": "Got it", "Pronto": "Done",
  "Cancelar": "Cancel", "Continuar": "Continue", "‹ Voltar": "‹ Back", "Próximo ›": "Next ›",
  "Pular": "Skip", "Voltar": "Back", "Adicionar": "Add", "Remover": "Remove", "Apagar": "Delete",
  "Editar": "Edit", "Mostrar": "Show", "Ocultar": "Hide", "Original": "Original", "Trocar": "Change",
  "Usar": "Use", "Importar": "Import", "Nome": "Name", "Data": "Date", "Opções": "Options",
  "Favoritos": "Favorites", "Recentes": "Recent", "Pastas": "Folders", "Páginas": "Pages",
  "Adicionar favoritos": "Add favorites", "Nenhum favorito ainda.": "No favorites yet.",
  "Nova categoria": "New category", "Organizar com IA": "Organize with AI",
  "Organizar em categorias": "Organize into categories", "Não mostrar": "Don't show",
  "Voltar aos blocos": "Back to blocks", "Blocos": "Blocks", "Programas recentes": "Recent programs",
  "Pastas do computador": "Computer folders", "Favoritos e widgets": "Favorites and widgets",
  "Relógio. Segure para editar o relógio": "Clock. Long-press to edit the clock",
  "Letras": "Letters", "Pesquisas recentes": "Recent searches", "Aplicativos recentes": "Recent apps",
  "Os apps que você abrir aparecem aqui.": "Apps you open will show up here.",
  "Procurar também nos contatos": "Also search contacts", "Tipo de resultado": "Result type",
  "Melhor resultado · Enter abre": "Best result · Enter opens it",
  "Melhor resultado · a tecla Pesquisar abre": "Best result · the Search key opens it",
  "Abrir programa · clique direito para opções": "Open program · right-click for options",
  "Abrir aplicativo · segure para opções": "Open app · long-press for options",
  "Abre no seu navegador": "Opens in your browser", "Resultado copiado": "Result copied",
  "Enter copia o resultado": "Enter copies the result",
  "Abrir pasta no gerenciador de arquivos": "Open folder in the file manager",
  "Abrir nos ajustes do sistema": "Open in system settings",
  "Configurações do V-Space": "V-Space settings", "Ajustes do sistema": "System settings",
  "Configurações do sistema": "System settings", "Wi-Fi e rede": "Wi-Fi and network",
  "Energia e bateria": "Power and battery", "Tela inicial e área de trabalho": "Home screen and desktop",
  "Perfis": "Profiles", "Tela cheia (F11)": "Full screen (F11)", "Minimizar (Esc)": "Minimize (Esc)",
  "Abrir pasta": "Open folder", "Nenhuma pasta encontrada": "No folders found",
  "Setup inteiro em um clique": "Whole setup in one click", "Desfazer perfil": "Undo profile",
  "Volta ao visual de antes": "Goes back to the previous look", "Abrir no sistema": "Open in the system",
  // Categorias padrão
  "Social e notícias": "Social and news", "Jogos": "Games", "Produtividade": "Productivity",
  "Finanças": "Finance", "Compras e transporte": "Shopping and transport", "Mídia e fotos": "Media and photos",
  "Saúde e bem-estar": "Health and wellness", "Estudos": "Study", "Ferramentas e mais": "Tools and more",
  "Mais usados": "Most used", "Instalados recentemente": "Recently installed",
  "Dia a dia": "Everyday", "Página inicial": "Home page", "Saúde e fitness": "Health and fitness",
  "Crianças": "Kids", "Mídia e lazer": "Media and leisure", "Música": "Music", "Áudio": "Audio",
  "Vídeo": "Video", "Notícias": "News", "Comida e saúde": "Food and health", "Exercício": "Exercise",
  "Saúde": "Health", "Café": "Coffee", "Trabalho e dinheiro": "Work and money", "Código": "Code",
  "Ações": "Stocks", "Viagem e ar livre": "Travel and outdoors", "Utilitários": "Utilities",
  "Segurança": "Security", "Apps que você escolhe": "Apps you choose",
  // Menus de segurar
  "Tirar dos favoritos": "Remove from favorites", "Colocar nos favoritos": "Add to favorites",
  "Mover para categoria…": "Move to category…", "Tirar da pasta": "Remove from folder",
  "Colocar na tela inicial": "Put on home screen", "Colocar no dock": "Put in dock",
  "Agrupar em pasta…": "Group into folder…", "Tirar do dock": "Remove from dock",
  "Remover da tela inicial": "Remove from home screen", "Informações do app": "App info",
  "Ocultar da gaveta": "Hide from drawer", "Tela inicial": "Home screen",
  "Papéis de parede": "Wallpapers", "Papel de parede atual": "Current wallpaper",
  "Editar papel de parede": "Edit wallpaper", "Adicionar widget": "Add widget",
  "Adicionar aplicativos": "Add apps", "Adicionar atalhos": "Add shortcuts", "Criar pasta": "Create folder",
  "Editar tela inicial": "Edit home screen", "Personalizar ícones": "Customize icons",
  "Bloquear layout": "Lock layout", "Desbloquear layout": "Unlock layout",
  "Layout bloqueado": "Layout locked", "Layout liberado": "Layout unlocked",
  "Layout desbloqueado.": "Layout unlocked.", "Layout bloqueado.": "Layout locked.",
  "Personalizar este menu": "Customize this menu", "Editar categoria": "Edit category",
  "Ex.: Trabalho": "E.g.: Work", "O que a categoria contém": "What the category contains",
  "Cor da categoria": "Category color", "Cor do tema": "Theme color",
  "Mostra sozinha os apps que você instalou há pouco; os apps continuam também nas outras categorias.":
    "Shows only the apps you installed recently; they also stay in their other categories.",
  "Mostra sozinha os apps que você mais abre pelo V-Space (a contagem fica só no aparelho).":
    "Shows only the apps you open most in V-Space (the count stays on your device).",
  // Ilha
  "Conteúdo oculto": "Content hidden", "Sem título": "Untitled", "Sua resposta": "Your reply",
  "Responder": "Reply", "Marcar como lido": "Mark as read", "Enviar": "Send",
  "Faixa anterior": "Previous track", "Próxima faixa": "Next track", "Fechar a ilha": "Close the island",
  "Foco": "Focus", "Foco terminou": "Focus finished", "25 minutos completos": "25 minutes complete",
  "Foco de 25 minutos": "25-minute focus", "A contagem fica na ilha, mesmo fechada.": "The countdown stays in the island, even when closed.",
  "Um toque e a ilha guarda o tempo para você.": "One tap and the island keeps time for you.",
  "Começar": "Start", "Personalizar a ilha": "Customize the island", "Formato da ilha": "Island shape",
  "Formato": "Shape", "Carinha": "Face", "Carinha da ilha": "Island face", "Pílula": "Pill",
  "Ilha por cima dos outros apps": "Island over other apps",
  "Só aparece quando chega notificação ou atividade nova, mostra e some. Fixa, só na tela inicial.":
    "Only appears when a new notification or activity arrives, shows briefly and goes away. Fixed, only on the home screen.",
  "Aparece em outros apps quando há música, corrida, entrega ou mensagem nova.":
    "Appears in other apps when there is music, a ride, a delivery or a new message.",
  "Barra de notificações preta": "Black notification bar",
  "Pinta a barra de cima de preto e encaixa a ilha nela, como no recorte da câmera.":
    "Paints the top bar black and fits the island into it, like the camera cutout.",
  "Notificações na ilha": "Notifications in the island",
  "Corridas e entregas ficam fixas. Mensagens, e-mail e banco passam e a ilha volta.":
    "Rides and deliveries stay pinned. Messages, email and banking pass by and the island comes back.",
  "Corridas e entregas ficam fixas. Mensagens, e-mail e banco passam e a ilha volta. Precisa do acesso às notificações.":
    "Rides and deliveries stay pinned. Messages, email and banking pass by and the island comes back. Needs notification access.",
  "Esconder o conteúdo": "Hide content", "Mostra só o nome do app.": "Shows only the app name.",
  "Nada acontecendo agora.": "Nothing happening right now.",
  "Cada escolha vale na hora, sem sair daqui.": "Every choice applies right away, without leaving here.",
  "Liberar o acesso às notificações": "Allow notification access",
  "No computador, a ilha mostra o foco e o relógio. Música e notificações do sistema chegam numa próxima versão.":
    "On the computer, the island shows focus and the clock. System music and notifications arrive in a future version.",
  "Não consegui marcar como lido. Abra o app.": "Couldn't mark it as read. Open the app.",
  "Não consegui enviar. Abra o app.": "Couldn't send it. Open the app.",
  "Mostrar a ilha": "Show the island", "No alto da tela: música, corridas, entregas e mensagens.":
    "At the top of the screen: music, rides, deliveries and messages.",
  // Player e faixa de atalhos
  "Tocando agora. Arraste para o lado para tirar da tela inicial": "Now playing. Swipe sideways to remove it from the home screen",
  "o app de música": "the music app", "Tirar o player da tela inicial": "Remove the player from the home screen",
  "Tirar da tela inicial (volta quando tocar de novo)": "Remove from home screen (it comes back when music plays again)",
  "Atalhos do aparelho": "Device shortcuts", "Wi-Fi conectado, abrir ajustes": "Wi-Fi connected, open settings",
  "Wi-Fi desligado, abrir ajustes": "Wi-Fi off, open settings",
  "Rede móvel conectada, abrir ajustes": "Mobile network connected, open settings",
  "Sem rede móvel, abrir ajustes": "No mobile network, open settings",
  // Conta / Vetorial ID
  "Entrar com o Vetorial ID": "Sign in with Vetorial ID", "Entre com o seu Vetorial ID, a conta única da suíte Vetorial.":
    "Sign in with your Vetorial ID, the single account for the Vetorial suite.",
  "Entre com o Vetorial ID para usar a inteligência artificial.": "Sign in with Vetorial ID to use artificial intelligence.",
  "Você saiu da conta. A tela inicial continua funcionando sem o Vetorial ID.":
    "You signed out. The home screen keeps working without Vetorial ID.",
  "Seu nome": "Your name", "E-mail do Vetorial ID": "Vetorial ID email", "Senha": "Password",
  "Sua senha do Vetorial ID": "Your Vetorial ID password",
  "Recuperação da conta: se esquecer a senha, você troca por uma destas duas. Guarde bem.":
    "Account recovery: if you forget your password, you reset it with one of these two. Keep them safe.",
  "Senha de recuperação (6 números)": "Recovery password (6 digits)",
  "Repita a senha de recuperação": "Repeat the recovery password",
  "Pergunta secreta (escreva a sua)": "Secret question (write your own)",
  "Ex.: Qual era o nome do meu primeiro cachorro?": "E.g.: What was my first dog's name?",
  "Resposta da pergunta": "Answer to the question", "Repita a resposta": "Repeat the answer",
  "Criando…": "Creating…", "Entrando…": "Signing in…", "Criar conta grátis": "Create free account",
  "Entrar": "Sign in", "Criar conta": "Create account",
  "Já tenho conta: entrar": "I already have an account: sign in",
  "Não tenho conta: criar agora (grátis)": "I don't have an account: create one now (free)",
  "Continuar sem internet e entrar depois": "Continue without internet and sign in later",
  "Agora não": "Not now", "Recuperar": "Recover",
  "O V-Space é grátis. O Vetorial ID vale para todos os apps da Vetorial Tech. Esqueceu a senha?":
    "V-Space is free. Vetorial ID works across all Vetorial Tech apps. Forgot your password?",
  "Limite de aparelhos ao mesmo tempo": "Limit of devices at the same time",
  "Limite de aparelhos vinculados": "Limit of linked devices",
  "Encerre uma sessão para entrar neste aparelho.": "End a session to sign in on this device.",
  "Remova um aparelho para vincular este.": "Remove a device to link this one.",
  "encerrar": "end", "remover": "remove", "Não deu certo.": "It didn't work.",
  "Sem conexão com o servidor. Confira a internet.": "No connection to the server. Check your internet.",
  "Celular (V-Space)": "Phone (V-Space)", "Computador (V-Space)": "Computer (V-Space)",
  "Não encontramos uma conta com esse e-mail.": "We couldn't find an account with that email.",
  "A senha nova precisa ter pelo menos 8 caracteres.": "The new password needs at least 8 characters.",
  "As duas senhas novas não são iguais.": "The two new passwords don't match.",
  "Sair da conta": "Sign out", "Você está conectado como": "You are signed in as",
  ". A mesma conta vale para todos os apps da Vetorial Tech.": ". The same account works across all Vetorial Tech apps.",
  "Você ainda não entrou — e a tela inicial funciona sem conta. O Vetorial ID libera a inteligência artificial (Organizar com IA) e vale para todos os apps da Vetorial Tech.":
    "You haven't signed in yet — and the home screen works without an account. Vetorial ID unlocks artificial intelligence (Organize with AI) and works across all Vetorial Tech apps.",
  "Conectado como": "Signed in as",
  "Sem conta por enquanto — a tela inicial funciona assim mesmo.": "No account for now — the home screen works just the same.",
  "Toque num assunto para ir direto a ele, ou use a busca no alto.": "Tap a topic to go straight to it, or use the search at the top.",
  // O que há de novo
  "O que há de novo": "What's new", "O que mudou desde a última vez que você abriu": "What changed since you last opened it",
  "Novo": "New", "Melhoria": "Improvement", "Correção": "Fix",
  "Agora em português e inglês": "Now in Portuguese and English",
  "O V-Space ganhou inglês: em Estúdio › Configurações › Uso diário você troca o idioma da interface (português continua o padrão). Vale para a tela inicial, a gaveta, o Estúdio, a ilha, o login do Vetorial ID e a apresentação.":
    "V-Space now speaks English: in Studio › Settings › Daily use you can switch the interface language (Portuguese stays the default). It covers the home screen, the drawer, Studio, the island, the Vetorial ID sign-in and the tour.",
};

// Estúdio e Ajustes (seções, partes e painéis)
Object.assign(TRADUCOES, {
  "Visual": "Look", "A cara da tela inicial": "The face of your home screen",
  "Fundo e papel": "Background and wallpaper",
  "Cenas prontas, sua foto, papéis da Vetorial e favoritos — tudo do fundo num lugar só.":
    "Ready-made scenes, your photo, Vetorial wallpapers and favorites — everything about the background in one place.",
  "Ajustar o papel": "Adjust wallpaper", "Desfoque, luz do dia e troca automática da foto de fundo.":
    "Blur, daylight and automatic background photo rotation.",
  "Relógio": "Clock", "Modelo, fonte, cores, tamanho e detalhes da hora no alto.":
    "Style, font, colors, size and details of the time at the top.",
  "Ilha": "Island", "A ilha do alto: música, entregas, mensagens e a carinha dela.":
    "The island at the top: music, deliveries, messages and its little face.",
  "Cores": "Colors", "Cor principal, cor de apoio e a força das cores dos ícones.":
    "Main color, support color and how strong icon colors are.",
  "Meus temas": "My themes", "Guarde o visual de agora, volte a ele depois ou compartilhe por código.":
    "Save the current look, come back to it later or share it with a code.",
  "Início": "Home", "Como a tela inicial se organiza": "How the home screen is organized",
  "Modo da tela": "Screen mode", "Categorias, grade, blocos ou minimalista — e os seus favoritos.":
    "Categories, grid, blocks or minimalist — and your favorites.",
  "Categorias": "Categories", "Suas pastas de apps no trilho, na ordem que você quiser.":
    "Your app folders on the rail, in the order you want.",
  "Disposição": "Layout", "Quantas colunas e linhas cabem na tela inicial.":
    "How many columns and rows fit on the home screen.",
  "Ícones": "Icons", "Forma, pacote, tamanho e nomes dos ícones.": "Icon shape, pack, size and names.",
  "Superfície e dock": "Surface and dock", "Vidro, cantos, botões, dock e pastas.":
    "Glass, corners, buttons, dock and folders.",
  "Música e atalhos": "Music and shortcuts",
  "O player do que está tocando e a faixa de bateria, Wi-Fi e volume.":
    "The now-playing player and the battery, Wi-Fi and volume strip.",
  "Aplicativos": "Apps", "A gaveta e os apps um a um": "The drawer and each app one by one",
  "Gaveta": "Drawer", "Como a lista de todos os apps aparece e em que ordem.":
    "How the list of all apps appears and in what order.",
  "Ícone de cada app": "Each app's icon", "Troque o ícone de um app por uma imagem da galeria.":
    "Swap an app's icon for an image from your gallery.",
  "Selos e novidades": "Badges and new apps",
  "Número de notificações e ponto nos apps recém-instalados.":
    "Notification counts and a dot on newly installed apps.",
  "Ocultos": "Hidden", "Apps escondidos da gaveta — e como trazer de volta.":
    "Apps hidden from the drawer — and how to bring them back.",
  "Widgets": "Widgets", "Os cartões da tela inicial": "The cards on your home screen",
  "Adicionar": "Add", "Widgets do V-Space e dos seus apps, com prévia e tamanho.":
    "Widgets from V-Space and your apps, with preview and size.",
  "Na tela": "On screen", "O que já está na tela inicial: religar ou remover.":
    "What's already on the home screen: reconnect or remove.",
  "Preferências": "Preferences",
  "Temperatura, primeiro dia da semana e fundo dos widgets de outros apps.":
    "Temperature, first day of the week and background for other apps' widgets.",
  "Configurações": "Settings", "Conta, gestos, segurança e o aparelho": "Account, gestures, security and the device",
  "Visão geral": "Overview", "O mapa das configurações, agrupado por assunto.":
    "The settings map, grouped by topic.",
  "Conta": "Account", "Seu Vetorial ID, o mesmo de toda a suíte.": "Your Vetorial ID, the same across the whole suite.",
  "Uso diário": "Daily use", "Padrão recomendado, barra de categorias e vibração.":
    "Recommended default, category bar and vibration.",
  "Gestos e menu": "Gestures and menu", "Orbit de atalhos, deslizar, toque duplo e o menu de segurar.":
    "Shortcut Orbit, swipes, double tap and the long-press menu.",
  "Acessibilidade": "Accessibility", "Fonte maior, menos movimento e mais contraste.":
    "Larger font, less motion and more contrast.",
  "Privacidade e segurança": "Privacy and security", "Seus dados, as permissões e o Espaço seguro.":
    "Your data, permissions and the Safe space.",
  "Backup": "Backup", "Salvar e restaurar seu layout — ou refazer a tela do zero.":
    "Save and restore your layout — or rebuild the screen from scratch.",
  "Launcher padrão": "Default launcher", "Deixar o V-Space como tela inicial, ou voltar ao anterior.":
    "Make V-Space your home screen, or go back to the previous one.",
  "Sobre e ajuda": "About and help", "Versão, atualização, apresentação, termos e feedback.":
    "Version, updates, tour, terms and feedback.",
  "Cenas prontas": "Ready-made scenes", "Sua foto e papéis da Vetorial": "Your photo and Vetorial wallpapers",
  "Fora do V-Space": "Outside V-Space", "Favoritos do papel": "Wallpaper favorites",
  "Ajustes da foto": "Photo adjustments", "Luz do dia": "Daylight", "Troca automática": "Automatic rotation",
  "Temas guardados": "Saved themes", "Compartilhar e importar": "Share and import",
  "Material, cantos e botões": "Material, corners and buttons", "Player de música": "Music player",
  "Faixa de atalhos e permissão": "Shortcut strip and permission", "Orbit e gestos": "Orbit and gestures",
  "Menu de segurar": "Long-press menu", "Espaço seguro": "Safe space", "Privacidade": "Privacy",
  "Buscar no Estúdio": "Search Studio", "Buscar ajuste…": "Search settings…",
  "Busca no Estúdio": "Studio search", "Seções do Estúdio": "Studio sections",
  "Resultados da busca no Estúdio": "Studio search results", "Ajustes encontrados": "Settings found",
  "Nada encontrado. Tente outra palavra, como “relógio”, “fonte” ou “backup”.":
    "Nothing found. Try another word, like “clock”, “font” or “backup”.",
  "Voltar para a tela inicial": "Back to the home screen", "Toque para voltar à tela inicial": "Tap to go back to the home screen",
  "Conta e aparelho": "Account and device", "Proteção e cópia": "Protection and copies",
  "Aparência e tela": "Appearance and screen",
  // Painéis do Estúdio
  "Guardar as cores de agora": "Save the current colors", "Guardar tema": "Save theme",
  "Nenhum tema guardado ainda.": "No themes saved yet.", "Dê um nome ao tema.": "Give the theme a name.",
  "Não há espaço para guardar o tema.": "There's no space to save the theme.",
  "Compartilhar meu tema": "Share my theme",
  "Copie o código e mande para um amigo. Ele cola em “Importar”.": "Copy the code and send it to a friend. They paste it under “Import”.",
  "Copiar código do tema": "Copy theme code", "Código copiado.": "Code copied.", "Não deu para copiar.": "Couldn't copy it.",
  "Importar tema": "Import theme", "Código do tema": "Theme code",
  "Cole aqui o código (VSPACE1:…)": "Paste the code here (VSPACE1:…)",
  "Esse código não é válido.": "That code isn't valid.", "Tema importado.": "Theme imported.",
  "Animação de bloqueio": "Lock animation", "Animação ao travar o layout": "Animation when locking the layout",
  "Cadeado": "Padlock", "Pulso": "Pulse", "Brilho": "Glow", "Nenhuma": "None", "Nada": "Nothing",
  "Saturação das cores": "Color saturation", "Cores plenas": "Full colors", "Suave": "Soft",
  "Esmaecido": "Faded", "Preto e branco": "Black and white", "Cor principal": "Main color",
  "Cor de apoio": "Support color", "Fundo (sem foto)": "Background (no photo)",
  "Estilo do fundo": "Background style", "Cor do fundo": "Background color",
  "Muda a cor dos ícones dos apps. O papel de parede e os widgets continuam como estão.":
    "Changes the color of app icons. The wallpaper and widgets stay as they are.",
  "Como a tela inicial aparece": "How the home screen looks", "Grade de apps": "App grid",
  "Minimalista": "Minimalist",
  "Só widgets e favoritos na tela; os outros apps ficam nas categorias, no trilho da lateral.":
    "Only widgets and favorites on screen; the other apps stay in categories on the side rail.",
  "Os apps ficam espalhados em páginas, com dock embaixo.": "Apps are spread across pages, with a dock at the bottom.",
  "Cada categoria vira um bloco colorido. Toque no bloco para ver os apps dela.":
    "Each category becomes a colored block. Tap a block to see its apps.",
  "Hora e data grandes, seus widgets e os favoritos só como texto.":
    "Big time and date, your widgets and favorites as text only.",
  "Para mudar, segure um app e escolha “Colocar nos favoritos”, ou toque em Adiciona na tela inicial.":
    "To change them, long-press an app and choose “Add to favorites”, or tap Add on the home screen.",
  "Limpar favoritos": "Clear favorites",
  "Apagar uma categoria não apaga apps: eles voltam para a categoria certa ou para “Ferramentas e mais”.":
    "Deleting a category doesn't delete apps: they go back to the right category or to “Tools and more”.",
  "Grade": "Grid", "Colunas": "Columns", "Linhas": "Rows", "colunas": "columns", "linhas": "rows",
  "Forma": "Shape", "Forma dos ícones": "Icon shape", "Círculo": "Circle", "Arredondado": "Rounded",
  "Quadrado": "Square", "Pacote de ícones": "Icon pack", "Monocromático": "Monochrome",
  "Tingido": "Tinted", "Vivo": "Vivid", "Vidro": "Glass", "Sólido": "Solid", "Sólida": "Solid",
  "Transparente": "Transparent", "Contorno": "Outline", "Cor lisa": "Solid color",
  "Tamanho dos ícones": "Icon size", "Nomes dos apps": "App names",
  "Mostra o nome embaixo de cada ícone.": "Shows the name under each icon.",
  "Controles de música": "Music controls",
  "Mostra o player acima dos favoritos enquanto algo toca.": "Shows the player above favorites while something plays.",
  "Largura do player": "Player width", "Alinhamento do player": "Player alignment",
  "Mostrar botão da faixa anterior": "Show previous-track button", "Mostrar capa do álbum": "Show album cover",
  "Material do dock e dos widgets": "Dock and widget material", "Acrílico": "Acrylic",
  "Intensidade": "Intensity", "Intensidade da superfície": "Surface intensity",
  "Arredondamento dos widgets, do dock e das janelas.": "Roundness of widgets, the dock and windows.",
  "Botões": "Buttons", "Estilo dos botões": "Button style", "Degradê": "Gradient",
  "Estilo do dock": "Dock style", "Estilo das pastas": "Folder style", "Abrir pasta como": "Open folder as",
  "Folha (de baixo)": "Sheet (from the bottom)", "Janela (no meio)": "Window (in the middle)",
  "Para criar uma pasta, segure um espaço vazio da tela inicial e toque em Criar pasta.":
    "To create a folder, long-press an empty spot on the home screen and tap Create folder.",
  "Estilo da gaveta": "Drawer style", "Lista com letras": "List with letters",
  "A–Z mostra as letras na lateral. As outras ordens mostram uma lista só. “Usados recentemente” conta os apps que você abre pelo V-Space.":
    "A–Z shows letters on the side. Other orders show a single list. “Recently used” counts the apps you open in V-Space.",
  "Ordem dos apps": "App order", "Instalados mais recentes": "Most recently installed",
  "Instalados mais antigos": "Oldest installed", "Usados recentemente": "Recently used",
  "Selos de notificação": "Notification badges",
  "Bolinha com o número de notificações nos ícones. Precisa do acesso às notificações.":
    "A dot with the notification count on icons. Needs notification access.",
  "Apps novos": "New apps", "Mostra um ponto nos apps instalados há menos de 3 dias, até você abrir.":
    "Shows a dot on apps installed less than 3 days ago, until you open them.",
  "Escolha uma imagem da galeria para ser o ícone de um app, só no V-Space. Dá para voltar ao original.":
    "Pick an image from your gallery as an app's icon, only in V-Space. You can go back to the original.",
  "Nenhum app oculto. Segure um app e escolha “Ocultar da gaveta”.":
    "No hidden apps. Long-press an app and choose “Hide from drawer”.",
  "Papel de parede": "Wallpaper", "Meu fundo ou foto": "My background or photo",
  "Escolher da galeria": "Choose from gallery", "Guardar nos favoritos": "Save to favorites",
  "Remover papel": "Remove wallpaper", "Papéis da Vetorial": "Vetorial wallpapers",
  "O papel recebe a cor da luz do sol de agora: quente ao amanhecer, clara ao meio-dia, dourada ao entardecer e azulada à noite.":
    "The wallpaper takes on the color of the sunlight right now: warm at dawn, clear at noon, golden at dusk and bluish at night.",
  "Seguir sol": "Follow the sun",
  "Ainda não há favoritos. Guarde o papel que você está usando para voltar a ele com um toque.":
    "No favorites yet. Save the wallpaper you're using to come back to it with one tap.",
  "Guardar o papel atual": "Save current wallpaper", "Usa o papel atual também fora do V-Space.":
    "Use the current wallpaper outside V-Space too.",
  "Aplicar no Android": "Apply on Android", "Tela de bloqueio": "Lock screen", "Ambas": "Both",
  "Papel de parede diário": "Daily wallpaper", "Troca o papel por um dos favoritos uma vez por dia.":
    "Swaps the wallpaper for one of your favorites once a day.",
  "Aplicar papel de parede a": "Apply wallpaper to", "Sempre pergunta": "Always ask",
  "Desfoque": "Blur", "Escurecimento": "Darkening", "Saturação": "Saturation",
  "Temperatura (fria ← → quente)": "Temperature (cool ← → warm)", "Vinheta (bordas escuras)": "Vignette (dark edges)",
  "Escolha um papel de parede primeiro (em “Fundo e papel”, aqui do lado) para ajustar o desfoque e o escurecimento.":
    "Choose a wallpaper first (in “Background and wallpaper”, right beside this) to adjust blur and darkening.",
  "Escurecer papel claro": "Darken light wallpaper",
  "Se a foto for clara, o V-Space escurece um pouco por cima para o texto continuar legível.":
    "If the photo is light, V-Space darkens it a little so text stays readable.",
  "Escurecer papel claro automaticamente": "Automatically darken light wallpaper",
  "Foto clara ganha um escurecimento automático para o texto continuar legível.":
    "A light photo gets automatic darkening so text stays readable.",
  "Não consegui abrir essa imagem.": "Couldn't open that image.",
  "Escolha uma foto primeiro.": "Choose a photo first.",
  "Não há espaço para guardar mais um favorito.": "There's no space to save another favorite.",
  "Papel guardado nos favoritos.": "Wallpaper saved to favorites.",
  "Papel aplicado no Android.": "Wallpaper applied on Android.",
  "O Android não deixou trocar o papel de parede.": "Android wouldn't let the wallpaper change.",
  "Papel de parede removido.": "Wallpaper removed.",
  "Não há espaço para guardar esse papel de parede.": "There's no space to save that wallpaper.",
  "Não há espaço para guardar esse ícone.": "There's no space to save that icon.",
  // Relógio no Estúdio
  "Mostrar o relógio": "Show the clock", "Cor do relógio": "Clock color",
  "Escolher outra cor": "Choose another color", "Outra cor": "Another color",
  "Cor de destaque": "Accent color", "Cor de destaque do relógio": "Clock accent color",
  "Escolher outra cor de destaque": "Choose another accent color",
  "Usada nos minutos de alguns estilos, no ponteiro dos segundos e nos anéis.":
    "Used in the minutes of some styles, the second hand and the rings.",
  "Mostrar os segundos": "Show seconds", "Formato de 24 horas": "24-hour format",
  "Desligado mostra 12 horas com AM e PM.": "Off shows 12 hours with AM and PM.",
  "Mostrar a data": "Show the date", "Tamanho do relógio": "Clock size",
  "Restaurar o padrão do relógio": "Restore clock defaults",
  "Editar o relógio": "Edit the clock", "Modelo": "Style", "Fonte": "Font", "Cor": "Color", "Tamanho": "Size",
  // Widgets no Estúdio
  "Pede permissão para ler seus compromissos (só leitura) na primeira vez.":
    "Asks permission to read your events (read-only) the first time.",
  "Digite a cidade. O nome dela é enviado ao serviço Open-Meteo só para achar o tempo; nada mais sai do aparelho.":
    "Type the city. Its name is sent to the Open-Meteo service only to find the weather; nothing else leaves the device.",
  "Widgets dos seus apps": "Widgets from your apps", "Procurando…": "Searching…",
  "Nenhum widget de app encontrado.": "No app widgets found.", "Disponível no aparelho.": "Available on the device.",
  "Filtrar por app": "Filter by app", "Todos os aplicativos": "All applications", "Ex.: Porto Alegre": "E.g.: Porto Alegre",
  "Não achei essa cidade. Tente outro nome.": "Couldn't find that city. Try another name.",
  "Não consegui procurar a cidade agora.": "Couldn't search for the city right now.",
  "Não consegui adicionar esse widget.": "Couldn't add that widget.",
  "Unidade de temperatura": "Temperature unit", "Primeiro dia da semana": "First day of the week",
  "Fundo atrás dos widgets de outros apps": "Background behind other apps' widgets",
  "Fundo dos widgets de outros apps": "Other apps' widget background", "Padrão": "Default",
  "Nenhum widget ainda. Vá em “Adicionar”.": "No widgets yet. Go to “Add”.",
  "Precisa religar com o Android": "Needs reconnecting with Android", "Religar": "Reconnect",
  "Não consegui religar esse widget. Veja se o app dele ainda está instalado.":
    "Couldn't reconnect that widget. Check whether its app is still installed.",
  "Widgets de pesquisa": "Search widgets",
  // Gestos, uso diário, acessibilidade
  "Orbit de atalhos": "Shortcut Orbit", "Abrir ao segurar um espaço vazio": "Open when long-pressing an empty spot",
  "Os atalhos aparecem embaixo do dedo, no modelo escolhido. Desligado, segurar abre o menu direto.":
    "Shortcuts appear under your finger, in the chosen style. When off, long-pressing opens the menu directly.",
  "Tempo segurando": "Hold time", "1 segundo": "1 second", "2 segundos": "2 seconds",
  "Modelo do Orbit": "Orbit style", "Atalhos do Orbit": "Orbit shortcuts",
  "Deslizar para cima": "Swipe up", "Deslizar para baixo": "Swipe down",
  "Gaveta de apps": "App drawer", "Pesquisar": "Search", "Abrir o Estúdio": "Open Studio",
  "Bloquear/liberar layout": "Lock/unlock layout", "Toque duplo na tela vazia": "Double-tap on empty screen",
  "Toque duplo": "Double tap", "Dois dedos para cima": "Two fingers up", "Dois dedos para baixo": "Two fingers down",
  "Impede tirar, mover ou agrupar apps da tela inicial sem querer.":
    "Prevents accidentally removing, moving or grouping home-screen apps.",
  "Dicas de gestos": "Gesture tips",
  "Na primeira vez, a tela inicial mostra dicas curtas dos gestos (categorias, orbe, deslizar, dois dedos e segurar). Dá para ver de novo:":
    "The first time, the home screen shows short gesture tips (categories, orb, swipe, two fingers and long-press). You can see them again:",
  "Mostrar as dicas de novo": "Show the tips again",
  "As dicas vão aparecer de novo na tela inicial.": "The tips will show again on the home screen.",
  "Gestos pelas bordas da tela, apertar o aparelho e abrir a barra de notificações precisam de permissões especiais do Android e não estão disponíveis.":
    "Edge-of-screen gestures, squeezing the device and opening the notification shade need special Android permissions and aren't available.",
  "Padrão recomendado": "Recommended default",
  "Um jeito pronto de usar o V-Space: categorias com nome no trilho, relógio, música, faixa de atalhos, gestos e orbe ligados. Seus apps, favoritos, categorias, widgets, papel de parede e acessibilidade ficam como estão.":
    "A ready-made way to use V-Space: named categories on the rail, clock, music, shortcut strip, gestures and orb on. Your apps, favorites, categories, widgets, wallpaper and accessibility stay as they are.",
  "Aplicar o padrão recomendado": "Apply the recommended default", "Desfazer": "Undo",
  "Padrão recomendado aplicado. Dá para desfazer aqui.": "Recommended default applied. You can undo it here.",
  "Voltei para como estava.": "Back to how it was.",
  "Barra de categorias": "Category bar", "Posição da barra de categorias": "Category bar position",
  "Na lateral": "On the side", "Embaixo": "At the bottom",
  "Movimento da barra (toque vai direto; segure e corra o dedo para trocar de pasta)":
    "Bar motion (tap goes straight there; hold and slide your finger to switch folders)",
  "Movimento da barra de categorias": "Category bar motion", "Onda": "Wave", "Salto": "Jump",
  "Segurar cresce e ondula onde está o dedo": "Holding grows and ripples where your finger is",
  "A pasta ativa salta num círculo elevado": "The active folder jumps in a raised circle",
  "Uma pílula clara desliza atrás do ícone": "A light pill slides behind the icon",
  "Nome embaixo do ícone": "Name under the icon", "Nome embaixo do ícone do trilho": "Name under the rail icon",
  "Sempre": "Always", "Só na ativa": "Only on the active one", "Nunca": "Never",
  "Vibrar ao segurar": "Vibrate on long-press",
  "Uma vibração curta quando o aperto longo abre um menu.": "A short vibration when a long-press opens a menu.",
  "Menu de segurar na tela inicial": "Home-screen long-press menu",
  "Escolha o que aparece quando você segura um espaço vazio da tela inicial.":
    "Choose what appears when you long-press an empty spot on the home screen.",
  "Tamanho da fonte": "Font size", "Aumenta os nomes dos apps, das categorias e dos widgets.":
    "Makes app, category and widget names bigger.",
  "Movimento": "Motion", "Como o aparelho": "Follow the device", "Reduzido": "Reduced",
  "Reduzido corta animações e rolagens suaves. “Como o aparelho” segue a preferência do Android.":
    "Reduced cuts animations and smooth scrolling. “Follow the device” follows Android's preference.",
  "Contraste": "Contrast", "Normal": "Normal", "Alto": "High",
  "Alto reforça bordas e textos e escurece mais o papel de parede.":
    "High strengthens borders and text and darkens the wallpaper more.",
  "Leitor de tela e dicas": "Screen reader and tips",
  "Os botões e categorias têm nomes para o TalkBack. Para ver de novo as dicas de gestos da tela inicial, vá em Gestos e menu, aqui nas Configurações.":
    "Buttons and categories have names for TalkBack. To see the home-screen gesture tips again, go to Gestures and menu, here in Settings.",
  // Privacidade, seguro, atalhos, backup, padrão, sobre
  "O que fica no aparelho": "What stays on the device",
  "Seu layout, tema, papel de parede, ícones e temas guardados ficam só neste aparelho. Nada disso é enviado a ninguém, a não ser que você use a conta para guardar o backup.":
    "Your layout, theme, wallpaper, icons and saved themes stay only on this device. None of it is sent to anyone, unless you use the account to store a backup.",
  "Permissões que o V-Space pede": "Permissions V-Space asks for",
  "Cada uma é pedida só quando você usa a função: lista de apps, acesso às notificações (selos e música), contatos (busca), calendário (widget), papel de parede do Android e confirmação do aparelho (Espaço seguro). Você pode tirar qualquer uma nas configurações do Android.":
    "Each one is asked only when you use the feature: app list, notification access (badges and music), contacts (search), calendar (widget), Android wallpaper and device confirmation (Safe space). You can remove any of them in Android settings.",
  "Ler os termos de uso": "Read the terms of use",
  "Uma tela só com os apps que você escolher (banco, governo). Nela o V-Space não mostra widgets, números de notificação nem música. Abre com o desbloqueio do aparelho (digital, PIN ou padrão) e fecha sozinha quando você sai do V-Space.":
    "A screen with only the apps you choose (banking, government). There V-Space shows no widgets, notification counts or music. It opens with your device unlock (fingerprint, PIN or pattern) and closes by itself when you leave V-Space.",
  "Abrir o Espaço seguro": "Open the Safe space",
  "Atalho: deslize com dois dedos para baixo na tela inicial.": "Shortcut: swipe down with two fingers on the home screen.",
  "Faixa de atalhos": "Shortcut strip", "Mostrar na tela inicial": "Show on the home screen",
  "Bateria, Wi-Fi, rede móvel, temperatura (do widget de clima) e volume. Cada um abre a tela certa do aparelho.":
    "Battery, Wi-Fi, mobile network, temperature (from the weather widget) and volume. Each opens the right screen on the device.",
  "Mostrar a faixa de atalhos": "Show the shortcut strip",
  "Permissão da música e dos selos": "Music and badge permission",
  "O player (acima) e o número de notificações nos ícones usam o acesso às notificações do Android.":
    "The player (above) and the notification count on icons use Android's notification access.",
  "Para saber o que está tocando, o Android pede que você libere o V-Space em “Acesso às notificações”. O V-Space usa isso no player, no número dos ícones e na ilha, onde mostra o título e o texto das notificações; nada é guardado nem sai do aparelho.":
    "To know what's playing, Android asks you to allow V-Space in “Notification access”. V-Space uses it in the player, the icon counts and the island, where it shows notification titles and text; nothing is stored or leaves the device.",
  "Liberar o acesso": "Allow access",
  "Acesso liberado. O player aparece sozinho quando algo estiver tocando.":
    "Access allowed. The player appears by itself when something is playing.",
  "Backup do layout e do tema": "Layout and theme backup",
  "Guarda a tela inicial, o dock, as pastas, os widgets e o tema num arquivo. Você escolhe onde salvar. O papel de parede não entra no backup.":
    "Saves the home screen, dock, folders, widgets and theme to a file. You choose where to save it. The wallpaper isn't included.",
  "Salvar backup": "Save backup", "Restaurar backup": "Restore backup",
  "Backup salvo.": "Backup saved.", "Não salvei o backup.": "I didn't save the backup.",
  "Não consegui salvar o backup agora.": "Couldn't save the backup right now.",
  "Esse arquivo não é um backup do V-Space.": "That file isn't a V-Space backup.",
  "Não consegui ler o arquivo.": "Couldn't read the file.", "Backup restaurado.": "Backup restored.",
  "Recomeçar": "Start over", "Isso refaz a tela inicial do zero (o tema continua). Seus apps não são apagados.":
    "This rebuilds the home screen from scratch (the theme stays). Your apps aren't deleted.",
  "Refazer": "Rebuild", "Refazer a tela inicial": "Rebuild the home screen",
  "Tela inicial refeita.": "Home screen rebuilt.",
  "Não consegui conferir agora.": "Couldn't check right now.",
  "O V-Space é o launcher padrão deste celular.": "V-Space is this phone's default launcher.",
  "O V-Space ainda não é o launcher padrão.": "V-Space isn't the default launcher yet.",
  "Tornar padrão": "Make default", "Voltar ao launcher anterior": "Go back to the previous launcher",
  "Seu layout fica guardado: ao voltar para o V-Space, está tudo como você deixou.":
    "Your layout is saved: when you come back to V-Space, everything is as you left it.",
  "Procurar atualização": "Check for updates", "Rever a apresentação": "Watch the tour again",
  "Termos de uso": "Terms of use", "Enviar feedback": "Send feedback", "Reportar um erro": "Report a bug",
  "O launcher da suíte Vetorial. Sua tela inicial, do seu jeito. Nesta fase está em testes (beta): conte o que achou ou o que deu errado, isso nos ajuda a melhorar. Versão":
    "The Vetorial suite launcher. Your home screen, your way. At this stage it's in testing (beta): tell us what you think or what went wrong — it helps us improve. Version",
  "de desenvolvimento": "development build",
  "Idioma": "Language", "Idioma da interface": "Interface language",
  "Português continua o padrão. Ao trocar, o V-Space recarrega já no idioma novo.":
    "Portuguese stays the default. When you switch, V-Space reloads in the new language.",
});

// Apresentação (tour, permissões e termos)
Object.assign(TRADUCOES, {
  "Bem-vindo ao V-Space": "Welcome to V-Space",
  "A tela inicial do seu celular, feita para ficar do seu jeito.": "Your phone's home screen, made to be your way.",
  "Deslize ou toque em Próximo para conhecer as funções.": "Swipe or tap Next to see the features.",
  "Você pode rever esta apresentação no Estúdio, em Sobre.": "You can watch this tour again in Studio, under About.",
  "Tela inicial e dock": "Home screen and dock",
  "Widgets e favoritos na tela, os outros apps em categorias no trilho da lateral. Se preferir, volte à grade de apps com dock e pastas.":
    "Widgets and favorites on screen, other apps in categories on the side rail. If you prefer, go back to the app grid with dock and folders.",
  "Segure um app para ver as opções: pôr no dock, agrupar em pasta, ocultar ou desinstalar.":
    "Long-press an app to see options: put it in the dock, group it into a folder, hide or uninstall it.",
  "Deslize para o lado para trocar de página.": "Swipe sideways to change pages.",
  "Categorias inteligentes": "Smart categories",
  "Seus apps separados em Social, Jogos, Finanças, Produtividade e mais, em um toque.":
    "Your apps split into Social, Games, Finance, Productivity and more, one tap away.",
  "Toque no ícone de brilho do trilho (Organizar com IA): você vê o que vai mudar antes de aplicar, e dá para desfazer.":
    "Tap the sparkle icon on the rail (Organize with AI): you see what will change before applying, and you can undo it.",
  "Segure um app para favoritar ou mover de categoria. O que você mexe à mão a IA não troca.":
    "Long-press an app to favorite it or move it to another category. What you change by hand, the AI won't touch.",
  "A barra lateral tem três movimentos para escolher no Estúdio: Onda, Salto e Pílula. Segure e corra o dedo por ela para trocar de pasta.":
    "The side bar has three motions to choose in Studio: Wave, Jump and Pill. Hold and slide your finger along it to switch folders.",
  "Para organizar, só os nomes dos apps vão para a IA.": "To organize, only app names go to the AI.",
  "Gaveta e busca": "Drawer and search",
  "Todos os apps em ordem alfabética, com busca por nome e as letras na lateral.":
    "All apps in alphabetical order, with name search and letters on the side.",
  "Deslize para cima na tela inicial ou toque em Todos os apps.": "Swipe up on the home screen or tap All apps.",
  "Digite para achar um app na hora, mesmo sem acento.": "Type to find an app instantly, even without accents.",
  "Veja a tela inicial em miniatura enquanto muda cenas, cores, formato e pacote dos ícones, cantos, dock, pastas, a grade e o papel de parede (foto da galeria, com desfoque e escurecimento), e guarde tudo em um backup.":
    "See the home screen in miniature while you change scenes, colors, icon shape and pack, corners, dock, folders, the grid and the wallpaper (gallery photo, with blur and darkening), and save it all in a backup.",
  "Segure um espaço vazio por 1 segundo para abrir o orbe de atalhos; o botão Menu mostra papel de parede, ícones e grade. O pincel abre o Estúdio.":
    "Long-press an empty spot for 1 second to open the shortcut orb; the Menu button shows wallpaper, icons and grid. The brush opens Studio.",
  "Escolha um tema pronto ou ajuste cada detalhe.": "Pick a ready-made theme or adjust every detail.",
  "Relógio digital ou analógico, clima, bateria e agenda soltos na tela inicial, no lugar e no tamanho que você quiser, com estilo vidro, fosco, sólido ou transparente.":
    "Digital or analog clock, weather, battery and calendar loose on the home screen, where and at the size you want, in glass, frosted, solid or transparent style.",
  "Em Widgets (Estúdio ou menu da tela vazia) você vê a prévia e o tamanho antes de colocar.":
    "In Widgets (Studio or the empty-screen menu) you see the preview and size before placing one.",
  "Segure um widget para mover, puxar as bordas e mudar o estilo.": "Long-press a widget to move it, pull its edges and change its style.",
  "O clima pede o nome da cidade. A agenda pede permissão para ler seus compromissos, só leitura.":
    "Weather asks for the city name. The calendar asks permission to read your events, read-only.",
  "O que está tocando aparece entre os widgets e os favoritos, com voltar, pausar e avançar. Em cima, atalhos para bateria, Wi-Fi, rede, temperatura e volume.":
    "What's playing appears between widgets and favorites, with previous, pause and next. At the top, shortcuts for battery, Wi-Fi, network, temperature and volume.",
  "O player precisa do acesso às notificações do Android (você libera em Estúdio › Início › Música e atalhos). O mesmo acesso mostra o número de notificações nos ícones e as notificações na ilha.":
    "The player needs Android notification access (you allow it in Studio › Home › Music and shortcuts). The same access shows notification counts on icons and notifications in the island.",
  "Dá para desligar o player e a faixa de atalhos no mesmo lugar. E se a música parar e o player ficar, arraste ele para o lado para tirar da tela inicial: ele volta quando tocar de novo.":
    "You can turn off the player and the shortcut strip in the same place. And if the music stops and the player stays, swipe it sideways to remove it from the home screen: it comes back when music plays again.",
  "A ilha do alto": "The island at the top",
  "A ilha preta com os olhinhos mostra a música que está tocando, a corrida ou a entrega a caminho e os recados que acabaram de chegar — na tela inicial e, se você liberar, por cima dos outros apps, do mesmo jeitinho.":
    "The black island with the little eyes shows the music playing, the ride or delivery on its way and messages that just arrived — on the home screen and, if you allow it, over other apps, just the same.",
  "Toque na ilha para abrir o painel dela: player, recados, responder e marcar como lido.":
    "Tap the island to open its panel: player, messages, reply and mark as read.",
  "Arraste um item para a direita para tirar da ilha; arraste para baixo num recado para responder.":
    "Swipe an item right to remove it from the island; swipe down on a message to reply.",
  "Segure a ilha por um instante para personalizar formato e carinha vendo o resultado na hora (também fica no Estúdio, em Visual).":
    "Long-press the island for a moment to customize its shape and face seeing the result right away (it's also in Studio, under Look).",
  "No computador também": "On the computer too",
  "No Windows e no Linux o V-Space é a tela de início em tela cheia: programas, pastas-portais, recentes e ajustes do sistema à mão, com saída fácil (F11 ou Esc) e sem substituir a área de trabalho.":
    "On Windows and Linux, V-Space is a full-screen start screen: programs, portal folders, recents and system settings at hand, with an easy exit (F11 or Esc) and without replacing your desktop.",
  "Segure um espaço vazio: a roda do Orbit abre; arraste para uma fatia e solte para entrar, soltar fora cancela. As teclas 1 a 9 escolhem direto.":
    "Long-press an empty spot: the Orbit wheel opens; drag to a slice and release to enter, releasing outside cancels. Keys 1 to 9 pick directly.",
  "A busca calcula, acha pastas e ajustes do sistema; Enter abre o melhor resultado.":
    "Search calculates, finds folders and system settings; Enter opens the best result.",
  "No botão Perfis, um clique troca o visual inteiro (Trabalho, Jogo, Noite, Grade clássica) sem mexer nos seus apps.":
    "In the Profiles button, one click swaps the whole look (Work, Game, Night, Classic grid) without touching your apps.",
  "A ilha guarda o foco de 25 minutos e acende quando chega algo que você ainda não viu.":
    "The island keeps your 25-minute focus and lights up when something you haven't seen arrives.",
  "Uma tela só com os apps de banco e governo que você escolher, sem widgets, números de notificação nem música. Abre com o desbloqueio do aparelho.":
    "A screen with only the banking and government apps you choose, no widgets, notification counts or music. It opens with your device unlock.",
  "Deslize com dois dedos para baixo na tela inicial, ou abra em Estúdio › Configurações › Privacidade e segurança.":
    "Swipe down with two fingers on the home screen, or open it in Studio › Settings › Privacy and security.",
  "Ela fecha sozinha quando você sai do V-Space.": "It closes by itself when you leave V-Space.",
  "Sempre dá para voltar": "You can always go back",
  "Se você quiser, volta para o launcher que usava antes em dois toques, sem perder nada do seu celular.":
    "If you want, go back to the launcher you used before in two taps, without losing anything on your phone.",
  "Estúdio › Configurações › Launcher padrão.": "Studio › Settings › Default launcher.",
  "Seu layout fica guardado: ao voltar para o V-Space, está tudo lá.":
    "Your layout is saved: when you come back to V-Space, everything is there.",
  "Permissões": "Permissions", "Toque em Permitir em cada uma. Veja para que serve antes.":
    "Tap Allow on each one. See what it's for first.",
  "Liberado": "Allowed", "Permitir": "Allow",
  "V-Space como tela inicial": "V-Space as home screen",
  "Para o botão Início abrir o V-Space. O Android mostra uma caixa para você escolher, e dá para voltar ao anterior quando quiser.":
    "So the Home button opens V-Space. Android shows a box for you to choose, and you can go back to the previous one whenever you want.",
  "Acesso às notificações": "Notification access",
  "Para a ilha mostrar música, corridas e mensagens (e você responder por ela), e para o número nos ícones. O texto aparece só na tela: não é guardado nem sai do aparelho.":
    "So the island can show music, rides and messages (and you can reply from it), and for the count on icons. The text appears only on screen: it isn't stored or sent anywhere.",
  "Aparecer sobre outros apps": "Appear over other apps",
  "Para a ilha continuar visível quando você está em outro app, com música, corrida e mensagens. Ela só aparece quando há algo para mostrar, e dá para desligar em Estúdio › Visual › Ilha.":
    "So the island stays visible when you're in another app, with music, rides and messages. It only appears when there's something to show, and you can turn it off in Studio › Look › Island.",
  "Contatos": "Contacts", "Para achar uma pessoa pela pesquisa. A busca é no aparelho; nada é guardado nem enviado.":
    "To find a person through search. The search is on the device; nothing is stored or sent.",
  "Agenda": "Calendar", "Para o widget Agenda mostrar os próximos compromissos. Só leitura, nada sai do aparelho.":
    "So the Calendar widget can show upcoming events. Read-only, nothing leaves the device.",
  "Instalar atualizações": "Install updates", "Para o V-Space se atualizar por dentro, pelo botão Atualizar.":
    "So V-Space can update itself from inside, with the Update button.",
  "Se o Android não deixar ligar: abra as informações do app V-Space, toque nos três pontinhos e em “Permitir configurações restritas”.":
    "If Android won't let you turn it on: open the V-Space app info, tap the three dots and “Allow restricted settings”.",
  "A lista de apps instalados (para mostrar seus apps) e a internet (clima, atualizações e “Organizar com IA”) já vêm liberadas. A lista fica no aparelho; em “Organizar com IA” vão só os nomes dos apps, quando você toca no botão.":
    "The installed-apps list (to show your apps) and internet (weather, updates and “Organize with AI”) are already allowed. The list stays on the device; in “Organize with AI” only app names are sent, when you tap the button.",
  "Lista de apps instalados": "Installed apps list",
  "Li e aceito os termos de uso do V-Space.": "I have read and accept the V-Space terms of use.",
  "Aceitar e continuar": "Accept and continue",
  "1. O que é o V-Space": "1. What V-Space is",
  "O V-Space é um launcher (tela inicial) da Vetorial Tech para Android. Nesta fase ele está em testes (beta): pode ter erros e mudar sem aviso.":
    "V-Space is a Vetorial Tech launcher (home screen) for Android. At this stage it is in testing (beta): it may have bugs and change without notice.",
  "2. Seus apps": "2. Your apps",
  "Para mostrar os seus apps, o V-Space lê a lista de aplicativos instalados no aparelho. Essa lista fica só no aparelho. A única exceção é quando você toca em “Organizar com IA”: aí os NOMES dos apps e das categorias são enviados ao servidor da Vetorial Tech e a um serviço de inteligência artificial de terceiros, só para sugerir em qual categoria cada app fica. Nada é guardado pela Vetorial Tech e nenhum dado pessoal vai junto. Sem tocar nesse botão, nada sai do aparelho.":
    "To show your apps, V-Space reads the list of apps installed on the device. That list stays only on the device. The only exception is when you tap “Organize with AI”: then the NAMES of apps and categories are sent to the Vetorial Tech server and to a third-party artificial intelligence service, only to suggest which category each app belongs to. Nothing is stored by Vetorial Tech and no personal data goes along. Without tapping that button, nothing leaves the device.",
  "3. Mudanças no aparelho": "3. Changes on the device",
  "Desinstalar um app é sempre uma ação que você confirma; quem remove é o próprio Android, que também pede a sua confirmação. Ocultar e tirar da tela não apaga nada.":
    "Uninstalling an app is always an action you confirm; Android itself removes it and also asks for your confirmation. Hiding and removing from the screen deletes nothing.",
  "4. Permissões": "4. Permissions",
  "O V-Space só usa as permissões explicadas na tela anterior, para o fim descrito. Você pode retirá-las a qualquer momento nas configurações do aparelho; algumas funções deixam de funcionar sem elas.":
    "V-Space only uses the permissions explained on the previous screen, for the purpose described. You can withdraw them at any time in the device settings; some features stop working without them.",
  "5. Privacidade": "5. Privacy",
  "Para usar o app você entra com o Vetorial ID, a conta única da Vetorial Tech: guardamos o seu e-mail e nome nos servidores da Vetorial Tech só para a conta funcionar, e o app guarda no aparelho um código de acesso (que sai quando você toca em Sair da conta). O layout e o tema ficam guardados no aparelho. O backup é um arquivo que você escolhe onde salvar. O V-Space não usa conta. Só envia algo à internet se você adicionar o widget de Clima: o nome da cidade e o ponto no mapa vão ao serviço Open-Meteo para buscar o tempo, e as atualizações do app são consultadas no servidor da Vetorial Tech e no GitHub. O acesso às notificações, se você liberar, serve para ler o que está tocando, contar as notificações de cada app (o selo no ícone) mostrar o título e o texto delas na ilha e, só quando você toca, responder ou marcar como lida (quem envia a resposta é o próprio app da mensagem); o V-Space não guarda nem envia nada disso, e você pode desligar as notificações da ilha em Estúdio › Visual. Os contatos, se você liberar, são consultados só quando você pesquisa um nome, no aparelho. A agenda é apenas lida, no aparelho.":
    "To use the app you sign in with Vetorial ID, Vetorial Tech's single account: we store your email and name on Vetorial Tech servers only for the account to work, and the app stores an access code on the device (removed when you tap Sign out). Layout and theme are stored on the device. The backup is a file you choose where to save. V-Space doesn't use an account otherwise. It only sends something to the internet if you add the Weather widget: the city name and map point go to the Open-Meteo service to fetch the weather, and app updates are checked on the Vetorial Tech server and on GitHub. Notification access, if you allow it, is used to read what's playing, count each app's notifications (the badge on the icon), show their title and text in the island and, only when you tap, reply or mark as read (the message app itself sends the reply); V-Space stores and sends none of that, and you can turn off island notifications in Studio › Look. Contacts, if you allow them, are queried only when you search a name, on the device. The calendar is only read, on the device.",
  "6. Garantias": "6. Warranties",
  "O V-Space é oferecido como está. A Vetorial Tech não se responsabiliza por perdas decorrentes do uso; mantenha um backup do seu layout.":
    "V-Space is offered as is. Vetorial Tech is not responsible for losses arising from use; keep a backup of your layout.",
  "7. Mudanças": "7. Changes",
  "Estes termos podem mudar. Quando mudarem, o V-Space pede que você aceite de novo antes de continuar.":
    "These terms may change. When they do, V-Space asks you to accept again before continuing.",
});

// Widgets, dicas, Orbit e avisos
Object.assign(TRADUCOES, {
  "Relógio digital": "Digital clock", "Relógio analógico": "Analog clock", "Calendário do mês": "Month calendar",
  "Contagem regressiva": "Countdown", "Frase do dia": "Quote of the day", "Foco (Pomodoro)": "Focus (Pomodoro)",
  "Horas pelo mundo": "World clock", "Relógio alto": "Tall clock", "Relógio compacto": "Compact clock",
  "Relógio de vidro": "Glass clock", "Relógio editorial": "Editorial clock", "Hora empilhada": "Stacked time",
  "Relógio de cartões": "Card clock", "Relógio grande": "Big clock", "Relógio e agenda": "Clock and calendar",
  "Relógio e clima": "Clock and weather", "Relógio analógico largo": "Wide analog clock",
  "Progresso do dia": "Day progress", "Saudação": "Greeting", "Num relance": "At a glance",
  "Pesquisa global": "Global search", "Mês e dia": "Month and day", "Próximos eventos": "Upcoming events",
  "Saúde da bateria": "Battery health", "Linha de status": "Status line", "Tipo de clima": "Weather type",
  "Previsão": "Forecast", "Clima por hora": "Hourly weather", "Órbita": "Orbit",
  "Música · Capa": "Music · Cover", "Música · Compacto": "Music · Compact", "Música · Disco": "Music · Disc",
  "Música · Tocando": "Music · Playing", "Música · Brilho": "Music · Glow", "Widget de app": "App widget",
  "Clima": "Weather", "Bateria": "Battery", "Notas": "Notes", "Nota": "Note",
  "Céu limpo": "Clear sky", "Noite limpa": "Clear night", "Poucas nuvens": "Partly cloudy",
  "Tempo instável": "Unsettled weather", "Sem clima agora.": "No weather right now.",
  "Carregando o clima…": "Loading weather…", "Sem previsão agora.": "No forecast right now.",
  "Boa madrugada": "Good early morning", "Bom dia": "Good morning", "Boa tarde": "Good afternoon",
  "Boa noite": "Good evening", "Dia todo": "All day", "Meu evento": "My event",
  "Carga da bateria": "Battery charge", "Bateria baixa": "Low battery", "Na bateria": "On battery",
  "Bateria indisponível.": "Battery unavailable.", "Tentar de novo": "Try again",
  "Permitir agenda": "Allow calendar", "Carregando…": "Loading…",
  "Para mostrar seus próximos compromissos, o V-Space precisa ler a sua agenda. Ele só lê, nunca altera, e nada sai do aparelho.":
    "To show your upcoming events, V-Space needs to read your calendar. It only reads, never changes, and nothing leaves the device.",
  "Nada marcado para hoje e amanhã.": "Nothing scheduled for today and tomorrow.",
  "Segure o widget e toque em Editar para escrever.": "Long-press the widget and tap Edit to write.",
  "Segure o widget para escolher a data.": "Long-press the widget to choose the date.",
  "é o dia!": "is the day!", "Zerar o tempo": "Reset the timer",
  "Arraste para mover": "Drag to move",
  "Puxe as alças nas bordas para mudar o tamanho · a seta volta para mover":
    "Pull the handles on the edges to resize · the arrow goes back to moving",
  "Redimensionar": "Resize", "Personalizar": "Customize", "Cor, fundo e cantos": "Color, background and corners",
  "Ajustes": "Settings", "Mais": "More", "Aparência deste widget": "This widget's appearance",
  "Sombra": "Shadow", "Restaurar padrão": "Restore default", "Texto da nota": "Note text",
  "Este widget não tem ajustes próprios. A unidade de temperatura e o primeiro dia da semana ficam em Estúdio › Widgets › Preferências.":
    "This widget has no settings of its own. Temperature unit and first day of the week are in Studio › Widgets › Preferences.",
  "Mover para baixo": "Move down", "Mover para cima": "Move up", "Renomear": "Rename",
  "Estilo dos widgets": "Widget style", "Todos de uma vez": "All at once",
  "Muda a aparência de todos os widgets da tela inicial.": "Changes the appearance of every home-screen widget.",
  "Estilo do widget": "Widget style", "Espaço interno": "Inner spacing",
  "Estilo de todos os widgets": "Style of all widgets", "Voltar para mover": "Back to moving",
  "Widget de outro app": "Another app's widget", "Widget do V-Space": "V-Space widget",
  "Mais estreito": "Narrower", "Mais baixo": "Shorter", "Sua cidade": "Your city",
  "Um passo pequeno hoje ainda é um passo.": "A small step today is still a step.",
  "Comece pelo mais simples e o resto se organiza.": "Start with the simplest thing and the rest falls into place.",
  "Descansar também faz parte do trabalho.": "Resting is part of the work too.",
  "O que você repete todo dia vira quem você é.": "What you repeat every day becomes who you are.",
  "Foco em uma coisa de cada vez.": "Focus on one thing at a time.",
  "Hoje é um bom dia para terminar algo.": "Today is a good day to finish something.",
  "Pergunte, teste, ajuste, siga.": "Ask, test, adjust, keep going.",
  "Feito é melhor do que perfeito.": "Done is better than perfect.",
  "Cuide de quem cuida de você.": "Take care of who takes care of you.",
  "Água, ar e uma pausa: reinicia a cabeça.": "Water, air and a break: reset your head.",
  "Quem planeja o dia tem mais dia.": "Who plans the day gets more day.",
  "Pequenas vitórias somam grandes resultados.": "Small wins add up to big results.",
  "Sua versão de amanhã agradece o que você fizer hoje.": "Tomorrow's you thanks you for what you do today.",
  "Calma também é velocidade.": "Calm is speed too.",
  "Aprender devagar ainda é aprender.": "Learning slowly is still learning.",
  "Organize a bagunça e a ideia aparece.": "Organize the mess and the idea appears.",
  "O melhor momento para começar é agora.": "The best time to start is now.",
  "Gentileza não custa nada e vale muito.": "Kindness costs nothing and is worth a lot.",
  "Respire fundo e volte para o que importa.": "Breathe deep and come back to what matters.",
  "Todo grande projeto começou com uma lista.": "Every big project started with a list.",
  "Errar faz parte; desistir é opcional.": "Mistakes are part of it; giving up is optional.",
  "Menos telas, mais vida real por uns minutos.": "Fewer screens, more real life for a few minutes.",
  "Celebre o que já deu certo esta semana.": "Celebrate what already went right this week.",
  "Boas ideias gostam de caderno aberto.": "Good ideas like an open notebook.",
  "Consistência vence empolgação.": "Consistency beats excitement.",
  "Dê um passo, depois outro.": "Take one step, then another.",
  "Hoje: uma tarefa que você vem adiando.": "Today: a task you've been putting off.",
  "Quem escuta bem resolve melhor.": "Good listeners solve better.",
  "Sua energia é limitada: escolha onde gastar.": "Your energy is limited: choose where to spend it.",
  "O dia rende mais com a primeira hora bem usada.": "The day yields more with the first hour well used.",
  "Sorrir de manhã muda o resto do dia.": "Smiling in the morning changes the rest of the day.",
  "Deslize para o lado": "Swipe sideways",
  "Passe o dedo para a esquerda ou direita para trocar de categoria. O nome da categoria ativa fica no trilho.":
    "Slide your finger left or right to switch categories. The active category's name stays on the rail.",
  "Segure um espaço vazio": "Long-press an empty spot",
  "Segurar a tela vazia abre a roda de atalhos: widgets, papel de parede, pesquisa e o Estúdio.":
    "Long-pressing the empty screen opens the shortcut wheel: widgets, wallpaper, search and Studio.",
  "Deslizar para cima abre todos os apps (ou a pesquisa, se você mudar em Estúdio › Gestos).":
    "Swiping up opens all apps (or search, if you change it in Studio › Gestures).",
  "Deslizar com dois dedos para baixo abre o Espaço seguro, para banco e governo.":
    "Swiping down with two fingers opens the Safe space, for banking and government.",
  "Segure um app ou widget": "Long-press an app or widget",
  "Segurar abre as opções: mover, agrupar, ocultar, redimensionar ou remover.":
    "Long-pressing opens options: move, group, hide, resize or remove.",
  "Segure, arraste para a direção e solte": "Hold, drag in a direction and release",
  "Círculo em volta do dedo": "Circle around your finger", "Arco aberto para cima": "Arc open upward",
  "Cartão com nomes por extenso": "Card with full names", "Painel de ícones, 3 por linha": "Icon panel, 3 per row",
  "Fechar atalhos": "Close shortcuts",
  "Arraste para uma fatia e solte · fora cancela · teclas 1–9": "Drag to a slice and release · outside cancels · keys 1–9",
  "Arraste para uma direção e solte": "Drag in a direction and release",
  "A atualização funciona no app instalado.": "Updates work in the installed app.",
  "Você já está na versão mais nova.": "You're already on the newest version.",
  "Não consegui consultar agora.": "Couldn't check right now.",
  "Não consegui ler a lista de apps.": "Couldn't read the app list.",
  "O Espaço seguro é só do Android por enquanto — no computador ele ainda não confirma quem é você.":
    "The Safe space is Android-only for now — on the computer it can't confirm it's you yet.",
  "Não consegui confirmar que é você.": "Couldn't confirm it's you.",
  "Visual de antes do perfil restaurado.": "Look from before the profile restored.",
  "Toque nos apps que ficam na tela inicial.": "Tap the apps that stay on the home screen.",
  "Salvar favoritos": "Save favorites", "O máximo é 16 favoritos.": "The maximum is 16 favorites.",
  "Toque nos apps que vão para esta categoria.": "Tap the apps that go into this category.",
  "Mover para cá": "Move here", "Limite de categorias atingido.": "Category limit reached.",
  "Não consegui abrir o navegador.": "Couldn't open the browser.",
  "Não consegui abrir o app.": "Couldn't open the app.",
  "Não consegui abrir as informações.": "Couldn't open the info.",
  "O dock já tem 5 apps. Tire um para colocar outro.": "The dock already has 5 apps. Remove one to add another.",
  "A tela inicial está cheia.": "The home screen is full.",
  "App oculto. Para mostrar de novo: Estúdio › Gaveta.": "App hidden. To show it again: Studio › Drawer.",
  "Esse app não pode ser desinstalado aqui.": "This app can't be uninstalled here.",
  "Não consegui mexer na janela.": "Couldn't move the window.",
  "Não consegui abrir essa pasta.": "Couldn't open that folder.",
  "Não consegui abrir os ajustes do sistema.": "Couldn't open system settings.",
  "A IA demorou demais para responder.": "The AI took too long to answer.",
  "Não consegui organizar agora.": "Couldn't organize right now.",
  "Atualização do V-Space": "V-Space update", "Andamento do download": "Download progress",
  "Não consegui baixar agora.": "Couldn't download right now.",
  "Não consegui baixar a atualização.": "Couldn't download the update.",
  "Não consegui instalar agora.": "Couldn't install right now.",
  "Atualizar": "Update", "Instalar": "Install", "Baixando…": "Downloading…",
});

// Busca de ajustes e nomes de estilos
Object.assign(TRADUCOES, {
  "As cores vêm de": "Colors come from", "Visual · Cores": "Look · Colors",
  "Colunas e linhas": "Columns and rows", "Início · Disposição": "Home · Layout",
  "Relógio na tela inicial": "Home-screen clock", "Visual · Relógio": "Look · Clock",
  "Forma do ícone": "Icon shape", "Início · Ícones": "Home · Icons", "Cor do ícone": "Icon color",
  "Tamanho do ícone e nomes": "Icon size and names", "Cantos arredondados": "Rounded corners",
  "Início · Superfície e dock": "Home · Surface and dock", "Estilo do dock": "Dock style",
  "Estilo das pastas": "Folder style", "Tela inicial: categorias ou grade": "Home screen: categories or grid",
  "Início · Modo da tela": "Home · Screen mode", "Suas categorias": "Your categories",
  "Início · Categorias": "Home · Categories", "Aplicativos · Gaveta": "Apps · Drawer",
  "Apps ocultos": "Hidden apps", "Aplicativos · Ocultos": "Apps · Hidden",
  "Visual · Fundo e papel": "Look · Background and wallpaper",
  "Desfoque, escurecimento, cor e vinheta": "Blur, darkening, color and vignette",
  "Visual · Ajustar o papel": "Look · Adjust wallpaper", "Widgets · Adicionar": "Widgets · Add",
  "Gerenciar widgets": "Manage widgets", "Widgets · Na tela": "Widgets · On screen",
  "Vetorial ID (conta)": "Vetorial ID (account)", "Configurações · Conta": "Settings · Account",
  "Gesto de deslizar para cima": "Swipe-up gesture", "Configurações · Gestos e menu": "Settings · Gestures and menu",
  "Faixa de atalhos (Wi-Fi, volume, bateria)": "Shortcut strip (Wi-Fi, volume, battery)",
  "Início · Música e atalhos": "Home · Music and shortcuts",
  "Player de música na tela inicial": "Home-screen music player",
  "Backup e restauração": "Backup and restore", "Configurações · Backup": "Settings · Backup",
  "Saturação das cores dos ícones": "Icon color saturation",
  "Unidade de temperatura e semana": "Temperature unit and week",
  "Widgets · Preferências": "Widgets · Preferences", "Gestos da tela inicial": "Home-screen gestures",
  "Personalizar o menu de segurar": "Customize the long-press menu",
  "Configurações · Privacidade e segurança": "Settings · Privacy and security",
  "Configurações · Uso diário": "Settings · Daily use", "Visual · Meus temas": "Look · My themes",
  "Compartilhar e importar tema": "Share and import theme",
  "Superfície (vidro, acrílico, cor)": "Surface (glass, acrylic, color)",
  "Abrir pasta como janela": "Open folder as window", "Aplicativos · Ícone de cada app": "Apps · Each app's icon",
  "Ordem da gaveta": "Drawer order", "Espaço seguro (banco e governo)": "Safe space (banking and government)",
  "Configurações · Launcher padrão": "Settings · Default launcher",
  "Configurações · Sobre e ajuda": "Settings · About and help", "Sobre o V-Space": "About V-Space",
  "Fundo e cenas": "Background and scenes", "Estilos, fontes e cores do relógio": "Clock styles, fonts and colors",
  "Ilha no alto da tela": "Island at the top of the screen", "Visual · Ilha": "Look · Island",
  "Luz do dia no papel": "Daylight on the wallpaper", "Papéis favoritos": "Favorite wallpapers",
  "Fontes do papel e aplicar no Android": "Wallpaper sources and apply on Android",
  "Papel diário": "Daily wallpaper", "Selos e ponto em app novo": "Badges and dot on new apps",
  "Aplicativos · Selos e novidades": "Apps · Badges and new apps",
  "Acessibilidade: fonte, movimento e contraste": "Accessibility: font, motion and contrast",
  "Configurações · Acessibilidade": "Settings · Accessibility",
  "Rótulos do trilho de categorias": "Category rail labels",
  "Movimento do trilho: Onda, Salto ou Pílula": "Rail motion: Wave, Jump or Pill",
  "Visão geral das configurações": "Settings overview", "Configurações · Visão geral": "Settings · Overview",
  "Idioma / Language": "Language / Idioma",
  "Dois tons": "Two tones", "Sombra longa": "Long shadow", "Retrô": "Retro", "Cartões": "Cards",
  "Por extenso": "Written out", "Analógico": "Analog", "Analógico mínimo": "Minimal analog",
  "Analógico com números": "Analog with numbers", "Romano": "Roman", "Pontos": "Dots",
  "Melhorou": "Improved", "Corrigido": "Fixed",
});

// Cobertura final das telas (seguro, recuperação, organizar, atualização)
Object.assign(TRADUCOES, {
  "Aqui só aparecem os apps que você escolheu. O V-Space não mostra widgets, números de notificação nem música neste espaço.":
    "Only the apps you chose appear here. V-Space shows no widgets, notification counts or music in this space.",
  "O acesso às notificações do V-Space está ligado no Android. Para o máximo de proteção, desligue em Estúdio › Início › Música e atalhos.":
    "V-Space notification access is on in Android. For maximum protection, turn it off in Studio › Home › Music and shortcuts.",
  "Sair do Espaço seguro": "Leave the Safe space", "Escolher apps": "Choose apps",
  "Nenhum app escolhido ainda.": "No apps chosen yet.",
  "Como você quer provar que é você?": "How do you want to prove it's you?",
  "Essa conta foi criada antes da recuperação por senha de 6 números. Entre com a senha e cadastre a recuperação em Minha conta.":
    "This account was created before 6-digit recovery passwords. Sign in with your password and set up recovery in My account.",
  "Senha nova (mínimo 8 caracteres)": "New password (minimum 8 characters)",
  "Usar a senha de recuperação (6 números)": "Use the recovery password (6 digits)",
  "Já está tudo no lugar certo.": "Everything is already in the right place.",
  "Organizando seus apps… (até 30 segundos)": "Organizing your apps… (up to 30 seconds)",
  "Organizar pelo aparelho, sem IA": "Organize on the device, without AI",
  "Seus apps em ordem em segundos. Só os nomes dos apps são analisados; o que você mudou à mão não é mexido.":
    "Your apps sorted in seconds. Only app names are analyzed; what you changed by hand isn't touched.",
  "Pronta para instalar. O Android vai pedir a sua confirmação.":
    "Ready to install. Android will ask for your confirmation.",
  "Depois": "Later",
  "Quer achar contatos aqui também? O Android vai pedir para o V-Space ver seus contatos. A busca é feita no aparelho; nada é guardado nem enviado.":
    "Want to find contacts here too? Android will ask to let V-Space see your contacts. The search happens on the device; nothing is stored or sent.",
  "São os widgets de verdade dos apps instalados (Agenda, Bem-estar Digital…). O Android pode pedir permissão ao adicionar. Segure um deles na tela inicial para mover, mudar o tamanho ou remover.":
    "These are the real widgets from installed apps (Calendar, Digital Wellbeing…). Android may ask permission when adding one. Long-press one on the home screen to move, resize or remove it.",
  "Vale para os widgets de verdade dos apps instalados. A temperatura vale para todos os widgets de clima; ao mudar, abra a tela inicial de novo para atualizar.":
    "Applies to real widgets from installed apps. Temperature applies to all weather widgets; after changing it, open the home screen again to refresh.",
  "Toque numa opção": "Tap an option", "Vídeos": "Videos", "Área de trabalho": "Desktop",
  "Ícone": "Icon", "O que contém": "What it contains", "Desinstalar": "Uninstall",
  "Detalhes": "Details", "Desligada": "Off", "Ligada": "On",
  "Fonte do relógio": "Clock font", "Modelo do relógio": "Clock style",
  "Brasília": "Brasília", "Nova York": "New York", "Tóquio": "Tokyo",
  "Reunião da equipe": "Team meeting", "Almoço": "Lunch", "Pagar fatura": "Pay the bill",
  "janeiro": "January", "fevereiro": "February", "março": "March", "abril": "April",
  "maio": "May", "junho": "June", "julho": "July", "agosto": "August",
  "setembro": "September", "outubro": "October", "novembro": "November", "dezembro": "December",
  "domingo": "Sunday", "segunda-feira": "Monday", "terça-feira": "Tuesday",
  "quarta-feira": "Wednesday", "quinta-feira": "Thursday", "sexta-feira": "Friday", "sábado": "Saturday",
});

const PADROES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Pesquisar em (\d+) apps$/, (m) => `Search in ${m[1]} apps`],
  [/^Ir para a letra (.+)$/, (m) => `Go to letter ${m[1]}`],
  [/^Ir para a página (\d+)$/, (m) => `Go to page ${m[1]}`],
  [/^Tela (\d+) de (\d+)$/, (m) => `Screen ${m[1]} of ${m[2]}`],
  [/^Permitir: (.+)$/, (m) => `Allow: ${traduzir(m[1]!, "en")}`],
  [/^Mostrar no menu: (.+)$/, (m) => `Show in menu: ${traduzir(m[1]!, "en")}`],
  [/^Usar tema (.+)$/, (m) => `Use theme ${m[1]}`],
  [/^Apagar tema (.+)$/, (m) => `Delete theme ${m[1]}`],
  [/^Tema (.+) aplicado\.$/, (m) => `Theme ${m[1]} applied.`],
  [/^Trocar ícone de (.+)$/, (m) => `Change ${m[1]}'s icon`],
  [/^Restaurar ícone de (.+)$/, (m) => `Restore ${m[1]}'s icon`],
  [/^Ícone de (.+) trocado\.$/, (m) => `${m[1]}'s icon changed.`],
  [/^Ícone de (.+) restaurado\.$/, (m) => `${m[1]}'s icon restored.`],
  [/^(.+) adicionado\.$/, (m) => `${traduzir(m[1]!, "en")} added.`],
  [/^Adicionar (.+): (.+)$/, (m) => `Add ${m[1]}: ${m[2]}`],
  [/^Subir (.+)$/, (m) => `Move ${traduzir(m[1]!, "en")} up`],
  [/^Descer (.+)$/, (m) => `Move ${traduzir(m[1]!, "en")} down`],
  [/^Editar (.+)$/, (m) => `Edit ${traduzir(m[1]!, "en")}`],
  [/^Apagar (.+)$/, (m) => `Delete ${traduzir(m[1]!, "en")}`],
  [/^Pasta (.+)$/, (m) => `Folder ${traduzir(m[1]!, "en")}`],
  [/^Agrupar (.+)$/, (m) => `Group ${m[1]}`],
  [/^(.+) no Espaço seguro$/, (m) => `${m[1]} in the Safe space`],
  [/^Favoritos \((\d+) de (\d+)\)$/, (m) => `Favorites (${m[1]} of ${m[2]})`],
  [/^Categorias \((\d+) de (\d+)\)$/, (m) => `Categories (${m[1]} of ${m[2]})`],
  [/^Meus temas \((\d+)\/(\d+)\)$/, (m) => `My themes (${m[1]}/${m[2]})`],
  [/^Apps do Espaço seguro \((\d+)\)$/, (m) => `Safe space apps (${m[1]})`],
  [/^Relógio: (.+)$/, (m) => `Clock: ${m[1]}`],
  [/^Largura (\d+)$/, (m) => `Width ${m[1]}`],
  [/^Altura (\d+)$/, (m) => `Height ${m[1]}`],
  [/^(\d+) dias? atrás$/, (m) => `${m[1]} day${m[1] === "1" ? "" : "s"} ago`],
  [/^Menos (.+)$/, (m) => `Fewer ${traduzir(m[1]!, "en")}`],
  [/^Mais (.+)$/, (m) => `More ${traduzir(m[1]!, "en")}`],
  [/^Partes de (.+)$/, (m) => `Parts of ${traduzir(m[1]!, "en")}`],
  [/^(.+): (.+)$/, (m) => {
    const a = traduzir(m[1]!, "en"), b = traduzir(m[2]!, "en");
    return a !== m[1] || b !== m[2] ? `${a}: ${b}` : `${m[1]}: ${m[2]}`;
  }],
];

/** Traduz uma frase da interface. Em português (padrão) devolve como está. */
export function traduzir(texto: string, idioma: Idioma = idiomaAtual()): string {
  if (idioma !== "en" || !texto) return texto;
  const nucleo = texto.trim();
  if (!nucleo) return texto;
  const direto = TRADUCOES[nucleo];
  if (direto) return texto.replace(nucleo, direto);
  for (const [re, montar] of PADROES) {
    const m = nucleo.match(re);
    if (m) return texto.replace(nucleo, montar(m));
  }
  return texto;
}

const ATRIBUTOS = ["aria-label", "title", "placeholder"] as const;

function traduzirNo(no: Node): void {
  if (no.nodeType === 3) {
    const pai = no.parentElement;
    if (!pai || pai.closest("script, style, [data-nao-traduzir]")) return;
    const novo = traduzir(no.textContent ?? "", "en");
    if (novo !== no.textContent) no.textContent = novo;
    return;
  }
  if (no.nodeType !== 1) return;
  const el = no as Element;
  if (el.closest("[data-nao-traduzir]")) return;
  for (const attr of ATRIBUTOS) {
    const v = el.getAttribute(attr);
    if (v) { const novo = traduzir(v, "en"); if (novo !== v) el.setAttribute(attr, novo); }
  }
  for (const filho of [...el.childNodes]) traduzirNo(filho);
}

/**
 * Liga a tradução da tela em inglês: traduz o que já está e o que aparecer
 * depois (janelas, menus, avisos). Em português não faz nada além do lang.
 */
export function aplicarTraducao(): void {
  if (typeof document === "undefined") return;
  const idioma = idiomaAtual();
  document.documentElement.lang = idioma === "en" ? "en" : "pt-BR";
  if (idioma !== "en") return;
  const raiz = document.body ?? document.documentElement;
  traduzirNo(raiz);
  let aplicando = false;
  const observador = new MutationObserver((mutacoes) => {
    if (aplicando) return;
    aplicando = true;
    observador.disconnect();
    try {
      for (const m of mutacoes) {
        if (m.type === "characterData" || m.type === "attributes") traduzirNo(m.target);
        for (const no of [...m.addedNodes]) traduzirNo(no);
      }
    } finally {
      observador.observe(raiz, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [...ATRIBUTOS] });
      aplicando = false;
    }
  });
  observador.observe(raiz, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [...ATRIBUTOS] });
}
