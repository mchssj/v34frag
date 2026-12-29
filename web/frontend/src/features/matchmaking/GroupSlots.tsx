import { useQuery } from "@tanstack/react-query"
import { cn } from "cn"
import { CrownIcon, UserIcon, UserPlusIcon } from "lucide-react"
import { useState, type CSSProperties, type ReactNode } from "react"
import { toast } from "sonner"

import { ListSeal } from "@/components/brand/VerifiedBadge"
import { errorMessage } from "@/api/errors"
import { CountryFlag } from "@/components/brand/CountryFlag"
import { LevelBadge } from "@/components/brand/LevelBadge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useDebouncedValue } from "@/lib/useDebouncedValue"
import { useMine } from "@/features/ranking/components/parts"
import { playersCosmeticsOptions } from "@/features/shop/api"
import {
  AvatarMedia,
  CardBackground,
  FramedAvatar,
  NameFx,
} from "@/features/shop/cosmetics"
import { fileUrl, posterUrl, type CosmeticsFull } from "@/features/shop/types"
import { fmtClock, secondsLeft } from "./labels"
import { PlayerName } from "./PlayerMenu"
import { LeavePartyButton, PartyMenu, usePartyNotices } from "./PartyMenu"
import { playerSearchOptions, useMmMutation } from "./queries"
import { useMmSource } from "./source"
import type { Country, MmState } from "./types"
import { useNow } from "./useNow"

// "Tu equipo" (plan, sección 7): una tarjeta por lugar del equipo. En el medio, el jugador; al lado,
// el grupo; después, los lugares que el grupo puede llenar (se invita) y los que llena la cola.

type Card = {
  /** Insignia de verificado (replanteo 94). */
  verified?: "gray" | "gold" | null
  vip?: boolean
  player_id: string
  nick: string
  country: Country | null
  photo_url: string | null
  elo: number
  level: number
  is_me: boolean
  is_leader: boolean
}

type Slot =
  | { kind: "member"; card: Card }
  | { kind: "invite" }
  | { kind: "pending"; nick: string; expires_at: string }
  | { kind: "queue" }

/** Orden de los lugares desde el medio hacia afuera: 2, 1, 3, 0, 4 en un equipo de 5. */
export function slotOrder(size: number) {
  const mid = Math.floor(size / 2)
  const order = [mid]
  for (let d = 1; order.length < size; d++) {
    if (mid - d >= 0) order.push(mid - d)
    if (mid + d < size && order.length < size) order.push(mid + d)
  }
  return order
}

export function buildSlots(state: MmState, teamSize: number): Slot[] {
  const party = state.party
  const members: Card[] = party
    ? [...party.members]
        // El que mira, siempre en el medio.
        .sort((a, b) => Number(b.is_me) - Number(a.is_me))
        .map((m) =>
          m.is_me
            ? {
                ...state.me,
                player_id: m.player_id,
                is_me: true,
                is_leader: m.is_leader,
              }
            : {
                ...m,
                country: null,
                photo_url: m.photo_url ?? null,
              }
        )
    : [{ ...state.me, player_id: "me", is_me: true, is_leader: false }]
  const room = Math.min(state.max_party_size, teamSize)
  const fill: Slot[] = members.map((card) => ({ kind: "member", card }))
  if (party?.pending)
    fill.push({
      kind: "pending",
      nick: party.pending.to_nick,
      expires_at: party.pending.expires_at,
    })
  while (fill.length < room) fill.push({ kind: "invite" })
  while (fill.length < teamSize) fill.push({ kind: "queue" })

  const slots: Slot[] = new Array<Slot>(teamSize)
  slotOrder(teamSize).forEach((pos, i) => (slots[pos] = fill[i]!))
  return slots
}

export function GroupSlots({
  state,
  teamSize,
}: {
  state: MmState
  teamSize: number
}) {
  usePartyNotices(state.party)
  const busy = !!state.queue || !!state.lobby
  const slots = buildSlots(state, teamSize)
  // (replanteo 113) Los cosméticos de cada integrante: la tarjeta propia usa el id de la ficha (state.me no lo trae).
  const mine = useMine()
  const idOf = (card: Card) => (card.is_me ? mine.playerId : card.player_id)
  const cosmetics = useQuery(
    playersCosmeticsOptions(
      slots
        .flatMap((s) => (s.kind === "member" ? [idOf(s.card)] : []))
        .filter((id): id is string => !!id)
    )
  ).data

  return (
    <div className="flex h-full flex-col gap-3">
      {/* En celular (menos de 640 px) la tarjeta propia va arriba y grande, y los demás lugares en
          una fila de tarjetas chicas (plan, decisión "Celular"). */}
      <ul
        className="grid w-full flex-1 grid-cols-4 gap-2 xl:grid-cols-[repeat(var(--cols),minmax(0,1fr))] xl:gap-3"
        style={{ "--cols": teamSize } as CSSProperties}
      >
        {slots.map((slot, i) => (
          <li
            key={i}
            className={cn(
              "xl:min-h-[320px]",
              slot.kind === "member" && slot.card.is_me
                ? "col-span-full h-56 max-xl:order-first xl:col-span-1 xl:h-auto"
                : "aspect-square sm:aspect-auto"
            )}
          >
            {slot.kind === "member" && (
              <MemberCard
                card={slot.card}
                cosmetics={cosmetics?.get(idOf(slot.card) ?? "")}
                menu={
                  state.party && (
                    <PartyMenu
                      state={state}
                      playerId={slot.card.player_id}
                      nick={slot.card.nick}
                      isMe={slot.card.is_me}
                    />
                  )
                }
              />
            )}
            {slot.kind === "invite" && <InviteSlot disabled={busy} />}
            {slot.kind === "pending" && (
              <PendingSlot nick={slot.nick} expiresAt={slot.expires_at} />
            )}
            {slot.kind === "queue" && <EmptySlot />}
          </li>
        ))}
      </ul>
      {state.party && <LeavePartyButton state={state} />}
    </div>
  )
}

function MemberCard({
  card,
  cosmetics,
  menu,
}: {
  card: Card
  /** Lo equipado en la tienda: fondo de miniperfil, avatar animado, marco y efecto de nombre. */
  cosmetics?: CosmeticsFull
  menu?: ReactNode
}) {
  const initials = card.nick.slice(0, 2).toUpperCase()
  const bg = fileUrl(cosmetics?.background)
  return (
    <div
      className={cn(
        "relative isolate flex size-full flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border border-border/80 bg-card p-4 shadow-xs transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md",
        bg ? "border-white/15 text-white" : "bg-card",
        // El borde de "tu tarjeta" va solo sin fondo de miniperfil: con fondo queda debajo y se asoma en los bordes
        // redondeados (bitácora 2026-11-14-inventario-de-lo-propio).
        card.is_me && !bg && "border-primary/70 shadow-[inset_0_0_0_1px_var(--primary)]"
      )}
    >
      <CardBackground src={bg} poster={posterUrl(cosmetics?.background)} />
      {menu}
      {card.is_leader && (
        <CrownIcon
          aria-label="Líder del grupo"
          className="absolute top-2.5 right-2.5 size-4 text-primary"
        />
      )}
      {cosmetics?.frame ? (
        // La foto (o el avatar) queda en 64px, como sin marco: el 75 % central de 86.
        <FramedAvatar
          alias={card.nick}
          src={card.photo_url}
          frame={cosmetics.frame}
          avatar={cosmetics.avatar}
          size={86}
          className="-my-[11px]"
        />
      ) : (
        // Sin marco, el avatar puesto va en el mismo círculo que la foto, animado.
        <Avatar className="size-16 ring-2 ring-foreground/10">
          {cosmetics?.avatar && fileUrl(cosmetics.avatar) ? (
            <AvatarMedia
              avatar={cosmetics.avatar}
              className="size-full rounded-full"
            />
          ) : (
            <>
              {card.photo_url && <AvatarImage src={card.photo_url} alt="" />}
              <AvatarFallback className="text-base font-semibold">
                {initials}
              </AvatarFallback>
            </>
          )}
        </Avatar>
      )}
      <span className="flex max-w-full items-center gap-1.5 text-sm font-semibold">
        {card.country && <CountryFlag country={card.country} />}
        <PlayerName
          nick={card.nick}
          playerId={card.is_me ? null : card.player_id}
          isMe={card.is_me}
          className="truncate"
        >
          <NameFx text={card.nick} effect={cosmetics?.name} />
        </PlayerName>
        <ListSeal kind={card.verified} />
        {card.vip && <Badge variant="vip">VIP</Badge>}
      </span>
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-xs font-semibold tabular-nums",
          "bg-background/40"
        )}
      >
        <LevelBadge level={card.level} size={20} />
        {card.elo.toLocaleString("es-AR")}
      </span>
    </div>
  )
}

const dashed =
  "flex size-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-muted/25 text-muted-foreground transition-[border-color,background-color,color] duration-200"

function EmptySlot() {
  return (
    <div className={cn(dashed, "border-foreground/10")}>
      <UserIcon aria-hidden className="size-5 opacity-50" />
      <span className="sr-only">Se completa con la cola</span>
    </div>
  )
}

function PendingSlot({ nick, expiresAt }: { nick: string; expiresAt: string }) {
  const now = useNow(true)
  return (
    <div className={cn(dashed, "border-primary/40 text-center text-xs")}>
      <UserPlusIcon aria-hidden className="size-5 text-primary" />
      <span>
        Esperando a <strong className="text-foreground">{nick}</strong>
      </span>
      <span className="font-mono tabular-nums">
        {fmtClock(secondsLeft(expiresAt, now) * 1000)}
      </span>
    </div>
  )
}

function InviteSlot({ disabled }: { disabled: boolean }) {
  const source = useMmSource()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const term = useDebouncedValue(q, 250)
  const { data: hits, isFetching } = useQuery(playerSearchOptions(source, term))
  const invite = useMmMutation((playerId: string) => source.invite(playerId))

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label="Invitar a un amigo"
          className={cn(
            dashed,
            "border-border/80 transition-colors hover:border-primary/60 hover:bg-primary/5 hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
          )}
        >
          <UserPlusIcon aria-hidden className="size-5" />
          <span className="text-xs">Invitar</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-2">
        <Input
          autoFocus
          placeholder="Buscar por nick"
          aria-label="Buscar jugador por nick"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <ul className="mt-2 flex max-h-56 flex-col overflow-y-auto">
          {term.trim().length < 2 && (
            <li className="px-2 py-1.5 text-xs text-muted-foreground">
              Escribe al menos 2 letras.
            </li>
          )}
          {term.trim().length >= 2 && !isFetching && hits?.length === 0 && (
            <li className="px-2 py-1.5 text-xs text-muted-foreground">
              Nadie con ese nick.
            </li>
          )}
          {hits?.map((h) => (
            <li key={h.player_id}>
              <button
                type="button"
                disabled={invite.isPending}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                onClick={() =>
                  invite.mutate(h.player_id, {
                    onSuccess: () => {
                      setOpen(false)
                      setQ("")
                      toast.success(`Invitaste a ${h.nick}`)
                    },
                    onError: (e) => toast.error(errorMessage(e)),
                  })
                }
              >
                <LevelBadge level={h.level} size={20} />
                {h.nick}
                <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">
                  {h.elo}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
