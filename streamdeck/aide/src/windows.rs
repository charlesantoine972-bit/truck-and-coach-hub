//! Partie Windows : fenêtre au premier plan (ETS2 / ATS ?) et envoi des touches par SendInput,
//! avec les codes matériels (KEYEVENTF_SCANCODE), que le jeu lit quelle que soit la disposition du clavier.
use crate::{Devant, Systeme, Touche};
use windows_sys::Win32::Foundation::{CloseHandle, HANDLE};
use windows_sys::Win32::Security::{GetTokenInformation, TokenElevation, TOKEN_ELEVATION, TOKEN_QUERY};
use windows_sys::Win32::System::Threading::{
    GetCurrentProcess, OpenProcess, OpenProcessToken, QueryFullProcessImageNameW, PROCESS_QUERY_LIMITED_INFORMATION,
};
use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
    SendInput, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBDINPUT, KEYEVENTF_EXTENDEDKEY, KEYEVENTF_KEYUP, KEYEVENTF_SCANCODE,
};
use windows_sys::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, GetWindowThreadProcessId};

pub struct Windows;

/// Processus élevé (administrateur) ? `None` si Windows refuse de le dire.
fn eleve(processus: HANDLE) -> Option<bool> {
    // SAFETY : poignée valide fournie par l'appelant ; jeton fermé avant de sortir.
    unsafe {
        let mut jeton: HANDLE = std::ptr::null_mut();
        if OpenProcessToken(processus, TOKEN_QUERY, &mut jeton) == 0 { return None; }
        let mut e = TOKEN_ELEVATION { TokenIsElevated: 0 };
        let mut taille = 0u32;
        let ok = GetTokenInformation(jeton, TokenElevation, &mut e as *mut _ as *mut _, std::mem::size_of::<TOKEN_ELEVATION>() as u32, &mut taille);
        CloseHandle(jeton);
        (ok != 0).then_some(e.TokenIsElevated != 0)
    }
}

/// Nom du programme (`eurotrucks2.exe`…) en minuscules, et s'il tourne en administrateur.
fn programme(pid: u32) -> Option<(String, Option<bool>)> {
    // SAFETY : tampon de la taille annoncée ; poignée fermée.
    unsafe {
        let p = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
        if p.is_null() { return None; }
        let mut tampon = [0u16; 1024];
        let mut n = tampon.len() as u32;
        let ok = QueryFullProcessImageNameW(p, 0, tampon.as_mut_ptr(), &mut n);
        let admin = eleve(p);
        CloseHandle(p);
        if ok == 0 { return None; }
        let chemin = String::from_utf16_lossy(&tampon[..n as usize]);
        let nom = chemin.rsplit(['\\', '/']).next().unwrap_or("").to_lowercase();
        Some((nom, admin))
    }
}

impl Systeme for Windows {
    fn devant(&self) -> Devant {
        // SAFETY : fonctions sans pointeur à garder.
        let pid = unsafe {
            let f = GetForegroundWindow();
            if f.is_null() { return Devant::Autre; }
            let mut pid = 0u32;
            GetWindowThreadProcessId(f, &mut pid);
            pid
        };
        let Some((nom, jeu_eleve)) = programme(pid) else { return Devant::Autre };
        let jeu = match nom.as_str() { "eurotrucks2.exe" => "ets2", "amtrucks.exe" => "ats", _ => return Devant::Autre };
        // Jeton du jeu illisible depuis Diamond (même utilisateur) : il tourne très probablement en administrateur.
        // SAFETY : pseudo-poignée du processus courant.
        let nous = eleve(unsafe { GetCurrentProcess() }).unwrap_or(false);
        if jeu_eleve.unwrap_or(true) && !nous { Devant::Admin } else { Devant::Jeu(jeu) }
    }

    fn envoyer(&self, evenements: &[(Touche, bool)]) -> bool {
        let entrees: Vec<INPUT> = evenements.iter().map(|(t, bas)| {
            let mut drapeaux = KEYEVENTF_SCANCODE;
            if t.etendue { drapeaux |= KEYEVENTF_EXTENDEDKEY; }
            if !bas { drapeaux |= KEYEVENTF_KEYUP; }
            INPUT { r#type: INPUT_KEYBOARD, Anonymous: INPUT_0 { ki: KEYBDINPUT { wVk: 0, wScan: t.code, dwFlags: drapeaux, time: 0, dwExtraInfo: 0 } } }
        }).collect();
        // SAFETY : tableau de la longueur annoncée, taille d'INPUT exacte.
        unsafe { SendInput(entrees.len() as u32, entrees.as_ptr(), std::mem::size_of::<INPUT>() as i32) as usize == entrees.len() }
    }
}

/// Dossier Documents de l'utilisateur, tel que Windows le connaît (même déplacé, par exemple dans OneDrive).
pub fn documents() -> Option<std::path::PathBuf> {
    use windows_sys::Win32::System::Com::CoTaskMemFree;
    use windows_sys::Win32::UI::Shell::{FOLDERID_Documents, SHGetKnownFolderPath};
    // SAFETY : chemin rendu par Windows, terminé par un zéro, libéré par CoTaskMemFree.
    unsafe {
        let mut p: *mut u16 = std::ptr::null_mut();
        let ok = SHGetKnownFolderPath(&FOLDERID_Documents, 0, std::ptr::null_mut(), &mut p) >= 0 && !p.is_null();
        let chemin = ok.then(|| {
            let mut n = 0;
            while *p.add(n) != 0 { n += 1; }
            std::path::PathBuf::from(String::from_utf16_lossy(std::slice::from_raw_parts(p, n)))
        });
        if !p.is_null() { CoTaskMemFree(p as _); }
        chemin
    }
}
