import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/errors"
import type { Schemas } from "@/api/client"
import { ConfirmDialog } from "@/components/brand/ConfirmDialog"
import { FilterChips } from "@/components/brand/FilterChips"
import { SearchBox } from "@/components/brand/SearchBox"
import {
  useServerTable,
  type DataColumn,
} from "@/components/data-table/useServerTable"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { AdminTable, Chip } from "../../components/ui"
import { fmtDate } from "../../lib/format"
import { VPN_LABEL, type VpnCategory } from "../../lib/vpn"
import {
  VPN_PER,
  useAddVpnException,
  useRemoveVpnException,
  useSetVpnConfig,
  vpnAccountsOptions,
  vpnBlocksOptions,
  vpnConfigOptions,
  vpnExceptionsOptions,
  vpnStatsOptions,
} from "../api/vpn"

// Freno de VPN (replanteo 165, docs/bitacora/2026-11-28-bloqueo-vpn). Solo admins.

type Account = Schemas["VpnAccount"]
type Exception = Schemas["VpnException"]
type Block = Schemas["VpnBlock"]

const ACTION_LABEL: Record<Block["action"], string> = {
  signup: "Crear cuenta",
  queue: "Entrar a la cola",
  party: "Grupo",
  accept: "Aceptar partida",
}

export function VpnTab() {
  return (
    <div className="flex flex-col gap-5">
      <StatusCard />
      <AccountsSection />
      <ExceptionsSection />
      <BlocksSection />
    </div>
  )
}

function StatusCard() {
  const config = useQuery(vpnConfigOptions)
  const stats = useQuery(vpnStatsOptions)
  const set = useSetVpnConfig()
  const [confirm, setConfirm] = useState(false)
  const c = config.data
  const braking = c?.mode === "frenar"

  const save = (mode: "marcar" | "frenar", block_relays: boolean) =>
    set.mutate(
      { mode, block_relays },
      {
        onSuccess: () => {
          setConfirm(false)
          toast.success(
            mode === "frenar"
              ? "El freno de VPN está activo."
              : "Freno guardado."
          )
        },
        onError: (e) => toast.error(errorMessage(e)),
      }
    )

  return (
    <Card variant="outline" className="flex flex-col gap-3.5 p-4">
      <div className="flex flex-col gap-1">
        <h2 className="flex flex-wrap items-center gap-2 text-[17px] font-bold">
          Freno de VPN
          {c &&
            (braking ? (
              <Chip tone="danger">Frenando</Chip>
            ) : (
              <Chip tone="warn">Solo marca</Chip>
            ))}
        </h2>
        <span className="text-[13px] leading-relaxed text-muted-foreground">
          Las IPs de la web se comparan con listas públicas de VPN, datacenters
          y relevos de privacidad. Con <b>Solo marca</b>, las cuentas quedan
          marcadas y nadie se frena. Con <b>Frenando</b>, desde una VPN o un
          datacenter no se puede crear una cuenta, entrar a la cola, unirse a un
          grupo ni aceptar una partida. Los relevos (Cloudflare WARP e iCloud
          Private Relay) solo se frenan si activas la opción de abajo.
        </span>
      </div>

      {c && (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant={braking ? "outline" : "default"}
            disabled={set.isPending}
            onClick={() =>
              braking ? save("marcar", c.block_relays) : setConfirm(true)
            }
          >
            {braking ? "Volver a solo marcar" : "Empezar a frenar"}
          </Button>
          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={c.block_relays}
              disabled={set.isPending}
              onCheckedChange={(v) => save(c.mode, v)}
            />
            Frenar también los relevos
          </label>
          <span className="text-xs text-muted-foreground">
            Cambiado el {fmtDate(c.updated_at)}
            {c.updated_by_alias ? ` por ${c.updated_by_alias}` : ""}
          </span>
        </div>
      )}

      {stats.data && (
        <ul className="flex flex-col gap-1 text-[13px]">
          {(["7", "14"] as const).map((d) => {
            const p = stats.data[d]
            const marked = Object.entries(p.marked)
              .map(([k, n]) => `${VPN_LABEL[k as VpnCategory] ?? k}: ${n}`)
              .join(", ")
            return (
              <li key={d}>
                <b>Últimos {d} días:</b> {p.accounts} cuentas usaron la web;
                marcadas: {marked || "ninguna"}; intentos frenados: {p.blocks}.
              </li>
            )
          })}
        </ul>
      )}

      {c && c.sources.length > 0 && (
        <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
          {c.sources.map((s) => (
            <li key={s.source} className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono">{s.source}</span>
              <Chip>{VPN_LABEL[s.category]}</Chip>
              {s.ranges.toLocaleString("es")} rangos · revisada el{" "}
              {fmtDate(s.checked_at)}
              {s.status !== "ok" && <Chip tone="warn">{s.status}</Chip>}
            </li>
          ))}
        </ul>
      )}
      {c && c.sources.length === 0 && (
        <span className="text-xs text-destructive">
          Todavía no se cargó ninguna lista: el timer del servidor corre una vez
          por día.
        </span>
      )}

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="¿Empezar a frenar las VPN?"
        description="Desde una VPN, un proxy o un datacenter ya no se va a poder crear una cuenta ni usar el matchmaking, salvo las fichas y cuentas con excepción. Revisa antes las cuentas marcadas."
        confirmLabel="Empezar a frenar"
        danger
        pending={set.isPending}
        error={set.error}
        onConfirm={() => c && save("frenar", c.block_relays)}
      />
    </Card>
  )
}

function AccountsSection() {
  const [q, setQ] = useState<string | undefined>(undefined)
  const [category, setCategory] = useState<VpnCategory | "all">("all")
  const [page, setPage] = useState(1)
  const [target, setTarget] = useState<Account | null>(null)
  const list = useQuery(vpnAccountsOptions(q ?? "", category, page))
  const add = useAddVpnException()

  const columns: DataColumn<Account>[] = [
    {
      id: "account",
      header: "Cuenta",
      headClassName: "pl-4",
      cellClassName: "pl-4 font-semibold",
      cell: ({ row: { original: a } }) => a.alias ?? "Sin alias",
    },
    {
      id: "ip",
      header: "IP",
      cellClassName: "font-mono text-[13px]",
      cell: ({ row: { original: a } }) => a.ip,
    },
    {
      id: "category",
      header: "Lista",
      cell: ({ row: { original: a } }) => (
        <span className="flex flex-wrap items-center gap-1">
          <Chip tone={a.category === "relevo" ? "neutral" : "warn"}>
            {VPN_LABEL[a.category]}
          </Chip>
          <span className="font-mono text-xs text-muted-foreground">
            {a.source}
          </span>
        </span>
      ),
    },
    {
      id: "last",
      header: "Última vez",
      cellClassName: "text-[13px]",
      cell: ({ row: { original: a } }) => fmtDate(a.last_seen_at),
    },
    {
      id: "action",
      header: "",
      cellClassName: "pr-4 text-right",
      cell: ({ row: { original: a } }) =>
        a.excepted ? (
          <Chip tone="win">Con excepción</Chip>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setTarget(a)}>
            Dar excepción
          </Button>
        ),
    },
  ]
  const table = useServerTable({
    columns,
    data: list.data?.items,
    total: list.data?.total,
    page,
    per: VPN_PER,
    onPage: setPage,
    getRowId: (a) => `${a.user_id}-${a.ip}`,
  })

  return (
    <section aria-label="Cuentas marcadas" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-[17px] font-bold">Cuentas marcadas</h2>
        <span className="text-[13px] text-muted-foreground">
          Cuentas que usaron la web desde una IP de las listas, en los últimos
          90 días. Sirve también para encontrar cuentas repetidas.
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <SearchBox
          value={q}
          label="Buscar cuentas marcadas"
          placeholder="Alias"
          onChange={(v) => {
            setQ(v)
            setPage(1)
          }}
        />
        <FilterChips
          label="Filtrar por lista"
          value={category}
          onChange={(v) => {
            setCategory(v)
            setPage(1)
          }}
          options={[
            { value: "all", label: "Todas" },
            { value: "vpn", label: VPN_LABEL.vpn },
            { value: "datacenter", label: VPN_LABEL.datacenter },
            { value: "relevo", label: "Relevos" },
          ]}
        />
      </div>
      <AdminTable
        table={table}
        query={list}
        className="min-w-[640px]"
        loadingClassName="h-40"
        empty="Ninguna cuenta marcada."
      />
      <ConfirmDialog
        open={target !== null}
        onOpenChange={(o) => !o && setTarget(null)}
        title={`¿Dar una excepción a ${target?.alias ?? "esta cuenta"}?`}
        description={
          target?.player_id
            ? "La ficha va a poder usar el matchmaking desde cualquier VPN, aunque el freno esté activo."
            : "La cuenta va a poder usar el matchmaking desde cualquier VPN, aunque el freno esté activo."
        }
        confirmLabel="Dar excepción"
        pending={add.isPending}
        error={add.error}
        onConfirm={() =>
          target &&
          add.mutate(
            target.player_id
              ? { player_id: target.player_id }
              : { user_id: target.user_id },
            {
              onSuccess: () => {
                toast.success("Excepción agregada.")
                setTarget(null)
              },
            }
          )
        }
      />
    </section>
  )
}

function ExceptionsSection() {
  const [page, setPage] = useState(1)
  const [target, setTarget] = useState<Exception | null>(null)
  const list = useQuery(vpnExceptionsOptions(page))
  const remove = useRemoveVpnException()

  const columns: DataColumn<Exception>[] = [
    {
      id: "who",
      header: "Ficha o cuenta",
      headClassName: "pl-4",
      cellClassName: "pl-4",
      cell: ({ row: { original: e } }) => (
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold">{e.alias ?? "—"}</span>
          <Chip>{e.player_id ? "Ficha" : "Cuenta"}</Chip>
        </span>
      ),
    },
    {
      id: "note",
      header: "Nota",
      cellClassName: "text-[13px] text-muted-foreground",
      cell: ({ row: { original: e } }) => e.note ?? "—",
    },
    {
      id: "created",
      header: "Desde",
      cellClassName: "text-[13px]",
      cell: ({ row: { original: e } }) =>
        `${fmtDate(e.created_at)}${e.created_by_alias ? ` · ${e.created_by_alias}` : ""}`,
    },
    {
      id: "action",
      header: "",
      cellClassName: "pr-4 text-right",
      cell: ({ row: { original: e } }) => (
        <Button variant="outline" size="sm" onClick={() => setTarget(e)}>
          Quitar
        </Button>
      ),
    },
  ]
  const table = useServerTable({
    columns,
    data: list.data?.items,
    total: list.data?.total,
    page,
    per: VPN_PER,
    onPage: setPage,
    getRowId: (e) => e.id,
  })

  return (
    <section aria-label="Excepciones" className="flex flex-col gap-3">
      <h2 className="text-[17px] font-bold">Excepciones</h2>
      <AdminTable
        table={table}
        query={list}
        className="min-w-[560px]"
        loadingClassName="h-32"
        empty="Nadie tiene excepción."
      />
      <ConfirmDialog
        open={target !== null}
        onOpenChange={(o) => !o && setTarget(null)}
        title={`¿Quitar la excepción de ${target?.alias ?? "esta ficha"}?`}
        description="Con el freno activo, ya no va a poder usar el matchmaking desde una VPN."
        confirmLabel="Quitar"
        pending={remove.isPending}
        error={remove.error}
        onConfirm={() =>
          target &&
          remove.mutate(target.id, {
            onSuccess: () => {
              toast.success("Excepción quitada.")
              setTarget(null)
            },
          })
        }
      />
    </section>
  )
}

function BlocksSection() {
  const [page, setPage] = useState(1)
  const list = useQuery(vpnBlocksOptions(page))

  const columns: DataColumn<Block>[] = [
    {
      id: "at",
      header: "Fecha",
      headClassName: "pl-4",
      cellClassName: "pl-4 text-[13px]",
      cell: ({ row: { original: b } }) => fmtDate(b.created_at),
    },
    {
      id: "who",
      header: "Cuenta",
      cellClassName: "font-semibold",
      cell: ({ row: { original: b } }) =>
        b.user_id ? (b.alias ?? "Sin alias") : "Sin cuenta",
    },
    {
      id: "action",
      header: "Qué intentó",
      cellClassName: "text-[13px]",
      cell: ({ row: { original: b } }) => ACTION_LABEL[b.action],
    },
    {
      id: "ip",
      header: "IP",
      cellClassName: "font-mono text-[13px]",
      cell: ({ row: { original: b } }) => b.ip,
    },
    {
      id: "category",
      header: "Lista",
      cellClassName: "pr-4",
      cell: ({ row: { original: b } }) => <Chip>{VPN_LABEL[b.category]}</Chip>,
    },
  ]
  const table = useServerTable({
    columns,
    data: list.data?.items,
    total: list.data?.total,
    page,
    per: VPN_PER,
    onPage: setPage,
    getRowId: (b) => String(b.id),
  })

  return (
    <section aria-label="Intentos frenados" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-[17px] font-bold">Intentos frenados</h2>
        <span className="text-[13px] text-muted-foreground">
          Los de los últimos 90 días. Solo se registran con el freno activo.
        </span>
      </div>
      <AdminTable
        table={table}
        query={list}
        className="min-w-[640px]"
        loadingClassName="h-32"
        empty="Ningún intento frenado."
      />
    </section>
  )
}
