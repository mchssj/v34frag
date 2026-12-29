import { useQuery } from "@tanstack/react-query"
import { LockIcon, ShieldAlertIcon, XIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { useMe } from "@/auth/queries"
import { LevelBadge } from "@/components/brand/LevelBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useDebouncedValue } from "@/lib/useDebouncedValue"
import { fmtDateTime } from "./labels"
import { playerSearchOptions, useMmMutation } from "./queries"
import { useMmSource } from "./source"
import type { MmState } from "./types"

// Bloqueo (plan, decisión "Bloqueo de compañeros"): con quien bloqueaste no te toca en el mismo
// equipo, pero sí te puede tocar en contra. Al principio, 1 solo y exclusivo de VIP.
// (replanteo 104) Es una preferencia: si separarlos deja los equipos muy desparejos, no se respeta
// (y te avisamos). Bloquear de nuevo tiene un límite por semana.
// (replanteo 135) El admin marca un bloqueo suyo como super bloqueo: se respeta siempre.

export function BlockPanel({ blocks }: { blocks: MmState["blocks"] }) {
  const source = useMmSource()
  const remove = useMmMutation((id: string) => source.unblock(id))
  const block = useMmMutation((id: string) => source.block(id))
  const setSuper = useMmMutation(([id, on]: [string, boolean]) =>
    source.setSuperBlock(id, on)
  )
  const isAdmin = useMe().data?.role === "admin"
  const left = blocks.changes?.changes_left ?? null
  // (replanteo 128) max null: sin tope (admin).
  const canAdd =
    blocks.allowed &&
    (blocks.max === null || blocks.list.length < blocks.max) &&
    left !== 0

  return (
    <Card
      variant="outline"
      asChild
      className="flex flex-col overflow-hidden shadow-[0_1px_2px_rgb(0_0_0/.04)]"
    >
      <section aria-label="Bloqueo">
        <div className="flex items-center gap-2 border-b px-4 py-3.5">
          <h2 className="text-sm font-semibold">Bloqueo</h2>
          {blocks.vip_only && <Badge variant="vip">VIP</Badge>}
          <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">
            {blocks.list.length}
            {blocks.max !== null && `/${blocks.max}`}
          </span>
        </div>
        <div className="flex flex-col gap-2 p-4">
          <p className="text-[13px] text-muted-foreground">
            No te toca en tu equipo, salvo que eso deje los equipos muy
            desparejos (te avisamos). En contra, sí.
            {isAdmin &&
              " Con el escudo lo marcas como super bloqueo: se respeta aunque los equipos queden desparejos."}
          </p>
          {!blocks.allowed ? (
            <p className="inline-flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-[13px]">
              <LockIcon aria-hidden className="size-4 text-muted-foreground" />
              Exclusivo para VIP
            </p>
          ) : (
            <>
              <ul
                aria-label="Jugadores bloqueados"
                tabIndex={0}
                className="flex max-h-[min(55dvh,32rem)] flex-col gap-1 overflow-y-auto overscroll-contain pr-1"
              >
                {blocks.list.map((b) => (
                  <li
                    key={b.player_id}
                    className="flex items-center gap-2 rounded-lg bg-muted/60 py-1 pr-1 pl-3 text-[13px] font-medium"
                  >
                    {b.nick}
                    {b.super && <Badge variant="danger">Super</Badge>}
                    {isAdmin && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="ml-auto"
                        aria-label={`Super bloqueo a ${b.nick}`}
                        aria-pressed={!!b.super}
                        title={
                          b.super
                            ? "Quitar super bloqueo"
                            : "Marcar como super bloqueo"
                        }
                        disabled={setSuper.isPending}
                        onClick={() =>
                          setSuper.mutate([b.player_id, !b.super], {
                            onError: (e) => toast.error(errorMessage(e)),
                          })
                        }
                      >
                        <ShieldAlertIcon
                          className={b.super ? "text-destructive" : undefined}
                        />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className={isAdmin ? undefined : "ml-auto"}
                      aria-label={`Sacar el bloqueo a ${b.nick}`}
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(b.player_id)}
                    >
                      <XIcon />
                    </Button>
                  </li>
                ))}
              </ul>
              {blocks.changes && left !== null && (
                <p className="text-xs text-muted-foreground">
                  {left > 0
                    ? `Te ${left === 1 ? "queda 1 cambio" : `quedan ${left} cambios`} esta semana.`
                    : blocks.changes.next_change_at
                      ? `Ya no te quedan cambios esta semana. El próximo, desde el ${fmtDateTime(blocks.changes.next_change_at)}.`
                      : "Ya no te quedan cambios esta semana."}
                </p>
              )}
              {canAdd && (
                <PlayerPicker
                  label="Buscar a quién bloquear"
                  verb="Bloquear"
                  pending={block.isPending}
                  onPick={(id, done) =>
                    block.mutate(id, {
                      onSuccess: done,
                      onError: (e) => toast.error(errorMessage(e)),
                    })
                  }
                />
              )}
            </>
          )}
        </div>
      </section>
    </Card>
  )
}

export function PlayerPicker({
  label,
  verb,
  pending,
  onPick,
}: {
  label: string
  verb: string
  pending: boolean
  /** `done` limpia la búsqueda. */
  onPick: (playerId: string, done: () => void) => void
}) {
  const source = useMmSource()
  const [q, setQ] = useState("")
  const term = useDebouncedValue(q, 250)
  const { data: hits } = useQuery(playerSearchOptions(source, term))
  return (
    <>
      <Input
        aria-label={label}
        placeholder="Buscar por nick"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="h-8"
      />
      {term.trim().length >= 2 && (
        <ul className="flex max-h-32 flex-col overflow-y-auto">
          {hits?.map((h) => (
            <li key={h.player_id}>
              <button
                type="button"
                disabled={pending}
                aria-label={`${verb} a ${h.nick}`}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-[13px] hover:bg-muted"
                onClick={() => onPick(h.player_id, () => setQ(""))}
              >
                <LevelBadge level={h.level} size={20} />
                {h.nick}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
