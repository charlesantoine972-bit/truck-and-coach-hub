//! Petit client HTTPS (ureq + rustls) : lecture JSON, HTTPS uniquement, 10 s maximum, 1 Mo maximum.
//! Les adresses sont construites dans cette crate à partir d'identifiants vérifiés, jamais reçues de l'interface.
//! Les messages d'erreur ne contiennent JAMAIS l'adresse (elle peut contenir la clé Steam).
//! [`envoyer_json`] (lot 11 de la 1.2, webhook Discord) : POST JSON, mêmes règles, sans aucune redirection.
//! En attendant le client HTTPS unique du lot 7, c'est ce client qui sert pour un envoi.
use std::sync::OnceLock;
use std::time::Duration;

/// Réponse brute : statut HTTP et texte du corps.
#[derive(Debug, Clone, PartialEq)]
pub struct Reponse {
    pub statut: u16,
    pub corps: String,
}

/// Pourquoi la requête n'a pas abouti.
#[derive(Debug, Clone, PartialEq)]
pub enum ErreurHttp {
    Delai,
    TropGros,
    Reseau,
}

impl ErreurHttp {
    /// Message en français pour le joueur (`service` = « Steam », « TruckersMP »…).
    pub fn message(&self, service: &str) -> String {
        match self {
            ErreurHttp::Delai => format!("Délai de réponse {service} dépassé."),
            ErreurHttp::TropGros => format!("Réponse {service} trop volumineuse."),
            ErreurHttp::Reseau => format!("{service} est injoignable : vérifie la connexion Internet."),
        }
    }
}

/// Fonction qui fait la requête : la vraie (`obtenir`) ou une fausse dans les tests.
pub type Obtenir<'a> = &'a dyn Fn(&str) -> Result<Reponse, ErreurHttp>;

const TAILLE_MAX: u64 = 1024 * 1024;

fn agent() -> &'static ureq::Agent {
    static AGENT: OnceLock<ureq::Agent> = OnceLock::new();
    AGENT.get_or_init(|| {
        let tls = ureq::tls::TlsConfig::builder()
            .root_certs(ureq::tls::RootCerts::PlatformVerifier)
            .build();
        ureq::Agent::config_builder()
            .https_only(true)
            .timeout_global(Some(Duration::from_secs(10)))
            .http_status_as_error(false)
            .max_redirects(3)
            .user_agent("Truck-and-Coach-Hub")
            .tls_config(tls)
            .build()
            .into()
    })
}

/// Agent des envois (POST) : comme [`agent`], mais aucune redirection n'est suivie
/// (une redirection pourrait renvoyer le contenu ailleurs).
fn agent_envoi() -> &'static ureq::Agent {
    static AGENT: OnceLock<ureq::Agent> = OnceLock::new();
    AGENT.get_or_init(|| {
        let tls = ureq::tls::TlsConfig::builder()
            .root_certs(ureq::tls::RootCerts::PlatformVerifier)
            .build();
        ureq::Agent::config_builder()
            .https_only(true)
            .timeout_global(Some(Duration::from_secs(10)))
            .http_status_as_error(false)
            .max_redirects(0)
            .user_agent("Truck-and-Coach-Hub")
            .tls_config(tls)
            .build()
            .into()
    })
}

/// POST d'un corps JSON en HTTPS (refuse toute adresse qui ne commence pas par `https://`).
/// L'appelant vérifie l'adresse avant ; la réponse est lue jusqu'à 1 Mo.
pub fn envoyer_json(url: &str, corps: &str) -> Result<Reponse, ErreurHttp> {
    if !url.starts_with("https://") {
        return Err(ErreurHttp::Reseau);
    }
    let conv = |e: ureq::Error| match e {
        ureq::Error::Timeout(_) => ErreurHttp::Delai,
        ureq::Error::BodyExceedsLimit(_) => ErreurHttp::TropGros,
        _ => ErreurHttp::Reseau,
    };
    let mut r = agent_envoi().post(url).header("Content-Type", "application/json").send(corps.as_bytes()).map_err(conv)?;
    let statut = r.status().as_u16();
    let corps = r.body_mut().with_config().limit(TAILLE_MAX).read_to_string().map_err(conv)?;
    Ok(Reponse { statut, corps })
}

/// GET en HTTPS. Refuse toute adresse qui ne commence pas par `https://`.
pub fn obtenir(url: &str) -> Result<Reponse, ErreurHttp> {
    if !url.starts_with("https://") {
        return Err(ErreurHttp::Reseau);
    }
    let conv = |e: ureq::Error| match e {
        ureq::Error::Timeout(_) => ErreurHttp::Delai,
        ureq::Error::BodyExceedsLimit(_) => ErreurHttp::TropGros,
        _ => ErreurHttp::Reseau,
    };
    let mut r = agent().get(url).header("Accept", "application/json").call().map_err(conv)?;
    let statut = r.status().as_u16();
    let corps = r.body_mut().with_config().limit(TAILLE_MAX).read_to_string().map_err(conv)?;
    Ok(Reponse { statut, corps })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn refuse_http_simple() {
        assert_eq!(obtenir("http://api.steampowered.com/"), Err(ErreurHttp::Reseau));
        assert_eq!(envoyer_json("http://discord.com/api/webhooks/1/x", "{}"), Err(ErreurHttp::Reseau));
    }

    #[test]
    fn messages_sans_adresse() {
        assert_eq!(ErreurHttp::Delai.message("Steam"), "Délai de réponse Steam dépassé.");
        assert!(!ErreurHttp::Reseau.message("Steam").contains("http"));
    }
}
