import { useQuery } from "@tanstack/react-query"
import { useId, useState } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { ConfirmDialog } from "@/components/brand/ConfirmDialog"
import { InfoTip } from "@/components/brand/InfoTip"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PanelSection } from "@/features/admin/components/ui"
import { fmtDateTime } from "@/features/admin/lib/format"
import {
  adminSteamLogOptions,
  adminSteamOptions,
  STEAM_LOG_PER,
  useRemoveSteamAccount,
  useSetSteamAccount,
} from "./api"

const SOURCE = {
  openid: "desde la web",
  admin: "por un admin",
} as const
const ACTION = {
  link: "Vinculada",
  change: "Cambiada",
  remove: "Quitada",
} as const

/** Administración › Fichas: la cuenta oficial de Steam de CS:GO, aparte de los SteamID de ClientMod. */
export function AdminSteamAccount({
  playerId,
  alias,
}: {
  playerId: string
  alias: string
}) {
  const uid = useId()
  const account = useQuery(adminSteamOptions(playerId))
  const set = useSetSteamAccount(playerId)
  const remove = useRemoveSteamAccount(playerId)
  const [mode, setMode] = useState<"set" | "remove" | null>(null)
  const [showLog, setShowLog] = useState(false)
  const [steam, setSteam] = useState("")
  const [reason, setReason] = useState("")
  const a = account.data
  const reasonOk = reason.trim().length >= 3

  function open(m: "set" | "remove") {
    set.reset()
    remove.reset()
    setSteam("")
    setReason("")
    setMode(m)
  }

  const reasonField = (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`${uid}-reason`}>
        Motivo
        <InfoTip>
          Queda en el registro de la ficha, con tu nombre. El jugador no lo ve.
        </InfoTip>
      </Label>
      <Input
        id={`${uid}-reason`}
        value={reason}
        maxLength={200}
        onChange={(e) => setReason(e.target.value)}
      />
    </div>
  )

  return (
    <PanelSection
      title="Cuenta de Steam (CS:GO)"
      aside={
        account.isSuccess &&
        mode !== "set" && (
          <Button variant="link" size="sm" onClick={() => open("set")}>
            {a ? "Cambiar cuenta" : "Poner una cuenta"}
          </Button>
        )
      }
    >
      {account.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(account.error)}
        </p>
      ) : a ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2.5">
          <span className="flex flex-1 flex-col gap-0.5">
            <a
              href={`https://steamcommunity.com/profiles/${a.steam_id}`}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-[13px] hover:underline"
            >
              {a.steam_id}
            </a>
            <span className="text-xs text-muted-foreground">
              Vinculada {SOURCE[a.source]} · {fmtDateTime(a.linked_at)}
            </span>
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => open("remove")}
          >
            Quitar cuenta
          </Button>
        </div>
      ) : (
        account.isSuccess && (
          <span className="text-[13px] text-muted-foreground">
            Sin cuenta de Steam: no puede buscar partida de CS:GO. La vincula el
            jugador en Mi perfil › Vinculación.
          </span>
        )
      )}

      {mode === "set" && (
        <form
          className="flex flex-col gap-3 rounded-lg border p-3"
          onSubmit={(e) => {
            e.preventDefault()
            set.mutate(
              { steam: steam.trim(), reason: reason.trim() },
              {
                onSuccess: () => {
                  setMode(null)
                  toast.success("Cuenta de Steam guardada.")
                },
              }
            )
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${uid}-steam`}>
              Cuenta de Steam
              <InfoTip>
                El SteamID64 (17 números) o el link de su perfil de Steam que
                termina en ese número. No es el SteamID de ClientMod.
              </InfoTip>
            </Label>
            <Input
              id={`${uid}-steam`}
              value={steam}
              maxLength={200}
              placeholder="https://steamcommunity.com/profiles/…"
              onChange={(e) => setSteam(e.target.value)}
            />
          </div>
          {reasonField}
          {a && (
            <p className="text-xs text-muted-foreground">
              Sus partidas y su ELO de CS:GO siguen en la ficha.
            </p>
          )}
          {set.error != null && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(set.error)}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setMode(null)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={steam.trim().length < 5 || !reasonOk || set.isPending}
            >
              Guardar cuenta
            </Button>
          </div>
        </form>
      )}

      <Button
        variant="link"
        size="sm"
        className="self-start px-0"
        aria-expanded={showLog}
        onClick={() => setShowLog((v) => !v)}
      >
        {showLog ? "Ocultar cambios" : "Ver cambios"}
      </Button>
      {showLog && <Log playerId={playerId} />}

      <ConfirmDialog
        open={mode === "remove"}
        onOpenChange={(o) => !o && setMode(null)}
        title={`¿Quitar la cuenta de Steam de ${alias}?`}
        description={
          <>
            <span>
              Es para cuando la cuenta era de otra persona: sus partidas y su
              ELO de CS:GO se van con ella. Si el jugador solo cambió de cuenta,
              usa Cambiar cuenta.
            </span>
            {reasonField}
          </>
        }
        confirmLabel="Quitar cuenta de Steam"
        danger
        pending={remove.isPending}
        incomplete={!reasonOk}
        error={remove.error}
        onConfirm={() =>
          remove.mutate(
            { reason: reason.trim() },
            {
              onSuccess: () => {
                setMode(null)
                toast.success("Cuenta de Steam quitada.")
              },
            }
          )
        }
      />
    </PanelSection>
  )
}

function Log({ playerId }: { playerId: string }) {
  const [page, setPage] = useState(1)
  const log = useQuery(adminSteamLogOptions(playerId, page))
  if (log.isError)
    return (
      <p role="alert" className="text-sm text-destructive">
        {errorMessage(log.error)}
      </p>
    )
  if (!log.data) return null
  if (log.data.total === 0)
    return (
      <span className="text-xs text-muted-foreground">
        Sin cambios todavía.
      </span>
    )
  const pages = Math.ceil(log.data.total / STEAM_LOG_PER)
  return (
    <>
      <ul className="flex flex-col gap-2 text-xs">
        {log.data.items.map((x) => (
          <li key={x.id} className="flex flex-col gap-0.5 border-l-2 pl-2">
            <span>
              {ACTION[x.action]} {SOURCE[x.source]}
              {x.source === "admin" &&
                x.actor?.alias &&
                ` (${x.actor.alias})`}{" "}
              · {fmtDateTime(x.at)}
            </span>
            <span className="font-mono text-muted-foreground">
              {[x.old_steam_id, x.new_steam_id].filter(Boolean).join(" → ")}
            </span>
            {x.reason && (
              <span className="text-muted-foreground">{x.reason}</span>
            )}
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <span className="flex items-center gap-2 text-xs">
          <Button
            variant="outline"
            size="xs"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Anterior
          </Button>
          {page} de {pages}
          <Button
            variant="outline"
            size="xs"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            Siguiente
          </Button>
        </span>
      )}
    </>
  )
}
