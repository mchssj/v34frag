//! Clips automáticos leyendo la consola del juego (`console.log` de ClientMod, con `-condebug`). No toca el juego:
//! solo lee un archivo que el propio juego escribe.
//!
//! - **Kills:** CS:S escribe en la consola cada kill del killfeed, "Nombre killed Otro with ak47.". Se cuentan las del
//!   jugador (su `name` de `cstrike/cfg/config.cfg`).
//! - **Multikills (3K, 4K, ace):** la consola no dice cuándo empieza una ronda, así que cuentan las kills seguidas con
//!   menos de `STREAK_GAP` entre una y otra (en una ronda de CS:S, un 3K casi siempre entra).
//! - **Clutch:** en los servidores de CMLeague, `csstv_qol` anuncia en el chat (que también va a la consola)
//!   "[CMLeague] ¡Nombre ganó el clutch 1 vs 3!". Es el evento del servidor, sin conexión aparte.

use std::time::{Duration, Instant};

/// Máximo entre dos kills para que cuenten como la misma racha.
pub const STREAK_GAP: Duration = Duration::from_secs(20);
/// Espera después de la última kill de una racha antes de guardar: por si llega otra (un 3K que termina en 4K) y para
/// que el clip muestre lo que pasó después.
pub const SETTLE: Duration = Duration::from_secs(4);

#[derive(Debug, Clone, PartialEq)]
pub enum Event {
    /// El jugador hizo una kill.
    Kill,
    /// El jugador ganó un clutch 1 vs N (anuncio de `csstv_qol`).
    Clutch(u32),
}

/// Saca los caracteres de control (los colores del chat de SourceMod, `\x01`…`\x08`) y los espacios de los bordes.
fn clean(line: &str) -> String {
    line.chars().filter(|c| !c.is_control()).collect::<String>().trim().to_string()
}

/// Qué dice una línea de la consola sobre el jugador `me`.
pub fn parse_line(line: &str, me: &str) -> Option<Event> {
    let me = me.trim();
    if me.is_empty() {
        return None;
    }
    let line = clean(line);
    // Kill: "me killed X with arma." (o "... with arma (headshot).", según la versión). Una línea de chat empieza con
    // el nombre de quien escribe y ":", así que nadie puede fingir una kill escribiendo en el chat.
    if let Some(rest) = line.strip_prefix(me) {
        if let Some(victim) = rest.strip_prefix(" killed ") {
            if !victim.is_empty() && !victim.starts_with(me) && victim.contains(" with ") {
                return Some(Event::Kill);
            }
        }
    }
    // Clutch: "[Tag] ¡me ganó el clutch 1 vs 3!". Solo si la línea empieza con el tag entre corchetes (un mensaje del
    // servidor; el chat de un jugador empieza con su nombre).
    if line.starts_with('[') {
        let needle = format!("¡{me} ganó el clutch 1 vs ");
        if let Some(i) = line.find(&needle) {
            let tail = &line[i + needle.len()..];
            let n: String = tail.chars().take_while(|c| c.is_ascii_digit()).collect();
            if let Ok(n) = n.parse::<u32>() {
                if (1..=10).contains(&n) {
                    return Some(Event::Clutch(n));
                }
            }
        }
    }
    None
}

/// El mapa al conectarse ("Map: de_dust2" en la consola).
pub fn parse_map(line: &str) -> Option<String> {
    let m = clean(line).strip_prefix("Map: ")?.trim().to_string();
    let ok = !m.is_empty() && m.len() <= 64 && m.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '.'));
    ok.then_some(m)
}

/// El `name` de `config.cfg` (`name "Jugador"`).
pub fn name_from_config(cfg: &str) -> Option<String> {
    cfg.lines().find_map(|l| {
        let l = l.trim();
        let rest = l.strip_prefix("name ")?.trim();
        let v = rest.strip_prefix('"')?.split('"').next()?;
        (!v.trim().is_empty()).then(|| v.to_string())
    })
}

/// Qué clip pide la racha.
#[derive(Debug, Clone, PartialEq)]
pub struct AutoClip {
    /// `3k`, `4k`, `ace` o `clutch`.
    pub kind: String,
    /// Texto para el nombre del clip ("4K", "Clutch 1 vs 3").
    pub label: String,
    /// Cuándo pasó lo último (la kill o el anuncio).
    pub at: Instant,
}

/// Cuenta las kills seguidas y decide cuándo guardar un clip.
#[derive(Default)]
pub struct Streak {
    kills: u32,
    last: Option<Instant>,
    /// Un clip pendiente de guardar (cuando pasa `SETTLE` sin otra kill).
    pending: Option<AutoClip>,
    pub multikill: bool,
    pub clutch: bool,
}

fn multikill_of(kills: u32) -> Option<(&'static str, String)> {
    match kills {
        0..=2 => None,
        3 => Some(("3k", "3K".into())),
        4 => Some(("4k", "4K".into())),
        _ => Some(("ace", "ACE".into())),
    }
}

impl Streak {
    pub fn new(multikill: bool, clutch: bool) -> Self {
        Self { multikill, clutch, ..Default::default() }
    }

    pub fn on_event(&mut self, ev: &Event, now: Instant) {
        match ev {
            Event::Kill => {
                if self.last.is_some_and(|t| now.duration_since(t) > STREAK_GAP) {
                    self.kills = 0;
                }
                self.kills += 1;
                self.last = Some(now);
                if self.multikill {
                    if let Some((kind, label)) = multikill_of(self.kills) {
                        // Un clutch pendiente gana: es la misma jugada y el clip es el mismo.
                        if !self.pending.as_ref().is_some_and(|p| p.kind == "clutch") {
                            self.pending = Some(AutoClip { kind: kind.into(), label, at: now });
                        } else if let Some(p) = self.pending.as_mut() {
                            p.at = now;
                        }
                    }
                }
            }
            Event::Clutch(n) => {
                if self.clutch && *n >= 2 {
                    self.pending = Some(AutoClip { kind: "clutch".into(), label: format!("Clutch 1 vs {n}"), at: now });
                }
            }
        }
    }

    /// El clip para guardar, cuando ya pasó `SETTLE` desde lo último. La racha vuelve a empezar.
    pub fn due(&mut self, now: Instant) -> Option<AutoClip> {
        let ready = self.pending.as_ref().is_some_and(|p| now.duration_since(p.at) >= SETTLE);
        if !ready {
            return None;
        }
        // Si hay una racha en curso, se guarda cuando pasa SETTLE desde la última kill (no desde el anuncio).
        if self.last.is_some_and(|t| now.duration_since(t) < SETTLE) {
            return None;
        }
        self.kills = 0;
        self.last = None;
        self.pending.take()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn kills() {
        assert_eq!(parse_line("Agus killed Pepe with ak47.", "Agus"), Some(Event::Kill));
        assert_eq!(parse_line("Agus killed Pepe with deagle (headshot).\r", "Agus"), Some(Event::Kill));
        // Lo matan a él.
        assert_eq!(parse_line("Pepe killed Agus with awp.", "Agus"), None);
        // Otro jugador con un nombre que empieza igual.
        assert_eq!(parse_line("Agustin killed Pepe with ak47.", "Agus"), None);
        // Escribirlo en el chat no cuenta: la línea empieza con "Nombre :".
        assert_eq!(parse_line("Pepe : Agus killed Pepe with ak47.", "Agus"), None);
        assert_eq!(parse_line("Agus : killed Pepe with ak47.", "Agus"), None);
        // Suicidio.
        assert_eq!(parse_line("Agus killed Agus with hegrenade.", "Agus"), None);
        assert_eq!(parse_line("Agus killed Pepe with ak47.", ""), None);
    }

    #[test]
    fn clutch() {
        let l = "\u{4}[CMLeague]\u{1} ¡\u{4}Agus\u{1} ganó el clutch 1 vs 3!";
        assert_eq!(parse_line(l, "Agus"), Some(Event::Clutch(3)));
        assert_eq!(parse_line(l, "Pepe"), None);
        // Un jugador que lo escribe en el chat: la línea empieza con su nombre, no con [tag].
        assert_eq!(parse_line("Pepe : [CMLeague] ¡Agus ganó el clutch 1 vs 5!", "Agus"), None);
    }

    #[test]
    fn mapa() {
        assert_eq!(parse_map("Map: de_dust2\r").as_deref(), Some("de_dust2"));
        assert_eq!(parse_map("Map: ../../x y"), None);
        assert_eq!(parse_map("Pepe : Map: de_nuke"), None);
    }

    #[test]
    fn nombre() {
        let cfg = "bind \"w\" \"+forward\"\r\nname \"Agus | CML\"\r\nrate \"30000\"\r\n";
        assert_eq!(name_from_config(cfg).as_deref(), Some("Agus | CML"));
        assert_eq!(name_from_config("rate 1"), None);
        assert_eq!(name_from_config("name \"\""), None);
    }

    #[test]
    fn rachas() {
        let t0 = Instant::now();
        let s = |x: u64| t0 + Duration::from_secs(x);
        let mut st = Streak::new(true, true);
        st.on_event(&Event::Kill, s(0));
        st.on_event(&Event::Kill, s(5));
        assert_eq!(st.due(s(20)), None);
        st.on_event(&Event::Kill, s(30));
        // 25 s entre la segunda y la tercera: empieza otra racha.
        assert_eq!(st.due(s(40)), None);

        let mut st = Streak::new(true, true);
        for t in [0, 3, 6] {
            st.on_event(&Event::Kill, s(t));
        }
        assert_eq!(st.due(s(8)), None);
        // Llega la cuarta antes de guardar: el clip es un 4K.
        st.on_event(&Event::Kill, s(9));
        assert_eq!(st.due(s(12)), None);
        let c = st.due(s(13)).unwrap();
        assert_eq!(c.kind, "4k");
        assert_eq!(st.due(s(30)), None);

        // 5 kills: ace.
        let mut st = Streak::new(true, false);
        for t in 0..5 {
            st.on_event(&Event::Kill, s(t * 2));
        }
        assert_eq!(st.due(s(20)).unwrap().kind, "ace");

        // Clutch con multikill: un solo clip, el del clutch.
        let mut st = Streak::new(true, true);
        for t in [0, 2, 4] {
            st.on_event(&Event::Kill, s(t));
        }
        st.on_event(&Event::Clutch(3), s(5));
        let c = st.due(s(10)).unwrap();
        assert_eq!(c.kind, "clutch");
        assert_eq!(c.label, "Clutch 1 vs 3");
        assert_eq!(st.due(s(20)), None);

        // Apagados.
        let mut st = Streak::new(false, false);
        for t in 0..5 {
            st.on_event(&Event::Kill, s(t));
        }
        st.on_event(&Event::Clutch(4), s(6));
        assert_eq!(st.due(s(30)), None);

        // 1 vs 1 no es clutch para el clip.
        let mut st = Streak::new(false, true);
        st.on_event(&Event::Clutch(1), s(0));
        assert_eq!(st.due(s(10)), None);
    }
}
