// Motivos de baneo del dropdown (replanteo 170, bitácora 2026-12-01-reglas-de-moderacion).
// Los códigos y los labels tienen que coincidir con `ban_reason_label()` de la base (que arma el texto
// público) y los códigos con `web/backend/src/lib/ban-reasons.ts`. Los recomendados salen del manual.

export const BAN_REASON_CODES = [
  "trolling",
  "insults_minor",
  "insults_major",
  "toxicity",
  "abandon",
  "no_mic",
  "cheats",
  "ban_evasion",
  "boosting",
  "doxxing_threats",
  "other",
] as const

export type BanReasonCode = (typeof BAN_REASON_CODES)[number]

export type BanReasonInfo = {
  /** Label en el dropdown y en la lista de bans. */
  label: string
  /** Lo que recomiendan las reglas de moderación. null: sin recomendado ("Otros"). */
  recommended: string | null
  /** El soporte no lo banea: le aparece "Pásale el caso a un moderador". */
  supportEscalate: boolean
}

export const BAN_REASONS: Record<BanReasonCode, BanReasonInfo> = {
  trolling: { label: "Trolear / sabotaje", recommended: "1–12 h en reincidencia · 2–7 días si es grave", supportEscalate: false },
  insults_minor: { label: "Insultos leves", recommended: "Mute 10–30 min · ban 1–3 días si persiste", supportEscalate: false },
  insults_major: {
    label: "Insultos graves",
    recommended: "3–7 días desde la primera vez · 7–15 días si reincide",
    supportEscalate: true,
  },
  toxicity: { label: "Toxicidad sostenida", recommended: "Mute 30 min – 2 h · ban 1–3 días si es patrón", supportEscalate: false },
  abandon: { label: "Abandono de partida", recommended: "Gag + ban 1–3 días", supportEscalate: false },
  no_mic: { label: "Sin comunicarse en competitivo", recommended: "Ban 1 h · 12–24 h si reincide", supportEscalate: false },
  cheats: { label: "Cheats confirmados", recommended: "Permanente (solo un admin)", supportEscalate: true },
  ban_evasion: { label: "Evasión de ban", recommended: "Permanente en todas las cuentas conocidas (solo un admin)", supportEscalate: true },
  boosting: { label: "Boosting / venta de cuenta", recommended: "15–30 días · permanente si reincide", supportEscalate: true },
  doxxing_threats: { label: "Doxxing o amenazas reales", recommended: "30 días o permanente", supportEscalate: true },
  other: { label: "Otros", recommended: null, supportEscalate: false },
}
