import { AlertTriangleIcon } from "lucide-react"
import { useState } from "react"

import { InfoTip } from "@/components/brand/InfoTip"
import { Segmented } from "@/components/brand/Segmented"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { MapPoolPicker } from "@/features/maps/components/MapPoolPicker"
import type { MapEntry } from "@/features/maps/types"
import type { PcwFeatures, PublishInput } from "../model"
import { rosterIssues } from "../lib/pcw"
import type { BestOf, PcwPlayer, PcwTeamRef } from "../types"
import { SidePicker } from "./SidePicker"

/** "datetime-local" en hora local ↔ ISO. */
const toLocalInput = (iso: string | null) => {
  if (!iso) return ""
  const d = new Date(iso)
  const off = d.getTimezoneOffset() * 60_000
  return new Date(d.getTime() - off).toISOString().slice(0, 16)
}
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null)

/** Publicar una PCW en un panel lateral. Arranca con `initial` (vacío o "Repetir la última"). */
export function PublishSheet({
  open,
  onOpenChange,
  initial,
  formats,
  maps,
  friends,
  me,
  myTeam,
  plantel,
  teams,
  banned,
  onPublish,
  features,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  initial: PublishInput
  formats: BestOf[]
  maps: MapEntry[]
  friends: (PcwPlayer & { team: boolean })[]
  me: PcwPlayer
  myTeam: PcwTeamRef | null
  /** El plantel de mi equipo: como equipo puede entrar cualquiera. */
  plantel: PcwPlayer[]
  teams: PcwTeamRef[]
  banned: string | null
  onPublish: (input: PublishInput) => void
  /** Desafío directo y aviso en Discord: solo donde hay backend (la demo). */
  features?: Pick<PcwFeatures, "invite" | "discord">
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-[520px]">
        {/* La key reinicia el formulario cada vez que se abre con otros datos. */}
        {open && (
          <PublishForm
            key={JSON.stringify(initial)}
            initial={initial}
            formats={formats}
            maps={maps}
            friends={friends}
            me={me}
            myTeam={myTeam}
            plantel={plantel}
            teams={teams}
            banned={banned}
            features={features}
            onPublish={(i) => {
              onPublish(i)
              onOpenChange(false)
            }}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

function PublishForm({
  initial,
  formats,
  maps,
  friends,
  me,
  myTeam,
  plantel,
  teams,
  banned,
  onPublish,
  features = { invite: true, discord: true },
}: Omit<Parameters<typeof PublishSheet>[0], "open" | "onOpenChange">) {
  // Sin equipo, se publica como mix.
  const [v, setV] = useState(() =>
    myTeam ? initial : { ...initial, asTeam: false }
  )
  const set = <K extends keyof PublishInput>(k: K, val: PublishInput[K]) =>
    setV((x) => ({ ...x, [k]: val }))
  // Como equipo entra cualquiera del plantel: alcanza con que tenga 4 con cuenta. El mix, las reglas del roster.
  const issues =
    v.asTeam && myTeam
      ? [
          ...(plantel.filter((p) => !p.guest).length < 4
            ? [
                `El plantel de ${myTeam.name} tiene menos de 4 jugadores con cuenta.`,
              ]
            : []),
          ...(banned ? [banned] : []),
          ...(formats.includes(v.best_of)
            ? []
            : [`BO${v.best_of} no está habilitado.`]),
        ]
      : rosterIssues(v.roster, { banned: null, bo: v.best_of, formats })

  return (
    <>
      <SheetHeader className="border-b">
        <SheetTitle>Publicar una PCW</SheetTitle>
        <SheetDescription>
          La ven todos en el tablón. Los demás te mandan ofertas y eliges una.
          Para publicar hacen falta 4 jugadores con cuenta. Las PCW no suman ni
          restan ELO.
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-5 p-4">
        <div className="flex flex-col gap-2">
          <Label>Formato <InfoTip>Cuántos mapas se juegan: BO1 es al mejor de uno; BO3, al mejor de tres.</InfoTip></Label>
          <Segmented
            label="Formato"
            value={v.best_of}
            onChange={(bo) => set("best_of", bo)}
            options={formats.map((f) => ({ value: f, label: `BO${f}` }))}
          />
        </div>

        <SidePicker
          value={{ asTeam: v.asTeam, name: v.name, roster: v.roster }}
          onChange={(c) =>
            setV((x) => ({
              ...x,
              asTeam: c.asTeam,
              name: c.name,
              roster: c.roster,
            }))
          }
          myTeam={myTeam}
          plantel={plantel}
          friends={friends}
          me={me}
        />

        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="pub-when">Hora <InfoTip>Fecha y hora previstas para jugar. Si lo dejas vacío, queda a convenir.</InfoTip></Label>
            <Input
              id="pub-when"
              type="datetime-local"
              value={toLocalInput(v.starts_at)}
              onChange={(e) => set("starts_at", fromLocalInput(e.target.value))}
            />
            <span className="text-xs text-muted-foreground">
              Vacío: a convenir.
            </span>
          </div>
        </div>

        <p className="-mb-3 text-xs text-muted-foreground">
          Si eliges tantos mapas como el formato (1 en BO1, 3 en BO3), se juegan
          esos, sin veto. Con más, se vetan.
        </p>
        <MapPoolPicker
          maps={maps}
          value={v.map_pool}
          onChange={(p) => set("map_pool", p)}
          minMaps={v.best_of}
          kind="anuncio"
        />

        <div className="flex flex-col gap-2">
          <Label htmlFor="pub-note">Nota <InfoTip>Mensaje breve para explicar qué buscan o coordinar detalles con el otro equipo.</InfoTip></Label>
          <Textarea
            id="pub-note"
            value={v.note}
            maxLength={200}
            placeholder="Ej.: buscamos algo serio, con Discord."
            onChange={(e) => set("note", e.target.value)}
          />
        </div>

        {features.invite && (
          <div className="flex flex-col gap-2">
            <Label>Desafío directo <InfoTip>Si eliges un equipo, solo ese equipo podrá aceptar la PCW. Si queda abierta, puede responder cualquiera.</InfoTip></Label>
            <Select
              value={v.invited?.id ?? "all"}
              onValueChange={(id) =>
                set("invited", teams.find((t) => t.id === id) ?? null)
              }
            >
              <SelectTrigger aria-label="Desafío directo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Abierta a todos</SelectItem>
                {teams.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    Solo {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground">
              Con un equipo elegido, solo ese equipo la puede aceptar y le llega
              un aviso.
            </span>
          </div>
        )}

        {features.discord && (
          <div className="flex items-center gap-2">
            <Switch
              id="pub-discord"
              checked={v.discord}
              onCheckedChange={(on) => set("discord", on)}
            />
            <Label htmlFor="pub-discord">
              Avisar en el Discord de CM League <InfoTip>Publica un aviso en el Discord cuando se crea esta PCW.</InfoTip>
            </Label>
          </div>
        )}

        {issues.length > 0 && (
          <Alert variant="destructive">
            <AlertTriangleIcon aria-hidden />
            <AlertDescription>
              <ul className="list-disc pl-4">
                {issues.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}
      </div>

      <SheetFooter className="border-t">
        <Button disabled={issues.length > 0} onClick={() => onPublish(v)}>
          Publicar
        </Button>
      </SheetFooter>
    </>
  )
}
