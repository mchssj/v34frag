// Contrato provisorio del matchmaking (plan docs/bitacora/2026-10-28-matchmaking). Cuando la API
// exista, estos tipos salen de `Schemas[...]` con `pnpm gen:api` y este archivo se borra.

import type { RoomPlayer } from "@/features/mixes/lib/room"
import type { COUNTRIES } from "@/features/profile/lib/schemas"

export type Country = (typeof COUNTRIES)[number]

export type LobbyStatus =
  | "accepting"
  | "veto"
  | "waiting_server"
  | "assigned"
  | "connecting"
  | "live"
  | "finished"
  | "cancelled"

/** Si la cuenta es VIP (`is_vip()`). Los cosméticos de la tienda llegan con la tienda. */
export type MmVip = {
  vip?: boolean
  /** Insignia de verificado (replanteo 94); sin la 94, no viene. */
  verified?: "gray" | "gold" | null
}

export type MmPlayer = MmVip & {
  player_id: string
  nick: string
  level: number
  elo: number
  team: 1 | 2
  /** Dúo: los dos del grupo comparten el id y van siempre al mismo equipo. */
  party_id: string | null
  is_captain: boolean
  accepted: boolean
  /** null: no se sabe quién está, solo cuántos (`MmLobby.presence`, en una PCW). */
  connected: boolean | null
  /** Desconectado durante la partida: hasta cuándo puede volver. */
  left_until: string | null
  /** No volvió a tiempo (plan, decisión "Abandono"). */
  abandoned: boolean
  /** Entró a la partida en vivo en lugar de uno que abandonó (replanteo 75). */
  replacement?: boolean
  /** Abandonó y su reemplazo ya entró al servidor. */
  replaced?: boolean
  is_me: boolean
  /** Si su ficha tiene SteamID; sin vincular hace !claim en el servidor de la sala. Sin el campo, vinculado. */
  linked?: boolean
  photo_url: string | null
  country: Country | null
  /** Agente del anticheat activo (`ac_public_status`). */
  anticheat: boolean
  /** Últimos 5 resultados, del más nuevo al más viejo. */
  form: ("W" | "L")[]
  /** Su mejor mapa en las últimas partidas. */
  fav_map: { map: string; win_pct: number } | null
  /** Partidas anteriores con este jugador (de quien mira): en su equipo y en contra. */
  meetings: { with: MmMeeting[]; against: MmMeeting[] }
  /** Último cambio de ELO (la flecha de la tarjeta); null sin partidas. */
  elo_trend: number | null
  /** Sus últimas 30 partidas; null si no tiene ninguna. */
  recent: MmRecent | null
}

export type MmMeeting = {
  match_id: string
  map: string | null
  played_at: string
  /** Si ganó quien mira. */
  won: boolean
  score: string
}

/** Promedios de las últimas 30 partidas de un jugador (vista `player_recent_stats`). */
export type MmRecent = {
  matches: number
  win_pct: number
  rating: number
  k: number
  d: number
  a: number
  kd: number
  kr: number
  adr: number
}

export type MmClip = {
  id: string
  /** `ace`, `4k`, `3k` o `clutch_N`, como en `GET /matches/{id}/clips`. */
  type: string
  round: number
  player_id: string | null
  nick: string
  kills: number
  video: {
    status:
      "pending" | "processing" | "done" | "failed" | "skipped" | "unavailable"
    url: string | null
    embed_url: string | null
    seconds: number | null
  }
}

/** La partida de la sala: desde que está en vivo. */
export type MmMatch = {
  score1: number
  score2: number
  /** Rondas de cada equipo por mitad (y prórroga); null si el resultado no lo trae. */
  halves: [number, number][] | null
  rounds: number
  winner: 1 | 2 | null
  played_at: string
  demo_url: string | null
  /** Estadísticas de la partida, con el mismo modelo que la sala de Mixes (`key` = player_id). */
  stats: RoomPlayer[]
  clips: MmClip[]
}

export type MmServer = {
  name: string
  address: string
  /** Solo la reciben los 10 de la sala, desde `assigned`. */
  password: string
  /** SourceTV (`game_servers.tv_port`), para "Ver en CM League TV". */
  tv: { host: string; port: number } | null
}

export type MmVetoMap = {
  name: string
  /** "Dust2"; el nombre del servidor es `name`. */
  label: string
  image_url: string | null
  /** % de victorias de cada equipo en este mapa (promedio de sus jugadores); null sin datos. */
  team1_win_pct: number | null
  team2_win_pct: number | null
}

export type MmVetoBan = {
  seq: number
  /** null: preveto de los VIP, sin bando. */
  team: 1 | 2 | null
  map: string
  /** (replanteo 146) Cuántos VIP prevetaron el mapa; null o sin el campo, un baneo del veto. */
  vip_votes?: number | null
  /** El capitán no baneó a tiempo y se baneó uno al azar. */
  auto: boolean
  /** "pick": el mapa se eligió para jugarse (PCW BO3 y BO5). Sin el campo, ban. */
  kind?: "ban" | "pick"
}

export type MmVeto = {
  /** null cuando el modo no tiene mapas configurados. */
  pool: MmVetoMap[] | null
  bans: MmVetoBan[]
  /** Equipo que banea ahora; null = terminó. */
  turn: 1 | 2 | null
  deadline: string | null
  /** Qué toca en este turno; sin el campo, ban (el matchmaking solo banea). */
  next_kind?: "ban" | "pick"
}

export type MmChatMessage = {
  id: string
  nick: string
  /** null = a todos; si no, solo lo ve ese equipo. */
  team: 1 | 2 | null
  message: string
  created_at: string
}

export type ReportReason = "afk" | "toxic" | "cheat" | "abandon" | "other"

export type MmLobby = {
  id: string
  mode: string
  /** Imagen fija de la tarjeta del MVP (Administración › Matchmaking › General). */
  mvp_image_url?: string | null
  region: string | null
  match: MmMatch | null
  status: LobbyStatus
  map: string | null
  accept_deadline: string | null
  veto: MmVeto | null
  connect_deadline: string | null
  players: MmPlayer[]
  server: MmServer | null
  match_id: string | null
  end_reason: string | null
  /** player_id de los que ya reportó el que mira en esta sala. */
  reported: string[]
  /** A quién felicitó el que mira en esta partida (uno por partida). */
  commended: string | null
  /** ELO en juego para el que mira; null si el modo no da ELO. */
  elo_stake: { win: number; loss: number } | null
  /** Reemplazos de la sala: buscando, tomados y los que entraron (replanteo 78). */
  replacements?: MmReplacement[]
  /** Nombre de cada bando en lugar de "Equipo A/B" (la sala de una PCW usa la misma sala). */
  sides?: { 1: string; 2: string }
  /** El tipo de partida en la cabecera, en lugar de "Matchmaking 5v5" (por ejemplo, "PCW BO3"). */
  kind_label?: string
  /** Cuántos hay en el lado de cada equipo, cuando no se sabe quiénes (PCW). */
  presence?: [number, number]
  /** Un solo chat, el general (PCW). */
  one_chat?: boolean
  /** La explicación del estado en el centro, en lugar de la del matchmaking. */
  status_hint?: string
  /** El escudo de cada bando que juega como equipo (PCW); sin él, la foto del capitán. */
  crests?: {
    1?: { name: string; tag: string | null; logo_url?: string | null } | null
    2?: { name: string; tag: string | null; logo_url?: string | null } | null
  }
}

/** Un reemplazo de la sala (`mm_lobby_replacements`, replanteo 78). */
export type MmReplacement = {
  team: 1 | 2
  /** open: se busca; taken: lo tomó y todavía no entró al servidor; connected: entró. */
  status: "open" | "taken" | "connected"
  replaced_player_id: string | null
  replaced_nick: string | null
  by_player_id: string | null
  by_nick: string | null
  /** La ronda en que se pidió y en la que entró; null si no se sabe. */
  left_round: number | null
  joined_round: number | null
  /** Hasta cuándo tiene para entrar al servidor (solo tomado). */
  connect_deadline: string | null
}

export type MmQueue = {
  mode: string
  region: string | null
  joined_at: string
  position: number
  /** ± ELO que acepta hoy la búsqueda; null = sin límite. */
  elo_window: number | null
  /** Espera estimada en segundos; null sin datos o sin servidores libres. */
  eta_s: number | null
}

export type MmPartyMember = MmVip & {
  player_id: string
  nick: string
  /** Foto de la ficha o, si no tiene, el avatar del perfil (replanteo 55). */
  photo_url?: string | null
  level: number
  elo: number
  is_me: boolean
  is_leader: boolean
}

export type MmParty = {
  id: string
  members: MmPartyMember[]
  max_size: number
  /** Invitación que mandó el grupo y todavía no se respondió. */
  pending: { to_nick: string; expires_at: string } | null
}

/** Chat del grupo en Jugar (prototipo, sin backend): lo ven solo los del grupo y se borra cuando el grupo se deshace. */
export type MmPartyChatMessage = {
  id: string
  nick: string
  message: string
  created_at: string
  /** Quién lo escribió (para el menú del nombre); null en los avisos. */
  player_id?: string | null
  /** Aviso del grupo ("X se unió al grupo"), sin autor. */
  system?: boolean
}

export type MmInvite = {
  id: string
  from: Omit<MmPartyMember, "is_me" | "is_leader">
  expires_at: string
}

/** Resultado de la búsqueda para invitar al dúo. */
export type MmPlayerHit = Omit<MmPartyMember, "is_me" | "is_leader">

export type MmPenalty = { until: string; level: number }

export type MmMode = {
  mode: string
  players_per_team: number
  enabled: boolean
  /** 2v2 y 1v1 no dan ELO (plan, decisión "ELO en 2v2 y 1v1"). */
  affects_elo: boolean
  /** Juego del modo (replanteo 178): v34, csso o csgo. Sin él, v34. */
  game?: string
}

export type InvitePref = "private" | "public"

/** La ficha del que mira: la tarjeta del medio y el ELO de arriba. */
export type MmMe = MmVip & {
  nick: string
  country: Country | null
  photo_url: string | null
  elo: number
  level: number
  /** Últimos 5 resultados, del más nuevo al más viejo. */
  recent: ("W" | "L")[]
}

export type MmSound = { id: string; name: string; url: string }

export type MmFriend = {
  player_id: string
  nick: string
  level: number
  /** Insignia de verificado (replanteo 94). */
  verified?: "gray" | "gold" | null
  /** (replanteo 85) Son amigos los dos: el estado se ve siempre. */
  status: "free" | "queue" | "playing" | "offline"
}

/** Una solicitud de amistad pendiente (replanteo 85): la que te enviaron o la que enviaste. */
export type MmFriendRequest = {
  player_id: string
  nick: string
  level: number
  created_at: string
}

/** (replanteo 183) Los juegos de la cola. */
export type MmGame = "v34" | "csso" | "csgo"

/** Lo que frena a quien mira en un juego. */
export type MmGameBlocks = {
  ban: { until: string; reason: string } | null
  penalty: MmPenalty | null
  block_reason: string | null
}

export type MmSanction = {
  id: string
  kind: "penalty" | "mm_ban" | "server_ban"
  /** null = en todos los juegos (un baneo del servidor). Falta en las respuestas viejas: v34. */
  game?: string | null
  reason: string
  created_at: string
  /** null = sin vencimiento. */
  until: string | null
}

export type MmState = {
  /** Hora del servidor: la usan las cuentas regresivas (`serverClock`). */
  server_now?: string
  open: boolean
  me: MmMe
  /** Solo los habilitados. */
  modes: MmMode[]
  /** Regiones de los servidores con matchmaking. */
  regions: string[]
  max_party_size: number
  invites_pref: InvitePref
  queue_size: number
  /** Jugadores con la página abierta o en una sala. */
  active_players: number
  live_matches: number
  queue: MmQueue | null
  /** La sala abierta (aceptando, veto, conectando o en vivo). */
  lobby: MmLobby | null
  /** La última sala terminada, sin las estadísticas: la pestaña "Tu última partida" (replanteo 60). */
  last_lobby?: MmLobby | null
  /**
   * (replanteo 115) El estado liviano no trae la última sala armada: solo cuál es y su versión. La sala se pide
   * aparte (`GET /api/v1/mm/last-lobby`) y solo de nuevo cuando cambia `rev`.
   */
  last_lobby_ref?: { id: string; rev: string } | null
  /** Cuándo lo sacamos de la cola por cerrar la web, si fue en los últimos 10 min (replanteo 63). */
  queue_dropped_at?: string | null
  party: MmParty | null
  invites: MmInvite[]
  penalty: MmPenalty | null
  /** Bloqueo de compañeros: con quién no te toca en el mismo equipo. */
  blocks: {
    /** (replanteo 135) `super`: super bloqueo del admin, se respeta aunque los equipos queden desparejos. */
    list: { player_id: string; nick: string; super?: boolean }[]
    /** (replanteo 128) null: sin tope (admin). */
    max: number | null
    vip_only: boolean
    /** Si esta cuenta puede usarlo. */
    allowed: boolean
    /** (replanteo 104) Bloqueos nuevos que le quedan en 7 días; `changes_left` null: sin límite. */
    changes?: {
      changes_week: number
      changes_left: number | null
      /** Cuándo se libera el próximo, si no le quedan. */
      next_change_at: string | null
    } | null
  }
  /** Quién está buscando ahora, por modo y por nivel. */
  queue_activity: {
    modes: { mode: string; searching: number; missing: number }[]
    levels: { label: string; count: number }[]
    /** Quiénes están buscando, los que más esperan primero (hasta 50). */
    players: { player_id: string; nick: string; level: number; mode: string }[]
  }
  /**
   * Autoaceptar partida (Kyan, 2026-11-09): el servidor acepta por vos apenas se arma la partida. Solo VIP; si
   * se vence el VIP queda guardado pero no se aplica. Sin la migración 89 la API no lo manda.
   */
  auto_accept?: {
    enabled: boolean
    /** Si esta cuenta puede usarlo (VIP). */
    allowed: boolean
  }
  /**
   * (replanteo 146) Preveto de mapas: el mapa que los VIP banean antes del veto. null: apagado en la configuración.
   * Sin VIP, `modes` viene vacío.
   */
  preveto?: {
    /** Si esta cuenta puede elegir (VIP). */
    allowed: boolean
    modes: {
      mode: string
      /** Cuántos mapas se prevetan como máximo por partida en este modo. */
      max: number
      /** El mapa elegido; null si ninguno. */
      map: string | null
      pool: { name: string; label: string; image_url: string | null }[]
    }[]
  } | null
  /** Sonido de partida encontrada. */
  sounds: {
    /** Los que subieron los admins. */
    catalog: MmSound[]
    /** El elegido; null = el predeterminado. */
    selected: string | null
    /** El propio, si es VIP y subió uno. */
    custom: MmSound | null
    can_upload: boolean
    /** Qué reproducir; null = el predeterminado. */
    url: string | null
  }
  /** Sus amigos (aceptaron los dos). */
  friends: MmFriend[]
  /** (replanteo 85) Solicitudes pendientes: las que le enviaron y las que envió. */
  friend_requests: { received: MmFriendRequest[]; sent: MmFriendRequest[] }
  /** Historial propio: sanciones de la cola, exclusiones y baneos del servidor. */
  sanctions: {
    items: MmSanction[]
    /** Escalón actual de la escalera de sanciones y cuándo baja. */
    level: number
    level_resets_at: string | null
    /** (replanteo 183) El escalón de cada juego; un juego sin faltas no aparece. `level` es el de v34. */
    levels?: Record<string, { level: number; level_resets_at: string | null }>
  }
  /** Anticheat: si la cola se lo exige a quien mira (todos o solo las cuentas en riesgo) y cómo está su agente. */
  anticheat: {
    required: boolean
    status: "ok" | "no_agent" | "stale"
    /** (replanteo 163) Solo lo necesita por ser una cuenta nueva: partidas que le faltan para jugar sin él. */
    matches_left?: number | null
    /**
     * (replanteo 197) Juegos donde el anticheat abierto es una versión vieja, con la que piden: el servidor expulsa con ella,
     * aunque la cuenta no lo necesite. Null o sin el juego = sirve.
     */
    outdated?: Record<string, string> | null
  }
  /** Exclusión del matchmaking por un reporte. */
  ban: { until: string; reason: string } | null
  /** Cuenta nueva: lo que le falta para poder jugar; null = ya puede. */
  newcomer: { mixes_left: number; days_left: number } | null
  servers: {
    free: number
    total: number
    /** (replanteo 178) Los de cada juego; un juego sin servidores de matchmaking no aparece. */
    by_game?: Record<string, { free: number; total: number }>
  }
  /** Cierre de la temporada si es dentro de la próxima hora. */
  season: { ends_at: string; queue_closes_at: string } | null
  /** Por qué no puede entrar (sin ficha, sin SteamID, sanción…); null = puede. */
  block_reason: string | null
  /** (replanteo 183) Lo mismo por juego: `ban`, `penalty` y `block_reason` de arriba son los de v34. */
  by_game?: Record<string, MmGameBlocks>
  /** (replanteo 191) La cola de cada juego; `queue_size`, `active_players`, `live_matches` y los niveles suman todos. */
  queue_by_game?: Record<string, MmGameQueue>
  /** (replanteo 165) La conexión está frenada por VPN, proxy o datacenter. Solo viene en el estado completo. */
  vpn_blocked?: boolean
}

/** (replanteo 191) Quiénes buscan y juegan en un juego. */
export type MmGameQueue = {
  size: number
  active_players: number
  live_matches: number
  levels: MmState["queue_activity"]["levels"]
}

/** Evento del socket: solo el tipo y la sala; el estado se vuelve a pedir por REST. */
export type MmEvent = {
  t: string
  lobby?: string
  /** Lo que cambió (replanteo 59): tamaños de la cola, plazo de la sala encontrada, quién aceptó, el veto. */
  d?: unknown
  /** En `friend.searching`: el amigo que entró a la cola. */
  friend?: { player_id: string; nick: string }
}

export type PasswordKind = "mix" | "idle"

export type MmPasswordEntry = {
  id: string
  password: string
  kind: PasswordKind
  lobby_id: string | null
  /** "plugin", "system" o el alias del admin que la rotó. */
  set_by: string
  created_at: string
  /** null = pedida por un admin y el servidor todavía no la puso. */
  applied_at: string | null
}

export type MmAdminServer = {
  id: string
  name: string
  address: string
  state: "free" | "lobby" | "booking" | "live" | "offline"
  region: string | null
  mm_enabled: boolean
  official_enabled?: boolean
  pcw_enabled?: boolean
  password: MmPasswordEntry | null
}

/** Aviso de la cola en Discord (replanteo 57): uno cada 15 minutos para todos; el staff, siempre. */
export type QueuePingStatus = {
  staff: boolean
  queued: boolean
  /** Desde cuándo se puede volver a avisar; null si ya se puede. */
  next_at: string | null
  can_ping: boolean
}

/** La página del link de un reemplazo (`mm_replace_info`, replanteo 75). */
export type MmReplaceInfo = {
  /** expired: venció o la partida terminó; cancelled: el que lo tomó no entró. */
  status: "open" | "taken" | "connected" | "expired" | "cancelled"
  /** Lo tomé yo: lleva a la sala. */
  mine: boolean
  lobby_id: string | null
  mode: string
  map: string | null
  team: 1 | 2
  team_name: string | null
  score: { a: number; b: number } | null
  rounds_left: number | null
  expires_at: string
  /** Por qué no lo puedo tomar (la misma regla que para entrar a la cola); null si puedo. */
  reason: string | null
  /** El que se fue y la ronda en que se pidió (replanteo 78). */
  replaced_player_id?: string | null
  replaced_nick?: string | null
  left_round?: number | null
  /** La sala en vista previa, sin el servidor; solo mientras se puede tomar (replanteo 78). */
  room?: MmLobby | null
}

/** Administración › Matchmaking › General (`mm_config` más los modos). */
export type MmAdminConfig = {
  open: boolean
  modes: MmMode[]
  max_party_size: number
  party_max_elo_gap: number
  accept_seconds: number
  veto_seconds: number
  /** (replanteo 146) Mapas que los VIP prevetan como máximo por partida (0: apagado). */
  vip_preveto_max: number
  connect_minutes: number
  server_wait_minutes: number
  elo_window_start: number
  elo_window_step: number
  elo_window_every_s: number
  elo_window_max: number
  elo_unlimited_after_s: number
  /** Minutos de cada escalón de sanción. */
  penalty_ladder: number[]
  reconnect_minutes: number
  /** Exigir el agente del anticheat para jugar. */
  require_anticheat: boolean
  max_blocks: number
  blocks_vip_only: boolean
  /** (replanteo 104) Cuánto puede empeorar la diferencia de ELO de armado (en total) por respetar los bloqueos. */
  block_margin: number
  /** Bloqueos nuevos por cuenta en 7 días (0: sin límite). */
  block_changes_week: number
  min_mixes: number
  min_account_days: number
  season_queue_close_minutes: number
  /** Repartir los equipos con el ELO de armado: ELO + ajuste por el rating reciente (replanteo 73). */
  balance_rating: boolean
  /** Puntos de ELO de armado por cada 1,00 de rating sobre o bajo 1,00. */
  balance_rating_weight: number
  /** Máximo que el rating sube o baja el ELO de armado. */
  balance_rating_cap: number
  /** Mapas con rating 1,00 que se suman para corregir el de los que jugaron poco. */
  balance_rating_prior_maps: number
  /** Días de partidas 5v5 que se miran. */
  balance_rating_days: number
  /** Llamar reemplazos en Discord cuando alguien abandona una sala en vivo, y !callreplace (replanteo 75). */
  replace_enabled: boolean
  replace_link_minutes: number
  /** No se llama si quedan menos rondas que esto para el fin del tiempo reglamentario. */
  replace_min_rounds_left: number
  /** !callreplace pasa con más de este porcentaje de los compañeros conectados. */
  replace_vote_pct: number
  replace_vote_seconds: number
  replace_vote_cooldown_s: number
  /** Segundos desconectado antes de que su equipo pueda pedir el reemplazo con !callreplace (replanteo 109). */
  replace_min_away_s: number
  /** ELO que pierde el que abandona (replanteo 78): si su equipo ganó, de min a max según la parte que no jugó. */
  abandon_win_min: number
  abandon_win_max: number
  /** Si su equipo perdió o empató: de min a max, pero nunca menos que una derrota normal. */
  abandon_loss_min: number
  abandon_loss_max: number
  /** Imagen de la tarjeta del MVP; se sube y se quita aparte (no viaja en saveConfig). */
  mvp_image_url?: string | null
}

export type MmAdminMap = {
  name: string
  label: string
  image_url: string | null
  /** Está en el veto del modo elegido (`mm_mode_maps`). */
  in_mm: boolean
}

export type ReportStatus = "pending" | "dismissed" | "warned" | "banned"

export type MmAdminReport = {
  id: string
  /** null: denuncia desde el chat del grupo (replanteo 93). */
  lobby_id: string | null
  mode: string | null
  /** La denuncia desde el chat del grupo: el mensaje, como prueba. */
  message?: string | null
  reporter: string
  reported: string
  reported_user_id: string
  /** (replanteo 176) La partida: la del reporte, o la de su sala. null desde el chat del grupo. */
  match_id?: string | null
  match_kind?: "mix" | "pcw" | "official" | "mm" | null
  reason: ReportReason
  note: string | null
  created_at: string
  status: ReportStatus
}

export type MmAdminBan = {
  user_id: string
  nick: string
  until: string
  reason: string
}

/** Sanción automática de la cola vigente (replanteo 61): el motivo es el de la última falta. */
export type MmAdminPenalty = {
  user_id: string
  player_id: string | null
  nick: string | null
  level: number
  max_level: number
  reason: string | null
  since: string | null
  until: string
}

/** Una fila de `mm_stats_daily`. */
export type MmStatsDay = {
  day: string
  mode: string
  lobbies: number
  played: number
  cancelled: Record<string, number>
  avg_wait_s: number
  p90_wait_s: number
  avg_elo_diff: number
  abandons: number
}

// Administración › Matchmaking › Aceptaciones (replanteo 169): cuánto tarda cada jugador en aceptar.
export type MmAcceptSignal = "muy_rapido" | "rapido" | "parejo"
export type MmAcceptTime = {
  user_id: string
  player_id: string
  nick: string | null
  accepts: number
  median_ms: number | null
  min_ms: number | null
  spread_ms: number | null
  fast: number
  too_fast: number
  last_at: string
  signals: MmAcceptSignal[]
}
export type MmAcceptSort =
  "median_ms" | "min_ms" | "spread_ms" | "accepts" | "too_fast" | "last_at"
export type MmAcceptFilter = {
  days: 7 | 30 | 90
  signals?: boolean
  q?: string
  sort: MmAcceptSort
  order: "asc" | "desc"
  page: number
  /** (replanteo 186) Solo las salas de este juego. */
  game?: MmGame
}
export const MM_ACCEPTS_PER = 20

export type MmAdminLobby = {
  id: string
  mode: string
  status: LobbyStatus
  map: string | null
  server: string | null
  players: number
  created_at: string
}

/** Lo que se muestra debajo de Mi grupo; sale de rutas que ya existen. */
export type MmFeed = {
  /** La mejor jugada de la semana; null si no hay. */
  highlight: {
    match_id: string
    nick: string
    title: string
    image_url: string | null
  } | null
  live: {
    uid: string
    map: string | null
    image_url: string | null
    side1_name: string
    side2_name: string
    score1: number
    score2: number
    round: number
  }[]
  recent: {
    match_id: string
    map: string | null
    image_url: string | null
    won: boolean
    score: string
    kills: number
    deaths: number
    rating: number | null
    elo_delta: number | null
  }[]
  top: {
    position: number
    nick: string
    /** La ficha: para el avatar puesto (bitácora 2026-11-14-avatar-en-toda-la-web). */
    player_id?: string
    photo_url: string | null
    elo: number
    level: number
  }[]
}
