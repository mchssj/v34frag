export const SERVER_TABS = [
  "servers",
  "demos",
  "elo",
  "adjustments",
  "review",
  "games",
] as const
export type ServerTab = (typeof SERVER_TABS)[number]
