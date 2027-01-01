export const USER_TABS = [
  "accounts",
  "words",
  "emails",
  "vpn",
  "login",
] as const
export type UserTab = (typeof USER_TABS)[number]
