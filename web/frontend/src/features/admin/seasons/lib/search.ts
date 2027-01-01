export const SEASON_TABS = ["active", "preview", "next", "history"] as const
export type SeasonTab = (typeof SEASON_TABS)[number]
