import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"
import type { AnchorHTMLAttributes, ReactNode } from "react"
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import { tokenStore } from "@/auth/tokenStore"
import { TooltipProvider } from "@/components/ui/tooltip"
import { session } from "@/test/fakes"
import { renderWithQuery } from "@/test/render"
import { PlayerProfile } from "./PlayerProfile"
import type { PlayerSearch } from "../lib/search"

const navigate = vi.hoisted(() => vi.fn())
vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useNavigate: () => navigate,
  Link: ({
    to,
    children,
    params,
    search,
    ...rest
  }: {
    to: string
    params?: unknown
    search?: unknown
    children: ReactNode
  } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) => {
    void params
    void search
    return (
      <a href={to} {...rest}>
        {children}
      </a>
    )
  },
}))

const API = "http://api.test"
const server = setupServer()
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterEach(() => {
  server.resetHandlers()
  vi.clearAllMocks()
})
afterAll(() => server.close())

const page = <T,>(items: T[]) => ({
  items,
  total: items.length,
  page: 1,
  per: 20,
  sort: "x",
  order: "desc",
})

const details = {
  avatar_url: null,
  real_name: "Martín Ruiz",
  country: "Argentina",
  game_role: "IGL",
  steam: "STEAM_0:0:797529184",
  faceit: "kyantares",
  discord: "zeta.ar",
  joined_at: "2026-03-14T12:00:00Z",
  last_seen: "2026-10-24T20:00:00Z",
}

const detail = (o: Record<string, unknown> = {}) => ({
  id: "p1",
  alias: "Zeta",
  has_account: true,
  has_steam: true,
  photo_url: null,
  elo: 1062,
  level: 5,
  elo_matches: 20,
  maps: 20,
  rating: 1.24,
  kd: 1.3,
  wins: 10,
  losses: 10,
  teams: [
    { id: "t1", name: "Furia Sur", tag: "FUR" },
    { id: "t2", name: "Brava", tag: "BRV" },
  ],
  steam_id: null,
  steam_ids: [],
  bio: "IGL desde 2024.",
  achievements: "Campeón Liga Apertura 2025",
  team_history_text: "ARVUM\nSOVIET",
  privacy: "public",
  verification: { kind: "gold", note: "Jugador profesional" },
  peak_elo: 1078,
  stats: {
    maps: 20,
    rounds: 472,
    kills: 428,
    deaths: 330,
    assists: 74,
    damage: 44676,
    rating: 1.24,
    kd: 1.3,
    hs: 54.9,
    adr: 94.7,
    wins: 10,
    losses: 10,
  },
  details,
  private: false,
  ...o,
})

const match = {
  match_id: "m1",
  kind: "mix",
  played_at: "2026-10-24T21:30:00Z",
  map: "de_dust2",
  side1_name: "A",
  side2_name: "B",
  score1: 16,
  score2: 3,
  side: 1,
  won: true,
  parent_match_id: null,
  game_nick: "zeta",
  kills: 12,
  deaths: 10,
  assists: 1,
  headshots: 5,
  damage: 1200,
  rounds: 19,
  rating: 1.11,
  elo_before: 1035,
  elo_after: 1062,
  elo_delta: 27,
  demo_status: null,
  event: null,
  label: null,
}

function api(
  o: {
    detail?: unknown
    me?: string | null
    extra?: Parameters<typeof server.use>
  } = {}
) {
  // Los de `extra` van primero: en MSW gana el primer handler que coincide.
  server.use(
    ...(o.extra ?? []),
    http.get(`${API}/api/v1/me/profile`, () =>
      HttpResponse.json({
        user: {},
        details: {},
        player:
          o.me === null
            ? null
            : {
                id: o.me ?? "otro",
                nick: "x",
                photo_url: null,
                steam_id: null,
              },
        teams: [],
        matches_played: 0,
        preferences: {},
      })
    ),
    http.get(`${API}/api/v1/players/Zeta`, () =>
      HttpResponse.json(o.detail ?? detail())
    ),
    // Baneos vigentes (2026-12-28): ninguno, salvo que el caso los pida.
    http.get(`${API}/api/v1/players/:id/bans`, () =>
      HttpResponse.json(page([]))
    ),
    // Comentarios y votos (replanteo 91).
    http.get(`${API}/api/v1/players/:id/wall`, () =>
      HttpResponse.json({
        likes: 12,
        dislikes: 2,
        my_vote: null,
        can_vote: false,
        is_owner: false,
        comments_open: true,
        can_comment: false,
        total: 1,
        items: [
          {
            id: "c1",
            body: "Gran IGL",
            created_at: "2026-11-09T03:00:00Z",
            author: {
              player_id: "p9",
              nick: "kz.flick",
              photo_url: null,
              level: 9,
              verified: null,
            },
            mine: false,
            can_delete: false,
          },
        ],
      })
    ),
    // Clips destacados (replanteo 76): por id, sin destacados salvo que el caso los pida.
    http.get(`${API}/api/v1/players/:id/clips/featured`, () =>
      HttpResponse.json({ items: [] })
    ),
    http.get(`${API}/api/v1/players/Zeta/elo-history`, () =>
      HttpResponse.json(
        page([
          {
            match_id: "m2",
            map: "de_nuke",
            at: "2026-10-24T21:00:00Z",
            elo_before: 1035,
            elo_after: 1062,
            elo_delta: 27,
          },
          {
            match_id: "m1",
            map: "de_dust2",
            at: "2026-10-23T21:00:00Z",
            elo_before: 1050,
            elo_after: 1035,
            elo_delta: -15,
          },
        ])
      )
    ),
    http.get(`${API}/api/v1/players/Zeta/matches`, () =>
      HttpResponse.json(page([match]))
    ),
    http.get(`${API}/api/v1/players/Zeta/medals/summary`, () =>
      HttpResponse.json(
        page([
          {
            title: "CAMPEÓN TORNEO TITAN 2",
            design: {
              id: "00000000-0000-4000-8000-000000000001",
              key: "campeon_torneo",
              template: "campeon_torneo",
              title: "Campeón de torneo",
              number: null,
              label: "CM LEAGUE",
              band: "CAMPEÓN",
              metal: "oro",
              accent: "campeon",
            },
            count: 1,
            last_at: "",
          },
        ])
      )
    ),
    http.get(`${API}/api/v1/players/Zeta/elo-adjustments`, () =>
      HttpResponse.json(
        page([
          {
            id: 2,
            kind: "delta",
            delta: 20,
            set_elo: null,
            reason: "Mix caído",
            applied_at: "2026-10-16T02:04:00Z",
          },
        ])
      )
    ),
    http.get(`${API}/api/v1/players/Zeta/teams`, () =>
      HttpResponse.json(
        page([
          {
            team: { id: "t1", name: "Furia Sur", tag: "FUR" },
            role: "player",
            is_captain: true,
            joined_at: "2026-03-10T12:00:00Z",
            left_at: null,
          },
          {
            team: { id: "t9", name: "Nómades", tag: "" },
            role: "sub",
            is_captain: false,
            joined_at: null,
            left_at: "2026-02-01T00:00:00Z",
          },
        ])
      )
    ),
    http.get(`${API}/api/v1/players/Zeta/seasons`, () =>
      HttpResponse.json(page([]))
    ),
    // El historial llega sin logo: se completa con el detalle de cada equipo.
    http.get(`${API}/api/v1/teams/:id`, ({ params }) =>
      HttpResponse.json({
        id: params.id,
        logo_url: params.id === "t1" ? "https://img.test/furia.png" : null,
      })
    ),
    http.get(`${API}/api/v1/players/Zeta/titles`, () =>
      HttpResponse.json(
        page([
          {
            event: { id: "e1", name: "Copa Invierno 2025" },
            result: "champion",
            team: { id: "t1", name: "Furia Sur", tag: "FUR" },
            at: "2025-08-12T00:00:00Z",
          },
        ])
      )
    )
  )
}

function renderProfile(search: PlayerSearch = {}) {
  const onChange = vi.fn()
  const r = renderWithQuery(
    <TooltipProvider>
      <PlayerProfile nick="Zeta" search={search} onChange={onChange} />
    </TooltipProvider>
  )
  return { ...r, onChange }
}

describe("Perfil público", () => {
  const featured = {
    clip: {
      id: "c1",
      position: 1,
      type: "ace",
      priority: 1,
      round: 14,
      round_seconds: 20,
      round_won: true,
      player: null,
      game_nick: "Zeta",
      steam_id: null,
      kills: 5,
      kill_ticks: [],
      clutch_vs: null,
      clutch_start_tick: null,
      end_tick: null,
      tickrate: 66,
      demo_seconds: 1,
      video: {
        status: "done",
        url: "https://clips.test/a.mp4",
        embed_url: null,
        seconds: 21,
      },
      vip: false,
      review: null,
    },
    match: { id: "m1", map: "de_dust2", played_at: "2026-11-02T20:00:00Z" },
  }
  it("la pestaña Clips aparece solo con destacados y muestra el primero", async () => {
    api({
      extra: [
        http.get(`${API}/api/v1/players/:id/clips/featured`, () =>
          HttpResponse.json({ items: [featured] })
        ),
      ],
    })
    renderProfile({ tab: "clips" })
    expect(
      await screen.findByRole("tab", { name: /Clips/ })
    ).toBeInTheDocument()
    expect(
      await screen.findByRole("heading", { name: "ACE en de_dust2" })
    ).toBeInTheDocument()
    expect(screen.getByText("Destacado 1 de 1")).toBeInTheDocument()
  })

  it.each([true, false])(
    "Clips: filtra por tipo y la estrella es solo del dueño (dueño: %s)",
    async (owner) => {
      const other = {
        clip: { ...featured.clip, id: "c2", type: "clutch_4", priority: 3 },
        match: { ...featured.match, map: "de_nuke" },
      }
      const calls: string[] = []
      api({
        me: owner ? "p1" : "otro",
        extra: [
          http.get(`${API}/api/v1/players/:id/clips/featured`, () =>
            HttpResponse.json({ items: [featured, other] })
          ),
          ...(owner
            ? [
                http.get(`${API}/api/v1/me/clips`, () =>
                  HttpResponse.json({ favorites: ["c2"], clips: [] })
                ),
                http.delete(
                  `${API}/api/v1/me/clips/:id/favorite`,
                  ({ params }) => {
                    calls.push(String(params.id))
                    return new HttpResponse(null, { status: 204 })
                  }
                ),
              ]
            : []),
        ],
      })
      const { user } = renderProfile({ tab: "clips" })
      await user.click(await screen.findByRole("radio", { name: /^1v4 ?1$/ }))
      expect(
        screen.getByRole("heading", { name: "1v4 en de_nuke" })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole("button", { name: "Ver ACE en de_dust2" })
      ).not.toBeInTheDocument()
      if (!owner) {
        expect(
          screen.queryByRole("button", { name: /favorito/ })
        ).not.toBeInTheDocument()
        return
      }
      const star = await screen.findByRole("button", {
        name: "Sacar 1v4 en de_nuke de favoritos",
      })
      await vi.waitFor(() => expect(star).toBeEnabled())
      await user.click(star)
      await vi.waitFor(() => expect(calls).toEqual(["c2"]))
    }
  )

  it("sin destacados no hay pestaña Clips", async () => {
    api()
    renderProfile()
    await screen.findByRole("heading", { name: "Zeta" })
    await screen.findByRole("tab", { name: /Resumen/ })
    expect(screen.queryByRole("tab", { name: /Clips/ })).not.toBeInTheDocument()
  })

  it("cabecera, nivel, tiles y resumen de un perfil público", async () => {
    api()
    renderProfile()

    expect(
      await screen.findByRole("heading", { name: "Zeta" })
    ).toBeInTheDocument()
    expect(screen.getByText("Martín Ruiz")).toBeInTheDocument()
    expect(screen.getByText("Steam vinculado")).toBeInTheDocument()
    // (replanteo 90) La insignia de verificado al lado del nick, y los votos.
    expect(
      screen.getByRole("button", { name: "Cuenta verificada destacada" })
    ).toBeInTheDocument()
    expect(
      await screen.findByRole("button", { name: "Me gusta: 12" })
    ).toBeDisabled()
    expect(screen.getByRole("link", { name: "+ Brava" })).toBeInTheDocument()
    // El SteamID escrito a mano no se muestra ni da botón de Steam; FACEIT sí.
    expect(screen.queryByText(/STEAM_0/)).not.toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "Steam" })
    ).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "FACEIT" })).toHaveAttribute(
      "href",
      "https://www.faceit.com/es/players/kyantares"
    )
    expect(screen.getByText("Máximo de la temporada 1078")).toBeInTheDocument()
    expect(
      screen.getByText("Faltan 139 ELO para nivel 6 (1201).")
    ).toBeInTheDocument()
    expect(screen.getByText("10 de 20")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Comparar/ })).toBeInTheDocument()

    expect(await screen.findByText("Mix · de_dust2")).toBeInTheDocument()
    expect(screen.getByText("+27")).toBeInTheDocument()
    expect(
      await screen.findByText("CAMPEÓN TORNEO TITAN 2")
    ).toBeInTheDocument()
    expect(await screen.findByText("Ajustes de ELO")).toBeInTheDocument()
    expect(screen.getByText("Mix caído")).toBeInTheDocument()
    expect(
      await screen.findByRole("img", {
        name: /ELO en los últimos 2 mixes: de 1035 a 1062/,
      })
    ).toBeInTheDocument()
  })

  it("perfil privado visto por otro jugador", async () => {
    api({
      detail: detail({ privacy: "private", private: true, details: null }),
    })
    renderProfile()
    expect(
      await screen.findByText("Perfil privado: nombre, país y redes ocultos")
    ).toBeInTheDocument()
    expect(screen.queryByText("Martín Ruiz")).not.toBeInTheDocument()
    expect(screen.queryByText(/Miembro desde/)).not.toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "FACEIT" })
    ).not.toBeInTheDocument()
  })

  it("el dueño ve el aviso de privado y Editar perfil", async () => {
    api({ detail: detail({ privacy: "private" }), me: "p1" })
    renderProfile()
    expect(
      await screen.findByText(
        "Perfil privado · solo tú y los admins ven tus datos"
      )
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Editar perfil" })).toHaveAttribute(
      "href",
      "/profile"
    )
    expect(
      screen.queryByRole("link", { name: /Comparar/ })
    ).not.toBeInTheDocument()
  })

  it("ficha sin cuenta: sin aviso de !claim (se vincula desde Mi perfil)", async () => {
    api({ detail: detail({ has_account: false, elo: null, level: null }) })
    renderProfile()
    expect(
      await screen.findByText("Todavía no jugó mixes en el servidor.")
    ).toBeInTheDocument()
    expect(screen.queryByText(/!claim/)).not.toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "Generar código" })
    ).not.toBeInTheDocument()
  })

  it("un nick que no existe", async () => {
    api({
      extra: [
        http.get(`${API}/api/v1/players/Zeta`, () =>
          HttpResponse.json(
            { error: { code: "NOT_FOUND", message: "No" } },
            { status: 404 }
          )
        ),
      ],
    })
    renderProfile()
    expect(
      await screen.findByText("No existe un jugador con ese nick.")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "Ver el ranking" })
    ).toBeInTheDocument()
  })

  it("equipos: actuales con su rol y líder, anteriores y lo escrito en la web vieja", async () => {
    api()
    renderProfile({ tab: "equipos" })
    // El actual: tarjeta con "Activo" (su rol) y "Líder"; el anterior, en la lista de abajo.
    expect(await screen.findByText("Líder")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: /Actuales/ })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: /Anteriores/ })
    ).toBeInTheDocument()
    expect(screen.getByText("Activo")).toBeInTheDocument()
    expect(screen.getByText(/^Desde mar 2026 · /)).toBeInTheDocument()
    // El historial no trae el logo: llega con el detalle del equipo y reemplaza a la sigla.
    await waitFor(() =>
      expect(
        document.querySelector('img[src="https://img.test/furia.png"]')
      ).not.toBeNull()
    )
    expect(screen.queryByText("FUR")).not.toBeInTheDocument()
    expect(screen.getByText("ARVUM · SOVIET")).toBeInTheDocument()
  })

  it("temporadas vacías y bio con palmarés", async () => {
    api()
    const { unmount } = renderProfile({ tab: "temporadas" })
    expect(
      await screen.findByText("Todavía no terminó ninguna temporada")
    ).toBeInTheDocument()
    unmount()
    renderProfile({ tab: "bio" })
    const palmares = await screen.findByRole("region", { name: "Palmarés" })
    expect(within(palmares).getByText("Campeón")).toBeInTheDocument()
    expect(within(palmares).getByText("Copa Invierno 2025")).toBeInTheDocument()
    expect(screen.getByText("IGL desde 2024.")).toBeInTheDocument()
    // Los logros los escribe un admin, no el jugador: el perfil ya no los muestra.
    expect(
      screen.queryByText("Campeón Liga Apertura 2025")
    ).not.toBeInTheDocument()
  })

  it("temporadas: Recap si hay recap y las estadísticas de la temporada", async () => {
    const season = (number: number, has_recap: boolean) => ({
      rank: 3,
      eligible: true,
      elo: 1400,
      level: 7,
      peak_elo: 1450,
      matches: 20,
      wins: 12,
      losses: 8,
      elo_after: 1400,
      medal: null,
      has_recap,
      season: {
        id: `s${number}`,
        number,
        name: `Temporada ${number}`,
        ended_at: null,
        players: 40,
      },
    })
    api({
      extra: [
        http.get(`${API}/api/v1/players/Zeta/seasons`, () =>
          HttpResponse.json(page([season(2, true), season(1, false)]))
        ),
      ],
    })
    renderProfile({ tab: "temporadas" })
    const recaps = await screen.findAllByRole("link", { name: /^Recap$/ })
    expect(recaps).toHaveLength(1)
    expect(recaps[0]).toHaveAttribute("href", "/player/$nick/recap/$season")
    expect(
      screen.getAllByRole("link", { name: /Estadísticas de la temporada/ })
    ).toHaveLength(2)
    // Un jugador (no admin) no ve la temporada en curso.
    expect(screen.queryByText("EN VIVO · SOLO ADMINS")).not.toBeInTheDocument()
  })

  it("partidas: filtros y clic en una fila", async () => {
    api()
    const { user, onChange } = renderProfile({ tab: "partidas" })
    const table = await screen.findByRole("table")
    const row = await within(table).findByRole("link", {
      name: "Mix · de_dust2",
    })
    await user.click(row)
    expect(navigate).toHaveBeenCalledWith({
      to: "/match/$id",
      params: { id: "m1" },
    })
    await user.click(screen.getByRole("radio", { name: "PCW" }))
    expect(onChange).toHaveBeenCalledWith({ kind: "pcw", page: undefined })
    await user.click(screen.getByRole("tab", { name: "Mapas" }))
    expect(onChange).toHaveBeenCalledWith({
      tab: "mapas",
      kind: undefined,
      result: undefined,
      page: undefined,
    })
  })
})

describe("Perfil público: mapas", () => {
  it("cada versión tiene su tarjeta y las dos usan la foto del catálogo", async () => {
    api()
    server.use(
      http.get(`${API}/api/v1/players/Zeta/map-stats`, () =>
        HttpResponse.json(
          page([
            {
              map: "de_inferno",
              maps: 29,
              rating: 1.1,
              kd: 1.16,
              adr: 83,
              wins: 16,
              losses: 13,
            },
            {
              map: "de_inferno_classic",
              maps: 12,
              rating: 1.2,
              kd: 1.22,
              adr: 86,
              wins: 7,
              losses: 5,
            },
            {
              map: "de_cbble",
              maps: 3,
              rating: 0.9,
              kd: 0.9,
              adr: 70,
              wins: 1,
              losses: 2,
            },
          ])
        )
      ),
      http.get(`${API}/api/v1/maps`, () =>
        HttpResponse.json(
          page([
            {
              name: "de_inferno",
              versions: ["de_inferno", "de_inferno_classic"],
              active: true,
              position: 1,
              mixes: true,
              veto_default: true,
              image_url: "https://img.test/inferno.webp",
            },
          ])
        )
      )
    )
    renderProfile({ tab: "mapas" })
    const photoOf = (name: string) =>
      (screen.getByText(name).parentElement as HTMLElement).style
        .backgroundImage
    await screen.findByText("de_inferno_classic")
    await waitFor(() =>
      expect(photoOf("de_inferno")).toContain("https://img.test/inferno.webp")
    )
    expect(photoOf("de_inferno_classic")).toContain(
      "https://img.test/inferno.webp"
    )
    expect(photoOf("de_cbble")).toBe("")
  })
})

describe("Baneo en el perfil (2026-12-28)", () => {
  const ban = (o: Record<string, unknown>) => ({
    id: "b1",
    game: "v34",
    reason: "Trolear / sabotaje: nota del staff",
    reason_code: "trolling",
    description: "nota del staff",
    expires_at: "2030-01-05T18:30:00Z",
    permanent: false,
    status: "active",
    source: "web",
    created_by: { id: "m1", alias: "elmod" },
    ...o,
  })
  const withBan = (o: Record<string, unknown> = {}) =>
    api({
      extra: [
        http.get(`${API}/api/v1/players/:id/bans`, () =>
          HttpResponse.json(page([ban(o)]))
        ),
      ],
    })

  it("dice hasta cuándo y el motivo de la lista, sin la nota ni quién lo puso", async () => {
    withBan()
    renderProfile()
    const notice = await screen.findByRole("alert")
    expect(notice).toHaveTextContent(/Baneado hasta el .*2030/)
    expect(notice).toHaveTextContent("Motivo: Trolear / sabotaje.")
    expect(notice).not.toHaveTextContent(/nota del staff|elmod/)
  })

  it("permanente y con texto libre viejo: no publica el texto", async () => {
    withBan({
      permanent: true,
      expires_at: null,
      reason_code: null,
      reason: "texto libre",
      game: null,
    })
    renderProfile()
    const notice = await screen.findByRole("alert")
    expect(notice).toHaveTextContent("Baneado de forma permanente")
    expect(notice).toHaveTextContent("Motivo: Otros. Vale en todos los juegos.")
    expect(notice).not.toHaveTextContent("texto libre")
  })

  it("sin sesión no hay botón Banear", async () => {
    api()
    renderProfile()
    await screen.findByRole("heading", { name: "Zeta" })
    expect(
      screen.queryByRole("button", { name: "Banear" })
    ).not.toBeInTheDocument()
  })

  it.each(["support", "moderator", "admin"])(
    "%s abre la ventana de Baneos con el jugador elegido y lo suyo",
    async (role) => {
      const user = userEvent.setup()
      tokenStore.setSession(session(1))
      api({
        extra: [
          http.get(`${API}/auth/me`, () =>
            HttpResponse.json({ id: "u1", tag: "staff", role })
          ),
          http.get(`${API}/api/v1/admin/bans/limits`, () =>
            HttpResponse.json({ max_minutes: 120, max_bans: 3, window_days: 7 })
          ),
          http.get(`${API}/api/v1/admin/bans/support-quota`, () =>
            HttpResponse.json({ banned: false, remaining: 3, used: 0 })
          ),
          http.post(
            `${API}/api/v1/players/:id/visit`,
            () => new HttpResponse(null, { status: 204 })
          ),
        ],
      })
      renderProfile()
      await user.click(await screen.findByRole("button", { name: "Banear" }))
      const dialog = await screen.findByRole("dialog")
      expect(dialog).toHaveTextContent("Zeta")
      expect(within(dialog).queryByText("Permanente") !== null).toBe(
        role === "admin"
      )
    }
  )
})
