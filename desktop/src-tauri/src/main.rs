#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
// V-Space desktop (Windows/Linux): tela de início em tela cheia, sem substituir o
// shell do sistema. Segurança: a interface nunca manda comando/caminho livre —
// só ids que este lado reconhece (programas e pastas varridos por ele, ajustes
// de uma lista fixa, URLs https). Nada é apagado, movido ou desinstalado aqui.
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::process::Command;
use tauri::Manager;

#[derive(Serialize, Clone)]
struct Programa { id: String, nome: String }
#[derive(Serialize, Clone)]
struct Pasta { id: String, nome: String }

fn casa() -> Option<PathBuf> {
    #[cfg(target_os = "windows")]
    { std::env::var_os("USERPROFILE").or_else(|| std::env::var_os("HOME")).map(PathBuf::from) }
    #[cfg(not(target_os = "windows"))]
    { std::env::var_os("HOME").or_else(|| std::env::var_os("USERPROFILE")).map(PathBuf::from) }
}

/// Abre sem deixar processo zumbi: uma thread espera o filho terminar.
fn abrir_sem_zumbi(mut cmd: Command) -> Result<(), String> {
    let mut filho = cmd.spawn().map_err(|e| e.to_string())?;
    std::thread::spawn(move || { let _ = filho.wait(); });
    Ok(())
}

// ---------- programas ----------
#[cfg(target_os = "linux")]
fn pastas_de_programas() -> Vec<PathBuf> {
    let mut v = Vec::new();
    if let Some(h) = casa() {
        v.push(h.join(".local/share/applications"));
        v.push(h.join(".local/share/flatpak/exports/share/applications"));
    }
    v.push(PathBuf::from("/usr/local/share/applications"));
    v.push(PathBuf::from("/usr/share/applications"));
    v.push(PathBuf::from("/var/lib/flatpak/exports/share/applications"));
    v
}
#[cfg(target_os = "windows")]
fn pastas_de_programas() -> Vec<PathBuf> {
    let mut v = Vec::new();
    if let Ok(p) = std::env::var("ProgramData") { v.push(PathBuf::from(p).join("Microsoft/Windows/Start Menu/Programs")); }
    if let Ok(p) = std::env::var("APPDATA") { v.push(PathBuf::from(p).join("Microsoft/Windows/Start Menu/Programs")); }
    v
}
#[cfg(not(any(target_os = "linux", target_os = "windows")))]
fn pastas_de_programas() -> Vec<PathBuf> { Vec::new() }

fn varrer(dir: &Path, profundidade: usize, saida: &mut Vec<PathBuf>) {
    if profundidade == 0 || saida.len() > 2000 { return; }
    if let Ok(itens) = std::fs::read_dir(dir) {
        for item in itens.flatten() {
            let p = item.path();
            if p.is_dir() { varrer(&p, profundidade - 1, saida); } else { saida.push(p); }
        }
    }
}

#[cfg(target_os = "linux")]
fn ler_desktop(p: &Path) -> Option<(String, String)> {
    let texto = std::fs::read_to_string(p).ok()?;
    let mut nome = None; let mut nome_pt = None; let mut exec = None; let mut oculto = false; let mut na_secao = false;
    let ambiente = std::env::var("XDG_CURRENT_DESKTOP").unwrap_or_default();
    for linha in texto.lines() {
        let l = linha.trim();
        if l.starts_with('[') { na_secao = l == "[Desktop Entry]"; continue; }
        if !na_secao { continue; }
        if let Some(v) = l.strip_prefix("Name[pt_BR]=") { nome_pt = Some(v.trim().to_string()); }
        else if let Some(v) = l.strip_prefix("Name=") { if nome.is_none() { nome = Some(v.trim().to_string()); } }
        if let Some(v) = l.strip_prefix("Exec=") { exec = Some(v.trim().to_string()); }
        if l == "NoDisplay=true" || l == "Hidden=true" { oculto = true; }
        if l.strip_prefix("Type=").map(|v| v.trim()) == Some("Link") { oculto = true; }
        if let Some(v) = l.strip_prefix("TryExec=") {
            let prog = v.trim();
            let existe = if prog.contains('/') { Path::new(prog).exists() } else {
                std::env::var_os("PATH").map(|caminhos| std::env::split_paths(&caminhos).any(|d| d.join(prog).exists())).unwrap_or(false)
            };
            if !existe { oculto = true; }
        }
        if let Some(v) = l.strip_prefix("OnlyShowIn=") {
            if !ambiente.is_empty() && !v.split(';').any(|a| ambiente.split(':').any(|e| e.eq_ignore_ascii_case(a.trim()))) { oculto = true; }
        }
        if let Some(v) = l.strip_prefix("NotShowIn=") {
            if v.split(';').any(|a| ambiente.split(':').any(|e| e.eq_ignore_ascii_case(a.trim()))) { oculto = true; }
        }
        if l == "Terminal=true" {
            if let Some(e) = exec.clone() { exec = Some(format!("x-terminal-emulator -e {e}")); }
        }
    }
    if oculto { return None; }
    Some((nome_pt.or(nome)?, exec?))
}

fn programas() -> Vec<Programa> {
    let mut arquivos = Vec::new();
    for d in pastas_de_programas() { varrer(&d, 4, &mut arquivos); }
    let mut lista: Vec<Programa> = Vec::new();
    for p in arquivos {
        #[cfg(target_os = "linux")]
        {
            if p.extension().map(|e| e != "desktop").unwrap_or(true) { continue; }
            if let Some((nome, _)) = ler_desktop(&p) {
                lista.push(Programa { id: p.to_string_lossy().into_owned(), nome });
            }
        }
        #[cfg(target_os = "windows")]
        {
            if p.extension().map(|e| !e.eq_ignore_ascii_case("lnk")).unwrap_or(true) { continue; }
            if let Some(nome) = p.file_stem().map(|n| n.to_string_lossy().into_owned()) {
                let baixo = nome.to_lowercase();
                if baixo.contains("uninstall") || baixo.contains("desinstalar") { continue; }
                lista.push(Programa { id: p.to_string_lossy().into_owned(), nome });
            }
        }
    }
    // mesmo arquivo em pastas diferentes: fica o primeiro (usuário vence o sistema, ordem XDG)
    let mut vistos = std::collections::HashSet::new();
    lista.retain(|p| {
        let chave = Path::new(&p.id).file_name().map(|n| n.to_string_lossy().to_lowercase()).unwrap_or_else(|| p.id.clone());
        vistos.insert(chave)
    });
    lista.sort_by(|a, b| a.nome.to_lowercase().cmp(&b.nome.to_lowercase()));
    lista.truncate(1000);
    lista
}

fn programas_com_cache() -> Vec<Programa> {
    use std::sync::Mutex;
    use std::time::{Duration, Instant};
    static CACHE: Mutex<Option<(Instant, Vec<Programa>)>> = Mutex::new(None);
    if let Ok(guarda) = CACHE.lock() {
        if let Some((quando, lista)) = &*guarda {
            if quando.elapsed() < Duration::from_secs(30) { return lista.clone(); }
        }
    }
    let lista = programas();
    if let Ok(mut guarda) = CACHE.lock() { *guarda = Some((Instant::now(), lista.clone())); }
    lista
}

#[tauri::command]
async fn listar_programas() -> Vec<Programa> { programas_com_cache() }

/// Divide a linha Exec= do .desktop respeitando aspas, sem passar por shell.
#[cfg(target_os = "linux")]
fn dividir_exec(exec: &str) -> Vec<String> {
    let mut partes = Vec::new(); let mut atual = String::new();
    let mut aspas = false; let mut simples = false; let mut escape = false;
    for c in exec.chars() {
        if escape { atual.push(c); escape = false; continue; }
        match c {
            '\\' if !simples => escape = true,
            '"' if !simples => aspas = !aspas,
            '\'' if !aspas => simples = !simples,
            ' ' | '\t' if !aspas && !simples => { if !atual.is_empty() { partes.push(std::mem::take(&mut atual)); } }
            _ => atual.push(c),
        }
    }
    if !atual.is_empty() { partes.push(atual); }
    // códigos de campo (%f, %U, --file=%f) saem; "env VAR=valor prog" vira só o prog
    let limpas: Vec<String> = partes.into_iter()
        .map(|p| {
            let mut r = String::new(); let mut chars = p.chars().peekable();
            while let Some(c) = chars.next() {
                if c == '%' { if chars.peek() == Some(&'%') { r.push('%'); chars.next(); } else { chars.next(); } }
                else { r.push(c); }
            }
            r
        })
        .filter(|p| !p.is_empty() && !p.ends_with('='))
        .collect();
    if limpas.first().map(|p| p == "env").unwrap_or(false) {
        return limpas.into_iter().skip(1).skip_while(|p| p.contains('=') && !p.starts_with('-')).collect();
    }
    limpas
}

#[tauri::command]
async fn abrir_programa(id: String) -> Result<(), String> {
    // só abre o que a própria varredura encontrou (id = caminho de um item listado)
    if !programas_com_cache().iter().any(|p| p.id == id) { return Err("Programa não encontrado.".into()); }
    #[cfg(target_os = "linux")]
    {
        let (_, exec) = ler_desktop(Path::new(&id)).ok_or("Programa não encontrado.")?;
        let partes = dividir_exec(&exec);
        let (prog, args) = partes.split_first().ok_or("Programa sem comando.")?;
        { let mut cmd = Command::new(prog); cmd.args(args); abrir_sem_zumbi(cmd)?; }
    }
    #[cfg(target_os = "windows")]
    {
        { let mut cmd = Command::new("explorer.exe"); cmd.arg(&id); abrir_sem_zumbi(cmd)?; }
    }
    Ok(())
}

#[tauri::command]
fn abrir_url(url: String) -> Result<(), String> {
    if !url.to_lowercase().starts_with("https://") || url.len() > 2048 { return Err("Só abro endereços https.".into()); }
    #[cfg(target_os = "linux")]
    { let mut cmd = Command::new("xdg-open"); cmd.arg(&url); abrir_sem_zumbi(cmd)?; }
    #[cfg(target_os = "windows")]
    { let mut cmd = Command::new("explorer.exe"); cmd.arg(&url); abrir_sem_zumbi(cmd)?; }
    Ok(())
}

// ---------- pastas da pessoa (só abrir) ----------
fn pasta_do_usuario(chave: &str) -> Option<PathBuf> {
    // Linux: ~/.config/user-dirs.dirs manda (XDG); sem ele, cai nos nomes conhecidos
    #[cfg(target_os = "linux")]
    {
        let h = casa()?;
        let texto = std::fs::read_to_string(h.join(".config/user-dirs.dirs")).ok()?;
        for linha in texto.lines() {
            if let Some(v) = linha.trim().strip_prefix(&format!("{chave}=")) {
                let limpo = v.trim().trim_matches('"').replace("$HOME", &h.to_string_lossy());
                let p = PathBuf::from(limpo);
                if p.is_dir() { return Some(p); }
            }
        }
        None
    }
    #[cfg(not(target_os = "linux"))]
    { let _ = chave; None }
}

fn pastas_conhecidas() -> Vec<(String, String, PathBuf)> {
    let Some(h) = casa() else { return Vec::new() };
    let candidatas: [(&str, &str, &[&str]); 7] = [
        ("inicio", "Início", &[""]),
        ("documentos", "Documentos", &["Documents", "Documentos"]),
        ("downloads", "Downloads", &["Downloads"]),
        ("imagens", "Imagens", &["Pictures", "Imagens"]),
        ("musica", "Música", &["Music", "Música", "Musica"]),
        ("videos", "Vídeos", &["Videos", "Vídeos"]),
        ("area", "Área de trabalho", &["Desktop", "Área de Trabalho", "Area de Trabalho"]),
    ];
    let chaves_xdg = ["", "XDG_DOCUMENTS_DIR", "XDG_DOWNLOAD_DIR", "XDG_PICTURES_DIR", "XDG_MUSIC_DIR", "XDG_VIDEOS_DIR", "XDG_DESKTOP_DIR"];
    let mut v = Vec::new();
    for (i, (id, nome, opcoes)) in candidatas.into_iter().enumerate() {
        if let Some(p) = pasta_do_usuario(chaves_xdg[i]) { v.push((id.to_string(), nome.to_string(), p)); continue; }
        for o in opcoes {
            let p = if o.is_empty() { h.clone() } else { h.join(o) };
            if p.is_dir() { v.push((id.to_string(), nome.to_string(), p)); break; }
        }
    }
    v
}

#[tauri::command]
fn listar_pastas() -> Vec<Pasta> {
    pastas_conhecidas().into_iter().map(|(id, nome, _)| Pasta { id, nome }).collect()
}

#[tauri::command]
fn abrir_pasta(id: String) -> Result<(), String> {
    let (_, _, caminho) = pastas_conhecidas().into_iter().find(|(i, _, _)| *i == id)
        .ok_or("Pasta não encontrada.")?;
    #[cfg(target_os = "linux")]
    { let mut cmd = Command::new("xdg-open"); cmd.arg(&caminho); abrir_sem_zumbi(cmd)?; }
    #[cfg(target_os = "windows")]
    { let mut cmd = Command::new("explorer.exe"); cmd.arg(&caminho); abrir_sem_zumbi(cmd)?; }
    Ok(())
}

// ---------- ajustes do sistema (lista fixa) ----------
#[tauri::command]
fn abrir_ajustes(tela: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let uri = match tela.as_str() {
            "wifi" | "rede" => "ms-settings:network",
            "bateria" => "ms-settings:powersleep",
            "inicio" => "ms-settings:personalization-start",
            _ => "ms-settings:",
        };
        { let mut cmd = Command::new("explorer.exe"); cmd.arg(uri); abrir_sem_zumbi(cmd)?; }
    }
    #[cfg(target_os = "linux")]
    {
        let painel: &[&str] = match tela.as_str() {
            "wifi" | "rede" => &["network"],
            "bateria" => &["power"],
            "inicio" => &["backgrounds"],
            _ => &[],
        };
        // GNOME (Mint Cinnamon usa cinnamon-settings), KDE e genérico, nesta ordem
        let tentativas: Vec<(&str, Vec<&str>)> = vec![
            ("cinnamon-settings", painel.to_vec()),
            ("gnome-control-center", painel.to_vec()),
            ("systemsettings", vec![]),
            ("xfce4-settings-manager", vec![]),
        ];
        let mut ultimo = String::new();
        for (prog, args) in tentativas {
            let mut cmd = Command::new(prog); cmd.args(&args);
            match abrir_sem_zumbi(cmd) {
                Ok(()) => return Ok(()),
                Err(e) => ultimo = e,
            }
        }
        return Err(ultimo);
    }
    Ok(())
}

// ---------- janela: sair é sempre possível ----------
#[tauri::command]
fn janela(app: tauri::AppHandle, acao: String) -> Result<(), String> {
    let w = app.get_webview_window("main").ok_or("Janela não encontrada.")?;
    match acao.as_str() {
        "minimizar" => w.minimize().map_err(|e| e.to_string()),
        "fechar" => w.close().map_err(|e| e.to_string()),
        "alternar-tela-cheia" => {
            let cheia = w.is_fullscreen().unwrap_or(false);
            w.set_fullscreen(!cheia).map_err(|e| e.to_string())
        }
        _ => Err("Ação desconhecida.".into()),
    }
}

/// Backup exportado: salva de verdade em Downloads (download de blob no WebView some sem avisar).
#[tauri::command]
async fn salvar_backup(nome: String, texto: String) -> Result<String, String> {
    if texto.len() > 5_000_000 { return Err("Backup grande demais.".into()); }
    let limpo: String = nome.chars().filter(|c| c.is_alphanumeric() || matches!(c, '-' | '_' | '.')).collect();
    if !limpo.ends_with(".json") || limpo.contains("..") { return Err("Nome de backup inválido.".into()); }
    let destino = pastas_conhecidas().into_iter().find(|(id, _, _)| id == "downloads").map(|(_, _, p)| p)
        .or_else(casa).ok_or("Não achei a pasta Downloads.")?;
    let caminho = destino.join(&limpo);
    std::fs::write(&caminho, texto).map_err(|e| e.to_string())?;
    Ok(caminho.to_string_lossy().into_owned())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            listar_programas, abrir_programa, abrir_url,
            listar_pastas, abrir_pasta, abrir_ajustes, janela, salvar_backup
        ])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o V-Space desktop");
}
