import { execFileSync } from "node:child_process"
import { expect, test, type Browser, type Page } from "@playwright/test"
import { captura, entrarComo, vigilar } from "./qa/comoRol"
import { skipWelcome } from "./helpers"

// La PCW entera, de la página al servidor y de vuelta. La corre e2e_completa.sh, que prepara cuentas, plugin y servidor.
const env = (k: string) => process.env[k] ?? ""
const ALFA = env("ALFA").split(" ")
const BETA = env("BETA").split(" ")
const EN_SERVIDOR = env("MAPAS_SERVIDOR").split(" ")
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))
const sql = (q: string) =>
  execFileSync("docker", ["exec", "supabase_db_v34frag-api", "psql", "-U", "postgres", "-qtA", "-c", q], { encoding: "utf8" }).trim()
const rcon = (...c: string[]) => {
  try {
    return execFileSync(env("PY"), [env("RCON"), env("SERVIDOR"), env("CLAVE"), ...c], { encoding: "utf8" })
  } catch (e) {
    return "rcon falló: " + String((e as Error).message).slice(0, 80)
  }
}
let bien = 0
let mal = 0
const ok = (que: string, pasa: boolean, dato = "") => {
  if (pasa) bien++
  else mal++
  console.log(`PCW ${pasa ? "  OK  " : "FALLA "} ${que}${dato ? ` (${dato})` : ""}`)
}
const hasta = async (que: string, q: string, s: number) => {
  for (let i = 0; i < s; i++) {
    if (sql(q) === "t") return (ok(que, true, `${i} s`), true)
    await esperar(1000)
  }
  ok(que, false, `${s} s`)
  return false
}
const lados = () =>
  Object.fromEntries(
    (rcon("sm_mm_sides").match(/lados=(.*)/)?.[1] ?? "").split(";").filter(Boolean).map((x) => x.split("="))
  ) as Record<string, string>
const jugando = (l: Record<string, string>, q: string[]) => q.filter((n) => l[n] === "2" || l[n] === "3")
const uid = (n: string) => rcon("status").match(new RegExp(`#\\s*(\\d+)[^\\n]*"${n}"`))?.[1]
const norm = (s: string) => s.toLowerCase().replace(/^[a-z]{2,4}_/, "").replace(/[^a-z0-9]/g, "")

async function cuenta(browser: Browser, id: string, ruta: string) {
  const c = await browser.newContext({ viewport: { width: 1536, height: 900 } })
  await skipWelcome(c, id)
  const page = await c.newPage()
  const problemas = vigilar(page)
  await entrarComo(page, id, ruta)
  return { page, problemas }
}
const foto = (p: Page, n: string) => captura(p, "pcw-completa", n)

test("PCW completa", async ({ browser }) => {
  test.setTimeout(1_100_000)
  const A = await cuenta(browser, env("CAP_A"), "/pcw")
  const B = await cuenta(browser, env("CAP_B"), "/pcw")

  // 1. Publicar
  await A.page.getByRole("button", { name: "Publicar una PCW" }).first().click()
  const pub = A.page.getByRole("dialog")
  await pub.getByText("BO3", { exact: true }).click()
  await foto(A.page, "01-publicar")
  await pub.getByRole("button", { name: "Publicar", exact: true }).click()
  await hasta("1. publicada desde la página", `select exists (select 1 from pcw_posts where by_user = '${env("CAP_A")}' and status = 'open' and best_of = 3)`, 10)
  ok("   el bando copia 7 de los 9", sql(`select count(*) from team_members tm join pcw_posts p on p.team_id = tm.team_id where p.by_user = '${env("CAP_A")}'`) === "7")
  const [fuera, fueraId] = sql(
    `select pr.tag||' '||pr.id from team_members o join players pl on pl.id = o.player_id join profiles pr on pr.id = pl.user_id where o.team_id = '${env("OFI_A")}' and not exists (select 1 from team_members x join pcw_posts p on p.team_id = x.team_id where p.by_user = '${env("CAP_A")}' and x.player_id = o.player_id) order by 1 limit 1`
  ).split(" ")
  const botFuera = fuera.replace("qa199", "")

  // 2. Oferta
  await B.page.reload()
  const fila = B.page.getByRole("listitem").filter({ hasText: "QA Alfa" }).first()
  await fila.getByRole("button", { name: "Mandar oferta" }).click()
  await foto(B.page, "02-oferta")
  await B.page.getByRole("dialog").getByRole("button", { name: "Mandar oferta" }).click()
  await hasta("2. oferta mandada desde la página", `select exists (select 1 from pcw_offers where by_user = '${env("CAP_B")}' and status = 'open')`, 10)

  // 3. Elegir
  await A.page.reload()
  await A.page.getByRole("button", { name: "Elegir" }).first().click()
  await hasta("3. oferta elegida: se crea la partida", `select exists (select 1 from pcw_posts where by_user = '${env("CAP_A")}' and status = 'matched' and match_id is not null)`, 10)
  const M = sql(`select match_id from pcw_posts where by_user = '${env("CAP_A")}' and match_id is not null order by created_at desc limit 1`)
  console.log("PCW   partida", M, "queda afuera del bando:", fuera)

  // 4. Listos, uno de ellos el que quedó fuera de los 7
  const C = await cuenta(browser, fueraId, "/pcw")
  for (const x of [A, B, C]) {
    await x.page.reload()
    await x.page.getByRole("tab", { name: /Mis PCW/ }).click()
  }
  const listoC = C.page.getByRole("button", { name: "Estamos listos" }).first()
  ok("4. el que quedó fuera de los 7 la ve en Mis PCW", await listoC.waitFor({ timeout: 10000 }).then(() => true, () => false))
  await foto(C.page, "03-mis-pcw-miembro-de-afuera")
  await listoC.click()
  await hasta("   y puede marcar listos por su equipo", `select ready1_by = '${fueraId}' from match_bookings where match_id = '${M}'`, 10)
  await B.page.getByRole("button", { name: "Estamos listos" }).first().click()
  await hasta("   con los dos listos empieza el veto", `select status = 'veto' from match_bookings where match_id = '${M}'`, 10)

  // 5. Veto en la sala
  for (const x of [A, B, C]) await x.page.goto(`http://localhost:5173/pcw?sala=${M}`)
  await A.page.getByText("Veto de mapas").waitFor({ timeout: 20000 })
  const PREFIERE = ["de_dust2_ob", "de_cbble", "de_season"]
  const pool = sql(`select string_agg(name, ' ') from match_map_pool('${M}')`).split(" ")
  let porReloj = 0
  for (let i = 0; i < pool.length - 1; i++) {
    const hechos = sql(`select coalesce(string_agg(map, ' '), '') from match_vetos where match_id = '${M}'`).split(" ").filter(Boolean)
    if (hechos.length !== i) break
    const quedan = pool.filter((m) => !hechos.includes(m))
    const elige = i === 2 || i === 3
    const servibles = quedan.filter((m) => EN_SERVIDOR.includes(m))
    const mapa = elige
      ? (PREFIERE.find((m) => quedan.includes(m)) ?? servibles[0])
      : (quedan.find((m) => !EN_SERVIDOR.includes(m)) ?? servibles.find((m) => !PREFIERE.includes(m)) ?? servibles[0])
    const p = i % 2 === 0 ? A.page : B.page
    const boton = p.getByRole("button", { name: elige ? /^Elegir / : /^Banear / })
    await boton.first().waitFor({ timeout: 22000 }).catch(() => {})
    let tocado = false
    for (const b of await boton.all()) {
      const n = (await b.getAttribute("aria-label")) ?? ""
      if (norm(n.replace(/^(Elegir|Banear) /, "")) === norm(mapa)) {
        await b.click()
        tocado = true
        break
      }
    }
    if (i === 2) await foto(B.page, "04-veto")
    for (let k = 0; k < 20 && sql(`select count(*) from match_vetos where match_id = '${M}'`) === String(i); k++) await esperar(300)
    const v = sql(`select map||' '||(by_user is null) from match_vetos where match_id = '${M}' and seq = ${i + 1}`).split(" ")
    if (!tocado || v[0] !== mapa) (porReloj++, console.log("PCW   turno", i + 1, "quería", mapa, "quedó", v.join(" "), "tocado", tocado))
  }
  const serie = sql(`select array_to_string(match_series_maps('${M}'), ' ')`).split(" ")
  ok("5. veto completo desde la sala, por los dos capitanes", serie.length === 3 && porReloj === 0, serie.join(", "))

  // 6. Servidor
  await hasta("6. la fila le da el servidor sola", `select status = 'assigned' and server_id = '${env("SRV")}' from match_bookings where match_id = '${M}'`, 25)
  await hasta("   y el servidor la toma", `select taken_at is not null from match_bookings where match_id = '${M}'`, 25)
  await esperar(6000)
  const clave = sql(`select password from match_bookings where match_id = '${M}'`)
  ok("   el que quedó fuera ve Conectar en la sala", await C.page.getByText("Conectar", { exact: true }).first().isVisible())
  const token = await C.page.evaluate(() => JSON.parse(localStorage.getItem("csstv.session") ?? "{}").accessToken as string)
  const res = await C.page.request.get(`http://localhost:8787/api/v1/matches/${M}/booking`, { headers: { Authorization: `Bearer ${token}` } })
  ok("   y recibe la contraseña del servidor", JSON.stringify(await res.json()).includes(clave) && clave.length > 3)
  await foto(C.page, "05-servidor-miembro-de-afuera")

  // 7. Los mapas
  const ganan = [ALFA, BETA, ALFA]
  for (let k = 0; k < 3; k++) {
    const n = k + 1
    const pierden = ganan[k] === ALFA ? BETA : ALFA
    for (let i = 0; i < 40 && !rcon("status").includes(serie[k]); i++) await esperar(1500)
    await esperar(5000)
    rcon("sv_cheats 1", "bot_quota_mode normal", "bot_join_after_player 0", "mp_autoteambalance 0", "mp_limitteams 0", "bot_kick", "csstv_maxrounds 2", `csstv_ready_knife ${k === 0 ? 1 : 0}`)
    await esperar(3500)
    rcon(...ALFA.map((b) => `bot_add_ct ${b}`), ...BETA.map((b) => `bot_add_t ${b}`), "bot_stop 1")
    await esperar(8000)
    let l = lados()
    ok(`7.${n} ${serie[k]}: 9 conectados de QA Alfa y juegan 5`, jugando(l, ALFA).length === 5 && Object.keys(l).filter((x) => ALFA.includes(x)).length === 9, `${jugando(l, ALFA).length} de ${Object.keys(l).filter((x) => ALFA.includes(x)).length}`)
    ok(`    y 5 de QA Beta`, jugando(l, BETA).length === 5)
    if (k === 1) {
      // Entre mapas entra el que no estaba en el bando copiado.
      const sale = jugando(l, ALFA).find((x) => x !== botFuera)!
      if (l[botFuera] === "1") rcon(`sm_team ${sale} spec`, `sm_team ${botFuera} ${l[sale] === "3" ? "ct" : "t"}`)
      await esperar(1500)
      l = lados()
      ok(`    cambio entre mapas: juega ${botFuera}, que no estaba entre los 7`, jugando(l, ALFA).includes(botFuera) && jugando(l, ALFA).length === 5)
    }
    await hasta("    los dos en regla para la web", `select side_ok1 and side_ok2 and side_n1 = 5 and side_n2 = 5 from match_bookings where match_id = '${M}'`, 15)
    // Vence la espera con los dos equipos: arranca solo, sin !ready ni admin.
    sql(`update match_bookings set wait_deadline = now() - interval '1 second' where match_id = '${M}'`)
    if (k === 0) {
      for (let i = 0; i < 20 && !/cuchillo|knife/i.test(rcon("sm_csstv_status", "csstv_state")); i++) await esperar(1000)
      await esperar(4000)
      const antes = lados()
      rcon(...BETA.map((b) => `sm_slay ${b}`))
      await esperar(3000)
      for (const b of jugando(antes, ALFA)) rcon(`csstv_debug_fakecmd ${uid(b)} sm_switch`)
      await esperar(5000)
      const luego = lados()
      const uno = jugando(antes, ALFA)[0]
      ok("    cuchillo: gana QA Alfa y elige cambiar de lado", !!antes[uno] && !!luego[uno] && antes[uno] !== luego[uno], `${uno} ${antes[uno]} → ${luego[uno]}`)
    }
    await hasta("    arranca solo: en vivo", `select status = 'live' from match_bookings where match_id = '${M}'`, 45)
    await esperar(5000)
    rcon("sv_cheats 1", "bot_stop 1")
    const cuenta2 = async (cuando: string) => {
      await esperar(3500)
      const x = lados()
      const w = sql(`select side_n1||'-'||side_n2 from match_bookings where match_id = '${M}'`)
      const s = `${jugando(x, ALFA).length}-${jugando(x, BETA).length}`
      ok(`    ${cuando}: la web cuenta a cada equipo lo suyo`, w === s && s !== "0-0", `web ${w}, servidor ${s}`)
    }
    if (k === 0) {
      // Beta queda con 4: si el conteo se invierte, se nota.
      rcon(`sm_team ${BETA[0]} spec`)
      await cuenta2("primera mitad, tras el cuchillo")
      await A.page.reload()
      await esperar(3000)
      await foto(A.page, "06-en-vivo")
    }
    rcon(...pierden.map((b) => `sm_slay ${b}`))
    await esperar(15000)
    if (k === 0) await cuenta2("segunda mitad")
    for (let v = 0; v < 6 && sql(`select status from match_bookings where match_id = '${M}'`) === "live"; v++) {
      rcon(...pierden.map((b) => `sm_slay ${b}`))
      await esperar(8000)
    }
    const quiere = [["1-0", "live"], ["1-1", "live"], ["2-1", "finished"]][k]
    await hasta(`    la serie queda ${quiere[0]}`, `select score1||'-'||score2 = '${quiere[0]}' and status = '${quiere[1]}' from matches where id = '${M}'`, 25)
    await A.page.goto(`http://localhost:5173/match/${M}`)
    await esperar(3500)
    // Solo las tarjetas: la lista de demos dice "Mapa 1 · de_dust2 · sin demo".
    const tarjetas = await A.page.getByText(/^Mapa \d · [^·]+$/).count()
    ok("    la página de la serie muestra 3 mapas", tarjetas === 3, String(tarjetas))
    await foto(A.page, `07-serie-tras-mapa-${n}`)
  }

  // 8. Cierre
  await hasta("8. la reserva se cierra y libera el servidor", `select status = 'finished' and end_reason = 'series_end' from match_bookings where match_id = '${M}'`, 20)
  ok("   gana QA Alfa", sql(`select t.name from matches m join teams t on t.id = m.winner where m.id = '${M}'`) === "QA Alfa")
  ok("   3 juegos vinculados con sus estadísticas", sql(`select count(*) from matches g where g.parent_match_id = '${M}' and exists (select 1 from match_player_stats s where s.match_id = g.id)`) === "3")
  ok("   sin sanciones ni cambio de ELO", sql(`select (select count(*) from pcw_bans where match_id = '${M}')||'-'||(select count(*) from match_player_stats s join matches g on g.id = s.match_id where g.parent_match_id = '${M}' and s.elo_after is distinct from s.elo_before)`) === "0-0")
  await C.page.goto("http://localhost:5173/pcw")
  await C.page.getByRole("tab", { name: /Mis PCW/ }).click()
  await esperar(2500)
  await foto(C.page, "08-mis-pcw-al-final")
  await A.page.setViewportSize({ width: 390, height: 844 })
  await esperar(800)
  await foto(A.page, "09-serie-celular")
  const fallos = [...A.problemas, ...B.problemas, ...C.problemas]
  ok("9. sin errores en las páginas de las tres cuentas", fallos.length === 0, [...new Set(fallos.map((f) => f.detalle.slice(0, 120)))].slice(0, 5).join(" | "))
  console.log(`PCW == ${bien} bien, ${mal} fallas`)
  expect(mal).toBe(0)
})
