import { useGame } from "@/features/shell/lib/game"
import { useQuery } from "@tanstack/react-query"

import { useEffect, useRef, useState } from "react"

import { useMine } from "@/features/ranking/components/parts"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  featuredClipsOptions,
  mapStatsOptions,
  playerMatchesOptions,
  seasonsOptions,
  teamsOptions,
} from "../api/queries"
import type { PlayerDetail } from "../types"
import { TABS, type PlayerSearch, type Tab } from "../lib/search"

import { Summary } from "./tabs/SummaryTab"
import { Maps } from "./tabs/MapsTab"
import { Matches } from "./tabs/MatchesTab"
import { Teams } from "./tabs/TeamsTab"
import { Seasons } from "./tabs/SeasonsTab"
import { Bio } from "./tabs/BioTab"
import { Clips } from "./tabs/ClipsTab"
import { Achievements } from "./tabs/AchievementsTab"
import { Showcase } from "./tabs/ShowcaseTab"
import { showcaseOptions } from "@/features/pins/api"
import { ProfileWall, wallOptions } from "./ProfileWall"
import { Tierlists } from "./tabs/TierlistsTab"
import { tierlistsOfOptions } from "@/features/tierlists/api/queries"
import { playerInventoryOptions } from "@/features/shop/csgo"
import { CsgoInventory } from "./tabs/CsgoInventoryTab"

const LABELS: Record<Tab, string> = {
  resumen: "Resumen",
  clips: "Clips",
  vitrina: "Vitrina",
  logros: "Logros",
  mapas: "Mapas",
  partidas: "Partidas",
  equipos: "Equipos",
  temporadas: "Temporadas",
  bio: "Bio y torneos",
  tierlists: "Tierlists",
  inventario: "Inventario",
  comentarios: "Comentarios",
}

type Props = {
  nick: string
  player: PlayerDetail
  search: PlayerSearch
  onTab: (tab: Tab) => void
  onChange: (patch: Partial<PlayerSearch>) => void
}

/** Cuántos hay en cada pestaña de lista (sin filtros); mientras carga, nada. */
function useTabCounts(
  nick: string,
  playerId: string
): Partial<Record<Tab, number>> {
  const clips = useQuery(featuredClipsOptions(playerId)).data
  const game = useGame()
  const maps = useQuery(mapStatsOptions(nick, game)).data
  const matches = useQuery(playerMatchesOptions(nick, {}, game)).data
  const teams = useQuery(teamsOptions(nick)).data
  const seasons = useQuery(seasonsOptions(nick, game)).data
  const wall = useQuery(wallOptions(playerId, game)).data
  const showcase = useQuery(showcaseOptions(nick)).data
  const tierlists = useQuery(tierlistsOfOptions(playerId, game)).data
  // (replanteo 188) El inventario de CS:GO: cuántas cosas tiene (si se ve).
  const inv = useQuery({
    ...playerInventoryOptions(playerId),
    enabled: game === "csgo",
  }).data
  return {
    // (replanteo 186) Los videos son de v34: en otro juego no hay clips.
    clips: game === "v34" ? clips?.length : 0,
    vitrina: showcase
      ? showcase.pins.length + showcase.awards.length
      : undefined,
    mapas: maps?.length,
    partidas: matches?.total,
    equipos: teams?.length,
    temporadas: seasons?.length,
    tierlists: tierlists?.items.length,
    inventario:
      inv && inv.account && !inv.hidden
        ? Object.values(inv.counts).reduce((n, c) => n + c, 0)
        : undefined,
    comentarios: wall?.comments_open ? wall.total : undefined,
  }
}

/**
 * Fila de pestañas en el teléfono: si se corta a la derecha va el degradado, y la activa se
 * desplaza a la vista (solo en horizontal: la página no se mueve).
 */
function useTabRow(tab: Tab) {
  const ref = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)
  useEffect(() => {
    const row = ref.current
    const el = row?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!row || !el) return
    const out =
      el.offsetLeft < row.scrollLeft ||
      el.offsetLeft + el.offsetWidth > row.scrollLeft + row.clientWidth
    if (out) row.scrollTo({ left: el.offsetLeft - 16 })
  }, [tab])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const check = () =>
      setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 1)
    check()
    el.addEventListener("scroll", check, { passive: true })
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => {
      el.removeEventListener("scroll", check)
      ro.disconnect()
    }
  }, [])
  return { ref, more }
}

export function PlayerTabs({ nick, player, search, onTab, onChange }: Props) {
  // (replanteo 186) Los clips son de v34: en otro juego la pestaña no existe y la URL que la pide abre el resumen.
  const game = useGame()
  const clipsGame = game === "v34"
  // (replanteo 188) El inventario es de CS:GO: en otro juego la pestaña no existe y la URL que la pide abre el resumen.
  const csgo = game === "csgo"
  const tab =
    (search.tab === "clips" && !clipsGame) ||
    (search.tab === "inventario" && !csgo)
      ? "resumen"
      : (search.tab ?? "resumen")
  const counts = useTabCounts(nick, player.id)
  // (replanteo 76) Sin destacados, la pestaña Clips no aparece; si la URL la pide, se ve el aviso vacío.
  const tabs = TABS.filter(
    (t) =>
      (t !== "clips" ||
        (clipsGame && ((counts.clips ?? 0) > 0 || tab === "clips"))) &&
      (t !== "inventario" || (csgo && player.has_account))
  )
  const owner = useMine().playerId === player.id
  const { ref: rowRef, more } = useTabRow(tab)
  // "contents": la barra y el panel siguen siendo hijos de la sección (con su gap).
  return (
    <Tabs
      value={tab}
      onValueChange={(t) => onTab(t as Tab)}
      className="contents"
    >
      {/* Fija bajo la topbar (52px) al bajar, con fondo translúcido. */}
      <div className="sticky top-[52px] z-[5] -mt-px bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
        <TabsList
          ref={rowRef}
          variant="line"
          aria-label="Secciones del perfil"
          className="flex h-auto w-full [scrollbar-width:none] justify-start gap-1 overflow-x-auto overflow-y-hidden rounded-none border-b p-0 group-data-horizontal/tabs:h-auto"
        >
          {tabs.map((t) => (
            <TabsTrigger
              key={t}
              value={t}
              className="group/tab h-[38px] flex-none gap-1.5 rounded-none border-0 px-2.5 text-muted-foreground after:hidden hover:text-foreground data-active:text-foreground group-data-[variant=line]/tabs-list:data-active:shadow-[inset_0_-2px_0_var(--foreground)] dark:data-active:border-transparent dark:data-active:bg-transparent"
            >
              {LABELS[t]}
              {counts[t] !== undefined && (
                <span className="rounded-full bg-muted px-1.5 font-mono text-[11px] leading-4 font-semibold text-muted-foreground tabular-nums group-aria-selected/tab:bg-foreground group-aria-selected/tab:text-background">
                  {counts[t]}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        {more && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-r from-transparent to-background"
          />
        )}
      </div>
      {/* Alto de una pantalla: con una pestaña corta (o cargando) el navegador no recorta el
          scroll y las pestañas quedan donde estaban. */}
      <TabsContent value={tab} className="min-h-svh text-[length:inherit]">
        {tab === "resumen" && (
          <Summary nick={nick} player={player} onTab={onTab} />
        )}
        {tab === "clips" && <Clips playerId={player.id} alias={player.alias} />}
        {tab === "vitrina" && <Showcase nick={nick} owner={owner} />}
        {tab === "logros" && <Achievements nick={nick} owner={owner} />}
        {tab === "mapas" && <Maps nick={nick} />}
        {tab === "partidas" && (
          <Matches nick={nick} search={search} onChange={onChange} />
        )}
        {tab === "equipos" && (
          <Teams nick={nick} legacy={player.team_history_text} owner={owner} />
        )}
        {tab === "temporadas" && <Seasons nick={nick} />}
        {tab === "bio" && <Bio nick={nick} player={player} owner={owner} />}
        {tab === "tierlists" && (
          <Tierlists playerId={player.id} owner={owner} />
        )}
        {tab === "inventario" && (
          <CsgoInventory playerId={player.id} alias={player.alias} />
        )}
        {tab === "comentarios" && <ProfileWall playerId={player.id} />}
      </TabsContent>
    </Tabs>
  )
}
