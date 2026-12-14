import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useRouterState } from "@tanstack/react-router"
import { cn } from "cn"
import { ChevronDownIcon, SearchIcon } from "lucide-react"
import { Fragment } from "react"

import { THEME_MODES } from "@/components/brand/ThemeSwitch"
import { useTheme, type Theme } from "@/components/theme-provider"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Kbd } from "@/components/ui/kbd"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { SearchingPill } from "@/features/matchmaking/MatchAlerts"
import { useMe } from "@/auth/queries"
import { gamesOptions, useGameGuard } from "../api/games"
import { GAMES, gameLabel, setGame, useGame, type Game } from "../lib/game"
import { breadcrumbsFor } from "../lib/nav"
import { NotificationsMenu } from "../notifications/components/NotificationsMenu"
import { useCrumbData } from "../api/queries"

// ⌘ en Mac, Ctrl en el resto.
const isMac =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform)
export const SEARCH_SHORTCUT = isMac ? "⌘K" : "Ctrl K"

export function Topbar({ onSearch }: { onSearch: () => void }) {
  return (
    <header className="sticky top-0 z-10 flex h-[52px] shrink-0 items-center gap-2 rounded-t-[inherit] border-b bg-background pr-3 pl-2.5">
      <SidebarTrigger className="size-7" />
      <Separator
        orientation="vertical"
        className="mx-1 h-4 data-vertical:self-center"
      />
      <Breadcrumbs />
      <GameMenu />
      <Button
        variant="outline"
        onClick={onSearch}
        aria-label={`Buscar (${SEARCH_SHORTCUT})`}
        className="h-8 w-9 shrink-0 justify-start gap-2 border-input px-2.5 font-normal text-muted-foreground shadow-xs sm:w-60 sm:max-w-[24vw]"
      >
        <SearchIcon className="size-3.5 shrink-0" aria-hidden />
        <span className="hidden flex-1 truncate text-left sm:inline">
          Buscar…
        </span>
        <Kbd className="hidden h-auto rounded px-1.5 font-mono text-[11px] font-normal text-inherit sm:inline-flex">
          {SEARCH_SHORTCUT}
        </Kbd>
      </Button>
      <SearchingPill />
      <ThemeMenu />
      <NotificationsMenu />
    </header>
  )
}

function Breadcrumbs() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const crumbs = breadcrumbsFor(pathname, useCrumbData(pathname))
  return (
    <Breadcrumb className="min-w-0 flex-1">
      <BreadcrumbList className="flex-nowrap">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1
          return (
            <Fragment key={`${c.label}-${i}`}>
              {/* En el celular, solo la página actual: la miga entera no entra junto al buscador (QA 2026-12-04). */}
              {i > 0 && <BreadcrumbSeparator className="max-sm:hidden" />}
              <BreadcrumbItem
                className={last ? "min-w-0" : "shrink-0 max-sm:hidden"}
              >
                {last ? (
                  <BreadcrumbPage className="truncate font-medium">
                    {c.label}
                  </BreadcrumbPage>
                ) : c.to ? (
                  <BreadcrumbLink asChild>
                    <Link
                      to={c.to}
                      params={c.params as never}
                      search={c.search as never}
                    >
                      {c.label}
                    </Link>
                  </BreadcrumbLink>
                ) : (
                  <span>{c.label}</span>
                )}
              </BreadcrumbItem>
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

// Insignias propias de cada juego: no se usan gráficos de Valve (ver components/icons/game.tsx).
const GAME_MARK: Record<Game, { text: string; color: string }> = {
  v34: { text: "v34", color: "#d9822b" },
  csgo: { text: "GO", color: "#3b82d6" },
}

export function GameMark({
  game,
  className,
}: {
  game: Game
  className?: string
}) {
  const m = GAME_MARK[game]
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn("size-5 shrink-0", className)}
    >
      <rect width="24" height="24" rx="6" fill={m.color} />
      <text
        x="12"
        y="16"
        textAnchor="middle"
        fontSize={m.text.length > 2 ? 9 : 11}
        fontWeight="700"
        fill="#fff"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        {m.text}
      </text>
    </svg>
  )
}

/** El juego de la liga (csgo_port): Jugar, Partidas, Ranking, los perfiles y la Tienda son los del elegido (replanteo 184). */
function GameMenu() {
  const game = useGame()
  const queryClient = useQueryClient()
  // (replanteo 189) Un juego deshabilitado sale apagado; un admin lo puede elegir para prepararlo.
  useGameGuard()
  const games = useQuery(gamesOptions).data?.items
  const off = (g: string) => !!games?.some((s) => s.code === g && !s.enabled)
  const admin = useMe().data?.role === "admin"
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="h-8 shrink-0 gap-2 px-2 font-medium"
          aria-label={`Juego: ${gameLabel(game)}`}
        >
          <GameMark game={game} />
          <span className="hidden sm:inline">{gameLabel(game)}</span>
          <ChevronDownIcon
            aria-hidden
            className="size-3.5 text-muted-foreground"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuRadioGroup
          value={game}
          onValueChange={(v) => {
            setGame(v as Game)
            // (replanteo 184) Lo de la cola (el ELO del grupo, mi tarjeta, los amigos y el resumen de Jugar) es del
            // juego elegido, pero sus claves no lo llevan: se vuelve a pedir.
            // (replanteo 186) Las de Administración ya llevan el juego en la clave: no se vuelve a pedir la del
            // juego anterior.
            void queryClient.invalidateQueries({
              queryKey: ["mm"],
              predicate: (q) => q.queryKey[1] !== "admin",
            })
          }}
        >
          {GAMES.map((g) => (
            <DropdownMenuRadioItem
              key={g}
              value={g}
              className="gap-2"
              disabled={off(g) && !admin}
            >
              <GameMark game={g} />
              {gameLabel(g)}
              {off(g) && (
                <span className="ml-auto text-[11px] text-muted-foreground">
                  Deshabilitado
                </span>
              )}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Tema con cambio directo. Los efectos flashbang/smoke se conectan con useThemeFx cuando se decida. */
function ThemeMenu() {
  const { theme, setTheme } = useTheme()
  const current = THEME_MODES.find((m) => m.value === theme) ?? THEME_MODES[2]
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="size-8"
          aria-label={`Tema: ${current.label}`}
        >
          <current.icon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(v) => setTheme(v as Theme)}
        >
          {THEME_MODES.map(({ value, label, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon aria-hidden />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
