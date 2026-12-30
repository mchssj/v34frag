import { teamsOf, useGame } from "@/features/shell/lib/game"
import { SiDiscord, SiFaceit, SiSteam } from "@icons-pack/react-simple-icons"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { cn } from "cn"
import {
  BadgeCheckIcon,
  CalendarIcon,
  ArrowUpRightIcon,
  CopyIcon,
  CrosshairIcon,
  GitCompareIcon,
  ImageIcon,
  LockIcon,
  ShieldIcon,
  SparklesIcon,
  StarIcon,
} from "lucide-react"
import { useEffect } from "react"
import { toast } from "sonner"

import { api, unwrap } from "@/api/client"
import { errorMessage, isApiError, isRetryable } from "@/api/errors"
import { canSupport, canVerifyPlayers } from "@/auth/permissions"
import { RemoveImageButton } from "@/components/brand/RemoveImageButton"
import { useMe } from "@/auth/queries"
import { CountryFlag } from "@/components/brand/CountryFlag"
import { VerifiedBadge } from "@/components/brand/VerifiedBadge"
import { LevelBadge, levelColor } from "@/components/brand/LevelBadge"
import { initialOf } from "@/components/brand/PlayerAvatar"
import { Segmented } from "@/components/brand/Segmented"
import { StatTile } from "@/components/brand/StatTile"
import { NoLevelBadge } from "@/components/illustrations"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { COUNTRIES } from "@/features/profile/lib/schemas"
import { currentSeasonOptions } from "@/features/ranking/api/queries"
import { useMine } from "@/features/ranking/components/parts"
import {
  FramedAvatar,
  NameFx,
  Stickers,
  VipBadge,
} from "@/features/shop/cosmetics"
import { BanButton, BanNotice } from "../components/BanNotice"
import { EloChart } from "../components/EloChart"
import { FriendButton } from "../components/FriendButton"
import {
  MediaReportDialog,
  type MediaKind,
} from "../components/MediaReportDialog"
import { ProfileVotes } from "../components/ProfileWall"
import { VerifyDialog } from "../components/VerifyDialog"
import {
  LEVEL_FLOORS,
  faceitUrl,
  fmtAgo,
  fmtLong,
  ladderState,
  nextLevelText,
  steamUrl,
  tilePct,
} from "../lib/labels"
import { eloHistoryOptions, playerOptions } from "../api/queries"
import type { PlayerDetail } from "../types"
import { RANGES, type PlayerSearch, type Tab } from "../lib/search"
import { PlayerTabs } from "../components/PlayerTabs"

// Perfil público /player/{nick} (handoff_perfil_publico). Cada sección pide lo suyo a la API.

type Props = {
  nick: string
  search: PlayerSearch
  onChange: (patch: Partial<PlayerSearch>) => void
}

export function PlayerProfile({ nick, search, onChange }: Props) {
  const game = useGame()
  const q = useQuery(playerOptions(nick, game))

  if (q.isPending)
    return (
      <div aria-busy className="flex flex-col gap-5">
        <Skeleton className="h-[160px] rounded-xl" />
        <div className="grid gap-4 md:grid-cols-[minmax(260px,320px)_1fr]">
          <Skeleton className="h-[260px] rounded-xl" />
          <Skeleton className="h-[260px] rounded-xl" />
        </div>
      </div>
    )
  if (q.isError)
    return (
      <section className="flex flex-col items-start gap-3 rounded-xl border px-5 py-10">
        <p className="text-sm text-muted-foreground">
          {isApiError(q.error, "NOT_FOUND")
            ? "No existe un jugador con ese nick."
            : errorMessage(q.error)}
        </p>
        {isRetryable(q.error) ? (
          <Button variant="outline" size="sm" onClick={() => void q.refetch()}>
            Reintentar
          </Button>
        ) : (
          <Link
            to="/ranking"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Ver el ranking
          </Link>
        )}
      </section>
    )

  const p = q.data
  // (replanteo 113) El tema equipado pinta toda la página del jugador, siempre en oscuro (sus colores son oscuros).
  const theme = p.cosmetics?.theme?.css_class
  const page = (
    <section
      className={cn(
        "flex flex-col gap-5",
        theme && [theme, "perfil-tema -m-3 rounded-2xl p-3 text-foreground"]
      )}
    >
      <BanNotice playerId={p.id} />
      <PlayerHeader p={p} />
      <div className="grid items-stretch gap-4 md:grid-cols-[minmax(260px,320px)_minmax(0,1fr)]">
        <LevelCard p={p} />
        <EloCard
          nick={nick}
          playerId={p.id}
          level={p.level}
          range={search.range ?? 30}
          onRange={(r) => onChange({ range: r === 30 ? undefined : r })}
        />
      </div>
      <StatTiles p={p} />
      <PlayerTabs
        nick={nick}
        player={p}
        search={search}
        onTab={(tab: Tab) =>
          onChange({
            tab: tab === "resumen" ? undefined : tab,
            kind: undefined,
            result: undefined,
            page: undefined,
          })
        }
        onChange={onChange}
      />
    </section>
  )
  return theme ? <div className="dark">{page}</div> : page
}

/** Solo admins: el recap de la temporada en curso, calculado al momento (bitácora 2026-11-20-recap-en-vivo-admin). */
function LiveRecapButton({ nick }: { nick: string }) {
  const game = useGame()
  const current = useQuery(currentSeasonOptions(game)).data
  if (!current) return null
  return (
    <Button asChild size="sm" variant="outline" className="h-8 text-[13px]">
      <Link
        to="/player/$nick/recap/$season"
        params={{ nick, season: String(current.number) }}
        title="Su temporada hasta ahora. Los jugadores lo ven al cerrarla."
      >
        <SparklesIcon /> Recap en vivo
      </Link>
    </Button>
  )
}

function PlayerHeader({ p }: { p: PlayerDetail }) {
  const mine = useMine()
  const owner = mine.playerId === p.id
  const me = useMe().data
  const signedIn = !!me
  // (replanteo 86) Abrir el perfil de otro con sesión cuenta como una visita (una por día; la base decide si va oculta).
  useEffect(() => {
    if (signedIn && !owner && mine.ready)
      void api.POST("/api/v1/players/{id}/visit", {
        params: { path: { id: p.id } },
      })
  }, [signedIn, owner, mine.ready, p.id])
  const d = p.details
  const steam = steamUrl(d?.steam)
  const faceit = faceitUrl(d?.faceit)
  const country =
    d?.country && (COUNTRIES as readonly string[]).includes(d.country)
      ? (d.country as (typeof COUNTRIES)[number])
      : null
  const photo = p.photo_url ?? d?.avatar_url ?? null
  // Los equipos, del juego elegido arriba (replanteo 183).
  const game = useGame()
  const [first, ...rest] = teamsOf(p.teams, game)
  // (replanteo 113) Lo equipado en la tienda: portada, tema, marco, efecto de nombre y stickers.
  const cos = p.cosmetics

  return (
    <Card
      variant="outline"
      className={cn(
        (p.cover_url || cos?.theme) && "overflow-hidden",
        cos?.theme?.css_class
      )}
    >
      {p.cover_url && (
        <img
          src={p.cover_url}
          alt=""
          aria-hidden
          decoding="async"
          // Con su proporción, tal como se encuadró: 3:1 desde el 2026-11-15, 4:1 las de antes
          // (bitácoras 2026-11-14-portada-calidad-y-staff y 2026-11-15-portada-encuadre).
          className="-mb-2 block h-auto w-full bg-muted"
        />
      )}
      <div className="flex flex-wrap items-start gap-5 p-5">
        {cos?.frame || cos?.avatar ? (
          <FramedAvatar
            alias={p.alias}
            src={photo}
            frame={cos.frame}
            avatar={cos.avatar}
            size={124}
            className="-m-3.5"
          />
        ) : (
          <Avatar className="size-24 rounded-xl after:hidden after:rounded-xl">
            {photo && <AvatarImage src={photo} alt="" className="rounded-xl" />}
            <AvatarFallback className="rounded-xl bg-secondary text-4xl font-semibold text-foreground">
              {initialOf(p.alias)}
            </AvatarFallback>
          </Avatar>
        )}
        <div className="flex min-w-[240px] flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* La insignia pegada al nick, como en FACEIT. */}
            <span className="inline-flex items-center gap-1.5">
              <h1 className="text-[28px] font-bold tracking-[-0.6px]">
                <NameFx text={p.alias} effect={cos?.name} />
              </h1>
              {p.vip && <VipBadge className="h-6" />}
              {p.verification && (
                <VerifiedBadge
                  kind={p.verification.kind}
                  note={p.verification.note}
                  sealClassName="size-6"
                />
              )}
            </span>
            {cos && cos.stickers.length > 0 && (
              <Stickers
                items={cos.stickers.filter((x) => x !== null)}
                size={32}
              />
            )}
            {d?.country && (
              <span className="inline-flex h-[22px] items-center gap-1.5 rounded-[calc(var(--radius)-4px)] border px-1.5 text-xs font-medium">
                {country && <CountryFlag country={country} />}
                {d.country}
              </span>
            )}
            {p.has_steam && (
              <Badge
                variant="soft"
                shape="soft"
                size="md"
                className="text-inherit"
                title={
                  game === "csgo"
                    ? "Tiene su cuenta de Steam vinculada"
                    : "Tiene al menos un SteamID vinculado"
                }
              >
                <BadgeCheckIcon aria-hidden className="size-3 text-win" />
                Steam vinculado
              </Badge>
            )}
            {owner && p.privacy === "private" && (
              <Badge
                variant="soft"
                shape="soft"
                size="md"
                className="text-inherit"
              >
                <LockIcon aria-hidden className="size-3" />
                Perfil privado · solo tú y los admins ven tus datos
              </Badge>
            )}
          </div>
          {p.private ? (
            <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
              <LockIcon aria-hidden className="size-3.5" />
              Perfil privado: nombre, país y redes ocultos
            </span>
          ) : (
            d?.real_name && (
              <span className="text-sm text-muted-foreground">
                {d.real_name}
              </span>
            )
          )}
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-2 text-[13px]">
            {first && (
              <span className="inline-flex items-center gap-1.5">
                <ShieldIcon
                  aria-hidden
                  className="size-3.5 text-muted-foreground"
                />
                {/* El primero es el principal (replanteo 124): el que marcó o, si no, el más antiguo. */}
                <Link
                  to="/teams/$id"
                  params={{ id: first.id }}
                  className="inline-flex items-center gap-1 font-medium hover:underline"
                  title={rest.length ? "Equipo principal" : undefined}
                >
                  {first.name}
                  {rest.length > 0 && (
                    <StarIcon
                      className="size-3 fill-primary text-primary"
                      aria-label="Equipo principal"
                    />
                  )}
                </Link>
                {rest.map((t) => (
                  <Link
                    key={t.id}
                    to="/teams/$id"
                    params={{ id: t.id }}
                    className="text-muted-foreground hover:underline"
                  >
                    + {t.name}
                  </Link>
                ))}
              </span>
            )}
            {d?.game_role && (
              <span className="inline-flex items-center gap-1.5">
                <CrosshairIcon
                  aria-hidden
                  className="size-3.5 text-muted-foreground"
                />
                {d.game_role}
                <span className="text-muted-foreground">
                  · puesto preferido
                </span>
              </span>
            )}
            {d?.joined_at && (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <CalendarIcon aria-hidden className="size-3.5" />
                Miembro desde {fmtLong(d.joined_at)}
                {d.last_seen && ` · visto ${fmtAgo(d.last_seen)}`}
              </span>
            )}
          </div>
          {(steam || d?.discord || faceit) && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {steam && (
                <SocialLink
                  href={steam}
                  icon={<SiSteam aria-hidden size={14} />}
                >
                  Steam
                </SocialLink>
              )}
              {d?.discord && <DiscordChip user={d.discord} />}
              {faceit && (
                <SocialLink
                  href={faceit}
                  icon={<SiFaceit aria-hidden size={14} />}
                >
                  FACEIT
                </SocialLink>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <ProfileVotes playerId={p.id} />
          {me && canVerifyPlayers(me.role) && <VerifyDialog player={p} />}
          {me && canSupport(me.role) && !owner && (
            <BanButton player={p} role={me.role} />
          )}
          {me?.role === "admin" && <LiveRecapButton nick={p.alias} />}
          {me && canSupport(me.role) && !owner && photo && (
            <RemoveImageButton
              label="Quitar foto"
              title={`¿Quitar la foto de perfil de ${p.alias}?`}
              description="Queda la imagen por defecto hasta que suba otra. Le llega un aviso con el motivo."
              done="Foto quitada."
              remove={(reason) =>
                unwrap(
                  api.POST("/api/v1/admin/players/{id}/photo/remove", {
                    params: { path: { id: p.id } },
                    body: { reason },
                  })
                )
              }
              invalidate={[["players"], ["player"], ["public-player"]]}
            />
          )}
          {me && canSupport(me.role) && !owner && p.cover_url && (
            // (replanteo 120) El staff quita la portada, como la foto.
            <RemoveImageButton
              label="Quitar portada"
              title={`¿Quitar la portada de ${p.alias}?`}
              description="El perfil queda sin portada hasta que suba otra. Le llega un aviso con el motivo."
              done="Portada quitada."
              remove={(reason) =>
                unwrap(
                  api.POST("/api/v1/admin/players/{id}/cover/remove", {
                    params: { path: { id: p.id } },
                    body: { reason },
                  })
                )
              }
              invalidate={[["players"], ["player"], ["public-player"]]}
            />
          )}
          {owner ? (
            <>
              <Link
                to="/profile/card"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-8 gap-1.5 px-3 text-[13px]"
                )}
              >
                <ImageIcon aria-hidden className="size-3.5" />
                Exportar stats
              </Link>
              <Link
                to="/profile"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-8 px-3 text-[13px]"
                )}
              >
                Editar perfil
              </Link>
            </>
          ) : (
            <>
              {signedIn && <FriendButton playerId={p.id} nick={p.alias} />}
              {signedIn && (
                <MediaReportDialog
                  player={p.id}
                  nick={p.alias}
                  kinds={
                    [
                      cos?.avatar?.id === "custom" && "avatar",
                      cos?.background?.id === "custom" && "background",
                      p.cover_url && "cover",
                    ].filter(Boolean) as MediaKind[]
                  }
                />
              )}
              <Link
                to="/players/compare"
                search={{ b: p.alias }}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-8 gap-1.5 px-3 text-[13px]"
                )}
              >
                <GitCompareIcon aria-hidden className="size-3.5" />
                Comparar
              </Link>
            </>
          )}
        </div>
      </div>
    </Card>
  )
}

function SocialLink({
  href,
  icon,
  children,
}: {
  href: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-7 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-xs font-medium hover:bg-muted"
    >
      {icon}
      {children}
      <ArrowUpRightIcon aria-hidden className="size-3 opacity-55" />
    </a>
  )
}

/** Discord no tiene un perfil público con link: el chip copia el usuario. */
function DiscordChip({ user }: { user: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(user)
      toast.success("Usuario de Discord copiado")
    } catch {
      toast.error("No se pudo copiar el usuario")
    }
  }
  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={`Copiar el usuario de Discord ${user}`}
      className="inline-flex h-7 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-xs font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <SiDiscord aria-hidden size={14} />
      {user}
      <CopyIcon aria-hidden className="size-3 opacity-55" />
    </button>
  )
}

function LevelCard({ p }: { p: PlayerDetail }) {
  const level = p.level
  return (
    <Card variant="outline" className="flex flex-col gap-4 p-5">
      <span className="text-sm font-semibold">Nivel</span>
      {level === null || p.elo === null ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3.5 py-2 text-center">
          <NoLevelBadge />
          <span className="flex gap-1" aria-hidden>
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className="h-1.5 w-[22px] rounded-full bg-muted" />
            ))}
          </span>
          <span className="flex flex-col items-center gap-1">
            <span className="text-sm font-semibold">Sin nivel todavía</span>
            <span className="max-w-[260px] text-[13px] text-pretty text-muted-foreground">
              Todavía no jugó mixes en el servidor.
            </span>
          </span>
          <Link
            to="/matches"
            search={{ kind: "mix" }}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-8 px-3 text-[13px]"
            )}
          >
            Ver mixes
          </Link>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3.5">
            <LevelBadge level={level} size={60} />
            <span className="flex flex-col gap-1">
              <span className="font-mono text-[30px] leading-none font-bold tracking-[-1px] tabular-nums">
                {p.elo}
              </span>
              {p.peak_elo !== null && (
                <span className="text-xs text-muted-foreground">
                  Máximo de la temporada {p.peak_elo}
                </span>
              )}
            </span>
          </div>
          <div
            className="grid grid-cols-10 gap-[3px]"
            aria-label={`Nivel ${level} de 10`}
          >
            {LEVEL_FLOORS.map((_, i) => {
              const s = ladderState(i + 1, level)
              return (
                <span
                  key={i}
                  title={`Nivel ${i + 1}`}
                  className={cn(
                    "h-2 rounded-[2px]",
                    s === "next" && "bg-muted",
                    s === "done" && "opacity-55"
                  )}
                  style={
                    s === "next"
                      ? undefined
                      : { backgroundColor: levelColor(level) }
                  }
                />
              )
            })}
          </div>
          <span className="text-[13px] text-muted-foreground">
            {nextLevelText(level, p.elo)}
          </span>
        </>
      )}
      <div className="mt-auto grid grid-cols-2 gap-2.5 border-t pt-3.5">
        <span className="flex flex-col gap-0.5">
          <span className="text-xs text-muted-foreground">Victorias</span>
          <span className="font-mono text-base font-semibold text-win tabular-nums">
            {p.wins ?? 0}
          </span>
        </span>
        <span className="flex flex-col gap-0.5">
          <span className="text-xs text-muted-foreground">Derrotas</span>
          <span className="font-mono text-base font-semibold text-destructive tabular-nums">
            {p.losses ?? 0}
          </span>
        </span>
      </div>
    </Card>
  )
}

function EloCard({
  nick,
  playerId,
  level,
  range,
  onRange,
}: {
  nick: string
  playerId: string
  level: number | null
  range: 10 | 20 | 30
  onRange: (r: 10 | 20 | 30) => void
}) {
  const q = useQuery(eloHistoryOptions(nick, range, useGame()))
  const owner = useMine().playerId === playerId
  return (
    <Card variant="outline" className="flex min-w-0 flex-col gap-2.5 px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex-1 text-sm font-semibold">Evolución de ELO</span>
        {owner && (
          <Link
            to="/elo"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-7 px-2.5 text-xs"
            )}
          >
            Ver desglose
          </Link>
        )}
        <Segmented
          size="sm"
          label="Partidas del gráfico"
          value={range}
          options={RANGES.map((r) => ({ value: r, label: r }))}
          onChange={onRange}
        />
      </div>
      {q.isPending ? (
        <Skeleton className="min-h-[200px] flex-1" />
      ) : (
        <EloChart
          points={q.data ?? []}
          level={level}
          floor={level === null ? null : LEVEL_FLOORS[level - 1]}
        />
      )}
    </Card>
  )
}

function StatTiles({ p }: { p: PlayerDetail }) {
  const s = p.stats
  const wins = s?.wins ?? p.wins ?? 0
  const losses = s?.losses ?? p.losses ?? 0
  const played = wins + losses
  const wr = played ? (wins / played) * 100 : null
  const maps = s?.maps ?? p.maps
  const tiles = [
    {
      label: "Rating",
      value: s?.rating?.toFixed(2),
      pct: tilePct(s?.rating, 2),
      note: "Partidas en el servidor",
    },
    {
      label: "K/D",
      value: s?.kd?.toFixed(2),
      pct: tilePct(s?.kd, 2.5),
      note: "Kills por muerte",
    },
    {
      label: "HS %",
      value: s?.hs == null ? undefined : `${Math.round(s.hs)}%`,
      pct: tilePct(s?.hs, 100),
      note: "Kills con headshot",
    },
    {
      label: "ADR",
      value: s?.adr == null ? undefined : String(Math.round(s.adr)),
      pct: tilePct(s?.adr, 150),
      note: "Daño por ronda",
    },
    {
      label: "% Victorias",
      value: wr === null ? undefined : `${Math.round(wr)}%`,
      pct: tilePct(wr, 100),
      note: `${wins} de ${played}`,
    },
    {
      label: "Partidas",
      value: maps == null ? undefined : String(maps),
      pct: tilePct(maps, 200),
      note: "Mixes, PCW y torneos",
    },
  ]
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {tiles.map((t) => (
        <StatTile
          key={t.label}
          label={t.label}
          value={t.value ?? "—"}
          className="gap-1.5"
        >
          <Progress
            value={t.pct}
            aria-hidden
            indicatorClassName="bg-foreground"
          />
          <span className="text-[11px] text-muted-foreground">{t.note}</span>
        </StatTile>
      ))}
    </div>
  )
}
