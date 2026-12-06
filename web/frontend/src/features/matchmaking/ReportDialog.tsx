import { FlagIcon } from "lucide-react"
import { useId, useState, type ReactElement } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import { InfoTip } from "@/components/brand/InfoTip"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { REASON_TEXT } from "./labels"
import { useMmMutation } from "./queries"
import { useMmSource } from "./source"
import type { MmPlayer, ReportReason } from "./types"

const REASONS = Object.keys(REASON_TEXT) as ReportReason[]

export type Reportable = { id: string; nick: string }

/**
 * Reportar a un jugador: desde la sala del matchmaking (uno fijo) o desde la página de una partida (se elige de la
 * lista, replanteo 176). `onReport` devuelve una promesa: el diálogo se cierra solo si el reporte se guardó.
 */
export function ReportPlayerDialog({
  players,
  trigger,
  onReport,
}: {
  players: Reportable[]
  trigger: ReactElement
  onReport: (
    playerId: string,
    reason: ReportReason,
    note: string
  ) => Promise<unknown>
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [player, setPlayer] = useState(players[0]?.id ?? "")
  const [reason, setReason] = useState<ReportReason>("afk")
  const [note, setNote] = useState("")
  const [sending, setSending] = useState(false)
  const picked = players.find((p) => p.id === player) ?? players[0]
  const fixed = players.length === 1

  const send = () => {
    if (!picked) return
    setSending(true)
    onReport(picked.id, reason, note.trim())
      .then(
        () => {
          setOpen(false)
          setNote("")
          toast.success(`Reportaste a ${picked.nick}`)
        },
        (e: unknown) => toast.error(errorMessage(e))
      )
      .finally(() => setSending(false))
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>
            {fixed ? `Reportar a ${picked?.nick}` : "Reportar a un jugador"}
          </DialogTitle>
          <DialogDescription>
            Lo revisa un moderador. Un reporte falso también se sanciona.
          </DialogDescription>
        </DialogHeader>
        {!fixed && (
          <div className="flex flex-col gap-1.5">
            <span
              id={`${id}-player`}
              className="flex items-center gap-1 text-sm font-medium"
            >
              Jugador
              <InfoTip>
                Los que jugaron la partida y tienen cuenta en la web. Se reporta
                una vez a cada uno.
              </InfoTip>
            </span>
            <Select value={picked?.id} onValueChange={setPlayer}>
              <SelectTrigger
                aria-labelledby={`${id}-player`}
                className="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {players.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.nick}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <span
            id={`${id}-reason`}
            className="flex items-center gap-1 text-sm font-medium"
          >
            Motivo
            <InfoTip>Qué hizo. Ayuda al moderador a saber qué revisar.</InfoTip>
          </span>
          <RadioGroup
            aria-labelledby={`${id}-reason`}
            value={reason}
            onValueChange={(v) => setReason(v as ReportReason)}
            className="gap-2"
          >
            {REASONS.map((r) => (
              <label key={r} className="flex items-center gap-2 text-sm">
                <RadioGroupItem value={r} />
                {REASON_TEXT[r]}
              </label>
            ))}
          </RadioGroup>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1 text-sm font-medium">
            Nota
            <InfoTip>
              Opcional. En qué ronda o momento pasó: el moderador lo busca en la
              demo.
            </InfoTip>
          </span>
          <Textarea
            aria-label="Nota (opcional)"
            placeholder="Qué pasó (opcional)"
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            disabled={sending || !picked}
            onClick={send}
          >
            Enviar reporte
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Reportar a un jugador de la sala del matchmaking (plan, decisión "Reportes"). Uno por jugador y sala. */
export function ReportDialog({
  lobbyId,
  player,
  done,
}: {
  lobbyId: string
  player: MmPlayer
  done: boolean
}) {
  const source = useMmSource()
  const report = useMmMutation((v: { reason: ReportReason; note: string }) =>
    source.report(lobbyId, player.player_id, v.reason, v.note)
  )
  return (
    <ReportPlayerDialog
      players={[{ id: player.player_id, nick: player.nick }]}
      onReport={(_, reason, note) => report.mutateAsync({ reason, note })}
      trigger={
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={done}
          aria-label={
            done
              ? `Ya reportaste a ${player.nick}`
              : `Reportar a ${player.nick}`
          }
          title={done ? "Ya lo reportaste" : "Reportar"}
        >
          <FlagIcon />
        </Button>
      }
    />
  )
}
