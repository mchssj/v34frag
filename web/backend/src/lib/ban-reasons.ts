// Motivos de baneo (replanteo 170, bitácora 2026-12-01-reglas-de-moderacion). La base arma el texto público
// (ban_compose_reason). Tiene que coincidir con ban_reason_label() y con web/frontend/.../lib/ban-reasons.ts.

export const BAN_REASON_CODES = [
  'trolling', 'insults_minor', 'insults_major', 'toxicity', 'abandon',
  'no_mic', 'cheats', 'ban_evasion', 'boosting', 'doxxing_threats', 'other',
] as const;

export type BanReasonCode = (typeof BAN_REASON_CODES)[number];
