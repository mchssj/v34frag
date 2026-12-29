import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Controller, useForm, useWatch, type Control } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { errorMessage } from "@/api/errors"
import { InfoTip } from "@/components/brand/InfoTip"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { adminConfigOptions, useMmAdminMutation } from "../queries"
import { useMmSource } from "../source"
import type { MmAdminConfig } from "../types"
import { balanceAdjust } from "./balance"
import { MvpImageCard } from "./MvpImageCard"
import { modeFullLabel } from "../labels"

// Administración › Matchmaking › General: todo `mm_config` y los modos (plan, sección 7).

const int = (min: number, max: number) =>
  z.coerce
    .number<string | number>({ message: "Tiene que ser un número" })
    .int("Sin decimales")
    .min(min, `Mínimo ${min}`)
    .max(max, `Máximo ${max}`)

const schema = z
  .object({
    open: z.boolean(),
    require_anticheat: z.boolean(),
    blocks_vip_only: z.boolean(),
    max_blocks: int(0, 10),
    block_margin: int(0, 2000),
    block_changes_week: int(0, 50),
    modes: z.array(
      z.object({
        mode: z.string(),
        players_per_team: z.number(),
        enabled: z.boolean(),
        affects_elo: z.boolean(),
      })
    ),
    min_mixes: int(0, 100),
    min_account_days: int(0, 365),
    reconnect_minutes: int(1, 10),
    season_queue_close_minutes: int(0, 120),
    max_party_size: int(1, 5),
    party_max_elo_gap: int(0, 3000),
    accept_seconds: int(10, 60),
    veto_seconds: int(5, 60),
    vip_preveto_max: int(0, 10),
    connect_minutes: int(1, 15),
    server_wait_minutes: int(1, 15),
    elo_window_start: int(0, 1000),
    elo_window_step: int(0, 500),
    elo_window_every_s: int(5, 300),
    elo_window_max: int(0, 3000),
    elo_unlimited_after_s: int(30, 3600),
    balance_rating: z.boolean(),
    balance_rating_weight: int(0, 1000),
    balance_rating_cap: int(0, 500),
    balance_rating_prior_maps: int(0, 100),
    balance_rating_days: int(1, 365),
    replace_enabled: z.boolean(),
    replace_link_minutes: int(1, 60),
    replace_min_rounds_left: int(0, 30),
    replace_vote_pct: int(50, 100),
    replace_vote_seconds: int(10, 120),
    replace_vote_cooldown_s: int(0, 600),
    // (replanteo 109) Segundos desconectado antes de que se pueda pedir su reemplazo.
    replace_min_away_s: int(0, 600),
    // (replanteo 78) ELO que pierde el que abandona.
    abandon_win_min: int(0, 50),
    abandon_win_max: int(0, 50),
    abandon_loss_min: int(0, 50),
    abandon_loss_max: int(0, 50),
    // "5, 15, 60, 1440": minutos de cada escalón.
    penalty_ladder: z
      .string()
      .regex(/^\s*\d+(\s*,\s*\d+)*\s*$/, "Minutos separados por coma"),
  })
  .refine((v) => v.modes.some((m) => m.enabled), {
    path: ["modes"],
    message: "Tiene que quedar al menos un modo habilitado",
  })
  .refine((v) => v.elo_window_max >= v.elo_window_start, {
    path: ["elo_window_max"],
    message: "No puede ser menor que el inicio",
  })
  .refine((v) => v.abandon_win_max >= v.abandon_win_min, {
    path: ["abandon_win_max"],
    message: "No puede ser menor que el mínimo",
  })
  .refine((v) => v.abandon_loss_max >= v.abandon_loss_min, {
    path: ["abandon_loss_max"],
    message: "No puede ser menor que el mínimo",
  })

type Values = z.input<typeof schema>

const toValues = (c: MmAdminConfig): Values => ({
  ...c,
  penalty_ladder: c.penalty_ladder.join(", "),
})

export function GeneralForm() {
  const source = useMmSource()
  const { data } = useQuery(adminConfigOptions(source))
  if (!data) return <Skeleton className="h-96 w-full rounded-xl" />
  return (
    <div className="flex flex-col gap-4">
      <MvpImageCard url={data.mvp_image_url ?? null} />
      <Form initial={data} />
    </div>
  )
}

function Form({ initial }: { initial: MmAdminConfig }) {
  const source = useMmSource()
  const save = useMmAdminMutation((c: MmAdminConfig) => source.saveConfig(c))
  const form = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: toValues(initial),
    mode: "onTouched",
  })

  const onSubmit = form.handleSubmit((v) =>
    save.mutateAsync(
      {
        ...v,
        // "Anticheat obligatorio" no se manda: lo cambia Anticheat › Quién lo necesita (mm_set_config conserva el valor).
        require_anticheat: undefined as unknown as boolean,
        penalty_ladder: v.penalty_ladder.split(",").map((x) => Number(x)),
      },
      {
        onSuccess: (saved) => {
          form.reset(toValues(saved))
          toast.success("Configuración guardada")
        },
        onError: (e) => toast.error(errorMessage(e)),
      }
    )
  )

  const c = form.control
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Section
        title="Cola"
        description="Cerrarla impide entrar, sin cancelar las salas armadas."
      >
        <Controller
          control={c}
          name="open"
          render={({ field }) => (
            <label className="flex items-center gap-3 text-sm">
              <Switch checked={field.value} onCheckedChange={field.onChange} />
              {field.value ? "Abierta" : "Cerrada"}
              <InfoTip>
                Permite que los jugadores entren a la cola. Al cerrarla, las
                salas que ya se armaron siguen activas.
              </InfoTip>
            </label>
          )}
        />
        {/* (replanteo 163) A quién se le exige el anticheat se elige en Anticheat › Quién lo necesita: un solo lugar. */}
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm">
          <span className="flex flex-col">
            <span className="font-medium">
              Anticheat:{" "}
              {initial.require_anticheat ? "obligatorio" : "no obligatorio"}
            </span>
            <span className="text-xs text-muted-foreground">
              Si es obligatorio y para quiénes (todos o solo las cuentas en
              riesgo) se elige en Anticheat › Quién lo necesita. Vale para la
              cola y para los servidores que toman salas.
            </span>
          </span>
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/anticheat">Cambiar</Link>
          </Button>
        </div>
        <Controller
          control={c}
          name="modes"
          render={({ field, fieldState }) => (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-[13px] font-medium">Modos</legend>
              <div className="flex flex-wrap gap-4">
                {field.value.map((m, i) => {
                  const set = (patch: Partial<typeof m>) =>
                    field.onChange(
                      field.value.map((x, j) =>
                        j === i ? { ...x, ...patch } : x
                      )
                    )
                  return (
                    <div
                      key={m.mode}
                      className="flex flex-col gap-2 rounded-lg border p-3"
                    >
                      <label className="flex items-center gap-2 text-sm font-medium">
                        <Switch
                          checked={m.enabled}
                          onCheckedChange={(on) => set({ enabled: on })}
                        />
                        {modeFullLabel(m.mode)}
                        <InfoTip>
                          Habilita o deshabilita este formato para que
                          aparezca en la cola de matchmaking.
                        </InfoTip>
                      </label>
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Switch
                          size="sm"
                          aria-label={`${modeFullLabel(m.mode)} da ELO`}
                          checked={m.affects_elo}
                          onCheckedChange={(on) => set({ affects_elo: on })}
                        />
                        Da ELO
                        <InfoTip>
                          Si está activo, las partidas de este modo cuentan
                          para los cambios de ELO.
                        </InfoTip>
                      </label>
                    </div>
                  )
                })}
              </div>
              {fieldState.error && (
                <p className="text-xs text-destructive">
                  {fieldState.error.message}
                </p>
              )}
            </fieldset>
          )}
        />
      </Section>

      <Section
        title="Quién puede jugar"
        description="Cuentas nuevas: mixes jugados en nuestros servidores y días de cuenta. En 0 no se exige."
      >
        <Grid>
          <NumberField control={c} name="min_mixes" label="Mixes mínimos" />
          <NumberField
            control={c}
            name="min_account_days"
            label="Días de cuenta mínimos"
          />
        </Grid>
      </Section>

      <Section
        title="Bloqueo de compañeros"
        description="Con quien bloqueó no le toca en el mismo equipo; en contra, sí. En 0 está apagado. Si respetar los bloqueos empeora la diferencia de ELO de armado más que el margen, se ignoran los menos posibles (los más recientes primero) y se le avisa al que bloqueó. Un grupo nunca se separa."
      >
        <Controller
          control={c}
          name="blocks_vip_only"
          render={({ field }) => (
            <label className="flex items-center gap-3 text-sm">
              <Switch checked={field.value} onCheckedChange={field.onChange} />
              Solo para VIP
              <InfoTip>Si está activo, el sistema de bloqueos de compañeros se aplica únicamente a cuentas VIP.</InfoTip>
            </label>
          )}
        />
        <Grid>
          <NumberField
            control={c}
            name="max_blocks"
            label="Bloqueos por cuenta"
          />
          <NumberField
            control={c}
            name="block_margin"
            label="Margen de ELO de armado"
          />
          <NumberField
            control={c}
            name="block_changes_week"
            label="Cambios por semana (0: sin límite)"
          />
        </Grid>
      </Section>

      <Section
        title="Grupos"
        description="1 = sin grupos; 2 = dúo. Nunca más que un equipo del modo. Al bajarlo, los grupos más grandes se desarman (los que estaban buscando salen de la cola); los que están en una sala, cuando la sala termina."
      >
        <Grid>
          <NumberField
            control={c}
            name="max_party_size"
            label="Tamaño máximo del grupo"
          />
          <NumberField
            control={c}
            name="party_max_elo_gap"
            label="Diferencia de ELO máxima en el grupo"
          />
        </Grid>
      </Section>

      <Section
        title="Preveto de mapas (VIP)"
        description="Cada VIP elige en Jugar un mapa del pool del modo. Al empezar el veto se banean los mapas con más prevetos de la sala, hasta este máximo; entre empatados, al azar. Siempre quedan al menos 2 mapas para los capitanes. En 0 está apagado."
      >
        <Grid>
          <NumberField
            control={c}
            name="vip_preveto_max"
            label="Mapas prevetados por partida (máximo)"
          />
        </Grid>
      </Section>

      <Section title="Tiempos">
        <Grid>
          <NumberField
            control={c}
            name="accept_seconds"
            label="Para aceptar (s)"
          />
          <NumberField
            control={c}
            name="veto_seconds"
            label="Por baneo del veto (s)"
          />
          <NumberField
            control={c}
            name="connect_minutes"
            label="Para conectarse (min)"
          />
          <NumberField
            control={c}
            name="server_wait_minutes"
            label="Esperando servidor (min)"
          />
          <NumberField
            control={c}
            name="reconnect_minutes"
            label="Para volver si se desconecta (min)"
          />
          <NumberField
            control={c}
            name="season_queue_close_minutes"
            label="Cierre de cola antes de la temporada (min)"
          />
        </Grid>
      </Section>

      <Section
        title="Ventana de ELO"
        description="Arranca en el inicio y se abre un paso cada tantos segundos, hasta el tope."
      >
        <Grid>
          <NumberField control={c} name="elo_window_start" label="Inicio (±)" />
          <NumberField control={c} name="elo_window_step" label="Paso" />
          <NumberField control={c} name="elo_window_every_s" label="Cada (s)" />
          <NumberField control={c} name="elo_window_max" label="Tope (±)" />
          <NumberField
            control={c}
            name="elo_unlimited_after_s"
            label="Sin límite después de (s)"
          />
        </Grid>
      </Section>

      <Section
        title="Equipos parejos con el rating"
        description="Encendido, los equipos se reparten con el ELO más un ajuste por el rating de las partidas 5v5 recientes. Quién entra a la sala y el ELO que se gana o pierde siguen con el ELO. Apagado, se reparten solo con el ELO."
      >
        <Controller
          control={c}
          name="balance_rating"
          render={({ field }) => (
            <label className="flex items-center gap-3 text-sm">
              <Switch checked={field.value} onCheckedChange={field.onChange} />
              {field.value ? "Encendido" : "Apagado"}
              <InfoTip>Activa el ajuste por rating de partidas 5v5 recientes al repartir los equipos. No cambia quién entra a la sala ni el ELO ganado o perdido.</InfoTip>
            </label>
          )}
        />
        <Grid>
          <NumberField
            control={c}
            name="balance_rating_weight"
            label="Puntos por cada 1,00 de rating"
          />
          <NumberField
            control={c}
            name="balance_rating_cap"
            label="Tope del ajuste (±)"
          />
          <NumberField
            control={c}
            name="balance_rating_prior_maps"
            label="Mapas de corrección"
          />
          <NumberField
            control={c}
            name="balance_rating_days"
            label="Días que se miran"
          />
        </Grid>
        <BalanceExample control={c} />
      </Section>

      <Section
        title="Reemplazos"
        description="Encendido, cuando alguien abandona una sala en vivo sale un aviso en Discord con un link de un solo uso para entrar en su lugar. Con !callreplace, su equipo puede votar para no esperar los minutos de reconexión, si el compañero lleva desconectado el mínimo de abajo."
      >
        <Controller
          control={c}
          name="replace_enabled"
          render={({ field }) => (
            <label className="flex items-center gap-3 text-sm">
              <Switch
                aria-label="Reemplazos"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
              {field.value ? "Encendido" : "Apagado"}
              <InfoTip>
                Alguien que abandona puede ser reemplazado mediante un enlace
                de un solo uso y una votación con !callreplace.
              </InfoTip>
            </label>
          )}
        />
        <Grid>
          <NumberField
            control={c}
            name="replace_link_minutes"
            label="El link vence a los (min)"
          />
          <NumberField
            control={c}
            name="replace_min_rounds_left"
            label="No llamar si quedan menos rondas que"
          />
          <NumberField
            control={c}
            name="replace_vote_pct"
            label="!callreplace pasa con más del (%)"
          />
          <NumberField
            control={c}
            name="replace_vote_seconds"
            label="Duración del voto (s)"
          />
          <NumberField
            control={c}
            name="replace_vote_cooldown_s"
            label="Espera entre votos (s)"
          />
          <NumberField
            control={c}
            name="replace_min_away_s"
            label="!callreplace con desconectados hace al menos (s)"
          />
        </Grid>
      </Section>

      <Section
        title="ELO del que abandona"
        description="Lo que pierde quien abandona, según la parte de la partida que no jugó: irse al principio da el máximo y cerca del final, el mínimo. Si su equipo perdió o empató, nunca pierde menos que una derrota normal. La sanción fuerte es la espera de Sanciones."
      >
        <Grid>
          <NumberField
            control={c}
            name="abandon_win_min"
            label="Su equipo ganó: mínimo"
          />
          <NumberField
            control={c}
            name="abandon_win_max"
            label="Su equipo ganó: máximo"
          />
          <NumberField
            control={c}
            name="abandon_loss_min"
            label="Perdió o empató: mínimo"
          />
          <NumberField
            control={c}
            name="abandon_loss_max"
            label="Perdió o empató: máximo"
          />
        </Grid>
      </Section>

      <Section
        title="Sanciones"
        description="Minutos de cada escalón; baja uno cada 7 días sin faltas."
      >
        <Controller
          control={c}
          name="penalty_ladder"
          render={({ field, fieldState }) => (
            <div className="flex max-w-sm flex-col gap-1.5">
              <label
                htmlFor="penalty_ladder"
                className="flex items-center gap-1.5 text-[13px] font-medium"
              >
                Escalones (min)
                <InfoTip>
                  Lista de tiempos de sanción en minutos, separados por coma y
                  ordenados de menor a mayor. La cuenta baja un escalón cada
                  siete días sin faltas.
                </InfoTip>
              </label>
              <Input
                {...field}
                id="penalty_ladder"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.error && (
                <p className="text-xs text-destructive">
                  {fieldState.error.message}
                </p>
              )}
            </div>
          )}
        />
      </Section>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          disabled={!form.formState.isDirty}
          onClick={() => form.reset()}
        >
          Descartar
        </Button>
        <Button
          type="submit"
          disabled={!form.formState.isDirty || save.isPending}
        >
          {save.isPending ? "Guardando…" : "Guardar cambios"}
        </Button>
      </div>
    </form>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <Card variant="outline" className="flex flex-col gap-3 p-4">
      <CardHeader>
        <CardTitle className="text-[15px] font-semibold">{title}</CardTitle>
        {description && (
          <CardDescription className="text-[13px] leading-relaxed">
            {description}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  )
}

function Grid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
  )
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0")

/** Dos casos con los valores del formulario, para ver cuánto pesa. */
function BalanceExample({ control }: { control: Control<Values> }) {
  const [weight, cap, prior] = useWatch({
    control,
    name: [
      "balance_rating_weight",
      "balance_rating_cap",
      "balance_rating_prior_maps",
    ],
  }).map(Number)
  if (![weight, cap, prior].every(Number.isFinite)) return null
  const cfg = { weight, cap, prior }
  return (
    <p className="text-xs text-muted-foreground">
      Ejemplo: con 1,40 de rating en 20 mapas, el ELO de armado es{" "}
      {signed(balanceAdjust(1.4, 20, cfg))}; con 0,80 en 20 mapas,{" "}
      {signed(balanceAdjust(0.8, 20, cfg))}; con 1,90 en 2 mapas,{" "}
      {signed(balanceAdjust(1.9, 2, cfg))}. Sin partidas, 0.
    </p>
  )
}

type NumberName = Exclude<
  keyof Values,
  | "open"
  | "modes"
  | "penalty_ladder"
  | "require_anticheat"
  | "blocks_vip_only"
  | "balance_rating"
  | "replace_enabled"
>

const NUMBER_HELP: Record<NumberName, string> = {
  min_mixes: "Cantidad de mixes que la cuenta debe haber jugado en nuestros servidores. En 0 no se exige.",
  min_account_days: "Antigüedad mínima de la cuenta, en días. En 0 no se exige.",
  max_blocks: "Cantidad máxima de compañeros que cada cuenta puede bloquear.",
  block_margin: "Diferencia máxima de ELO de armado que se acepta para respetar los bloqueos. Si se supera, se ignoran los menos posibles.",
  block_changes_week: "Cuántas veces puede cambiar una cuenta su lista de bloqueos por semana. En 0 no hay límite.",
  max_party_size: "Cantidad máxima de jugadores que pueden entrar juntos a la cola. 1 desactiva los grupos.",
  party_max_elo_gap: "Diferencia de ELO permitida entre integrantes del mismo grupo.",
  vip_preveto_max: "Máximo de mapas que se banean automáticamente por los prevetos VIP al comenzar el veto. En 0 se desactiva.",
  accept_seconds: "Tiempo que tiene cada jugador para aceptar la partida cuando se arma una sala.",
  veto_seconds: "Tiempo que tiene el capitán para elegir cada mapa que se banea durante el veto.",
  connect_minutes: "Tiempo que tienen los jugadores para conectarse al servidor una vez asignado.",
  server_wait_minutes: "Tiempo máximo que una sala espera a que haya un servidor disponible.",
  reconnect_minutes: "Tiempo que se espera a que vuelva un jugador desconectado antes de habilitar otras acciones de reemplazo.",
  season_queue_close_minutes: "Cuántos minutos antes del inicio de una temporada se cierra la cola para evitar que se armen nuevas partidas.",
  elo_window_start: "Diferencia inicial de ELO permitida para buscar rivales.",
  elo_window_step: "Cuánto se amplía la diferencia permitida de ELO en cada apertura de la ventana.",
  elo_window_every_s: "Cada cuántos segundos se amplía la ventana de búsqueda de ELO.",
  elo_window_max: "Diferencia máxima de ELO permitida por la ventana antes de pasar al modo sin límite.",
  elo_unlimited_after_s: "Tiempo desde que se inicia la búsqueda tras el que deja de aplicarse un límite de diferencia de ELO.",
  balance_rating_weight: "Cuántos puntos de ELO de armado representa cada 1,00 de diferencia de rating.",
  balance_rating_cap: "Máximo de puntos que puede sumar o restar el ajuste por rating al ELO usado para repartir equipos.",
  balance_rating_prior_maps: "Cantidad de mapas recientes usada para suavizar la corrección del rating cuando hay pocas partidas.",
  balance_rating_days: "Antigüedad máxima, en días, de los mapas considerados para calcular el ajuste por rating.",
  replace_link_minutes: "Cuánto tiempo sigue válido el enlace de un solo uso para entrar como reemplazo.",
  replace_min_rounds_left: "No se ofrece un reemplazo si quedan menos rondas que este número.",
  replace_vote_pct: "Porcentaje mínimo de votos afirmativos que necesita !callreplace para aprobarse.",
  replace_vote_seconds: "Duración de la votación iniciada con !callreplace.",
  replace_vote_cooldown_s: "Tiempo de espera antes de que se pueda iniciar otra votación de reemplazo.",
  replace_min_away_s: "Tiempo mínimo que el jugador debe llevar desconectado para que se pueda iniciar !callreplace.",
  abandon_win_min: "Pérdida mínima de ELO si el equipo del jugador que abandona termina ganando.",
  abandon_win_max: "Pérdida máxima de ELO si el equipo del jugador que abandona termina ganando.",
  abandon_loss_min: "Pérdida mínima de ELO si el equipo del jugador que abandona pierde o empata.",
  abandon_loss_max: "Pérdida máxima de ELO si el equipo del jugador que abandona pierde o empata.",
}

function NumberField({
  control,
  name,
  label,
}: {
  control: Control<Values>
  name: NumberName
  label: string
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={name}
            className="flex items-center gap-1.5 text-[13px] font-medium"
          >
            {label}
            <InfoTip>{NUMBER_HELP[name]}</InfoTip>
          </label>
          <Input
            {...field}
            id={name}
            type="number"
            inputMode="numeric"
            aria-invalid={fieldState.invalid}
            className="h-9 font-mono tabular-nums"
          />
          {fieldState.error && (
            <p className="text-xs text-destructive">
              {fieldState.error.message}
            </p>
          )}
        </div>
      )}
    />
  )
}
