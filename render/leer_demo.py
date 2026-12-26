"""Lee una demo de CS:S v34 (demo protocolo 3, red protocolo 7) y saca las kills y las rondas con su tick.

Uso:
  python leer_demo.py <demo.dem>                 kills por ronda
  python leer_demo.py <demo.dem> --clips         registros que serían clip (3+ kills en la ronda)
  python leer_demo.py <demo.dem> --json          todo en JSON (para render_clip.py)

Solo usa la biblioteca estándar. Decodifica la lista de eventos, los eventos y la tabla userinfo;
el resto de los mensajes de red se salta por su largo. Formato tomado del SDK episode1 de AlliedModders
(demoformat.h) y de UntitledParser (HL2 old engine, el mismo protocolo de red 7).

Hay dos ticks por cosa:
  - "tick": el del .dem, contado desde que empezó la grabación (el que usa demo_gototick).
  - "server_tick": el del servidor (net_Tick), para comparar con lo que manda el plugin.
"""
import json
import struct
import sys

# Mensajes de red del motor viejo (OeMessageList).
NET_NOP, NET_DISCONNECT, NET_FILE, NET_TICK, NET_STRINGCMD, NET_SETCONVAR, NET_SIGNONSTATE = range(7)
(SVC_PRINT, SVC_SERVERINFO, SVC_SENDTABLE, SVC_CLASSINFO, SVC_SETPAUSE, SVC_CREATESTRINGTABLE,
 SVC_UPDATESTRINGTABLE, SVC_VOICEINIT, SVC_VOICEDATA, SVC_HLTV, SVC_SOUNDS, SVC_SETVIEW, SVC_FIXANGLE,
 SVC_CROSSHAIRANGLE, SVC_BSPDECAL, SVC_TERRAINMOD, SVC_USERMESSAGE, SVC_ENTITYMESSAGE, SVC_GAMEEVENT,
 SVC_PACKETENTITIES, SVC_TEMPENTITIES, SVC_PREFETCH, SVC_MENU, SVC_GAMEEVENTLIST, SVC_GETCVARVALUE) = range(7, 32)

# Comandos del .dem.
DEM_SIGNON, DEM_PACKET, DEM_SYNCTICK, DEM_CONSOLECMD, DEM_USERCMD, DEM_DATATABLES, DEM_STOP = range(1, 8)
CMDINFO_BYTES = 76  # flags + 6 vectores de 3 floats


class Bits:
    """Lector de bits LSB primero, como el bf_read del motor."""

    def __init__(self, data, start=0, end=None):
        self.data, self.pos = data, start
        self.end = len(data) * 8 if end is None else end

    def left(self):
        return self.end - self.pos

    def read(self, n):
        if n == 0:
            return 0
        if self.pos + n > self.end:
            raise EOFError(f"se pidieron {n} bits y quedan {self.left()}")
        b = self.pos >> 3
        chunk = int.from_bytes(self.data[b:b + ((self.pos & 7) + n + 7) // 8], "little")
        self.pos += n
        return (chunk >> ((self.pos - n) & 7)) & ((1 << n) - 1)

    def skip(self, n):
        if self.pos + n > self.end:
            raise EOFError(f"se pidieron saltar {n} bits y quedan {self.left()}")
        self.pos += n

    def bit(self):
        return self.read(1) == 1

    def bytes(self, n):
        """n bytes seguidos (sin alinear), en el orden en que están."""
        return self.read(n * 8).to_bytes(n, "little") if n else b""

    def sint(self, n):
        v = self.read(n)
        return v - (1 << n) if v & (1 << (n - 1)) else v

    def float(self):
        return struct.unpack("<f", self.read(32).to_bytes(4, "little"))[0]

    def string(self, limit=4096):
        out = bytearray()
        while len(out) < limit:
            c = self.read(8)
            if c == 0:
                break
            out.append(c)
        return out.decode("utf-8", "replace")

    def coord(self):
        # bitcoord: entero de 14 bits y fracción de 5, con signo.
        has_int, has_frac = self.bit(), self.bit()
        if has_int or has_frac:
            self.read(1)
            if has_int:
                self.read(14)
            if has_frac:
                self.read(5)

    def vector_coord(self):
        flags = [self.bit(), self.bit(), self.bit()]
        for f in flags:
            if f:
                self.coord()


def highest_bit(v):
    return max(v.bit_length() - 1, 0)


class Demo:
    def __init__(self, path):
        self.raw = open(path, "rb").read()
        h = struct.unpack_from("<8sii260s260s260s260sfiii", self.raw, 0)
        if h[0].rstrip(b"\0") != b"HL2DEMO":
            raise SystemExit("no es una demo de Source")
        self.header = {
            "demo_protocol": h[1], "net_protocol": h[2],
            "server": h[3].split(b"\0")[0].decode("utf-8", "replace"),
            "client": h[4].split(b"\0")[0].decode("utf-8", "replace"),
            "map": h[5].split(b"\0")[0].decode("utf-8", "replace"),
            "playback_time": round(h[7], 2), "playback_ticks": h[8], "playback_frames": h[9],
        }
        if h[1] != 3 or h[2] != 7:
            print(f"aviso: protocolo {h[1]}/{h[2]}, este lector es para 3/7", file=sys.stderr)
        self.tick_interval = None
        self.event_desc = {}  # id -> (nombre, [(clave, tipo)])
        self.tables = []  # [{"name", "max", "fixed", "bits", "entries": [[nombre, datos]]}]
        self.players = {}  # userid -> {"name", "steamid", "bot"}
        self.names = {}  # steamid -> [(tick, nombre)], para saber cómo se llamaba en cada momento
        self.slots = {}  # steamid -> [(tick, índice de entidad)], el número que acepta spec_player
        self.events = []
        # La voz de los jugadores (svc_VoiceData): [(tick, cliente, datos)], con cliente el índice de entidad - 1. Con
        # ClientMod son cuadros Opus aunque svc_VoiceInit diga otro códec (voces.py, 2026-11-14).
        self.voice = []
        self.voice_codec = None
        self.server_tick = 0
        self.errors = []

    # ---- tablas de strings (solo importa userinfo) ----

    def table_update(self, t, br, count, tick=0):
        history, idx = [], -1
        for _ in range(count):
            idx += 1
            if not br.bit():
                idx = br.read(highest_bit(t["max"]))
            name = ""
            if br.bit():
                if br.bit():
                    h, n = br.read(5), br.read(5)
                    name = history[h][:n] + br.string()
                else:
                    name = br.string()
            data = None
            if br.bit():
                nbits = t["bits"] if t["fixed"] else br.read(12) * 8  # MAX_USERDATA_BITS es 12 en este motor
                start = br.pos
                br.skip(nbits)
                data = (start, nbits)
            if idx < len(t["entries"]):
                if name:
                    t["entries"][idx][0] = name
                if data:
                    t["entries"][idx][1] = data
            else:
                t["entries"].append([name, data])
            if t["name"] == "userinfo" and data:
                self.userinfo(br.data, data, tick, idx)
            if len(history) == 32:
                history.pop(0)
            history.append(name)

    def safe_update(self, t, br, count, tick):
        # Una tabla que no se entiende (instancebaseline, por ejemplo) no corta el resto del paquete.
        try:
            self.table_update(t, br, count, tick)
        except (EOFError, IndexError) as e:
            self.errors.append(f"tick {tick}: tabla {t['name']}: {e}")

    def userinfo(self, buf, data, tick=0, slot=None):
        start, nbits = data
        if nbits < 8 * 132:  # player_info_t
            return
        b = Bits(buf, start, start + nbits)
        raw = bytes(b.read(8) for _ in range(nbits // 8))
        name = raw[0:32].split(b"\0")[0].decode("utf-8", "replace")
        userid = struct.unpack_from("<i", raw, 32)[0]
        guid = raw[36:69].split(b"\0")[0].decode("ascii", "replace")
        fake, hltv = raw[108] != 0, raw[109] != 0
        if hltv or guid == "STEAM_ID_PENDING":  # el que se está conectando: llega otra vez con su SteamID
            return
        sid = guid if not fake else f"BOT:{name}"
        self.players[userid] = {"name": name, "steamid": sid, "bot": fake}
        hist = self.names.setdefault(sid, [])
        if not hist or hist[-1][1] != name:
            hist.append((tick, name))
        # La entrada de la tabla userinfo es el lugar del jugador en el servidor: su entidad es ese número + 1.
        if slot is not None:
            sl = self.slots.setdefault(sid, [])
            if not sl or sl[-1][1] != slot + 1:
                sl.append((tick, slot + 1))

    def name_at(self, steamid, tick):
        """Cómo se llamaba el jugador con ese SteamID (STEAM_X:Y:Z o BOT:nombre) en ese tick de la demo."""
        return self._at(self.names, steamid, tick)

    def slot_at(self, steamid, tick):
        """El índice de entidad del jugador en ese tick (cambia si se reconecta en otro lugar)."""
        return self._at(self.slots, steamid, tick)

    @staticmethod
    def _at(table, steamid, tick):
        hist = table.get(steamid)
        if not hist:
            return None
        value = hist[0][1]
        for t, v in hist:
            if t > tick:
                break
            value = v
        return value

    # ---- mensajes de red ----

    def messages(self, buf, tick):
        br = Bits(buf)
        while br.left() >= 5:
            t = br.read(5)
            if t == NET_NOP:
                continue
            elif t == NET_DISCONNECT or t == NET_STRINGCMD or t == SVC_PRINT:
                br.string(1 << 16)
            elif t == NET_FILE:
                br.read(32); br.string(); br.read(1)
            elif t == NET_TICK:
                self.server_tick = br.read(32)
            elif t == NET_SETCONVAR:
                for _ in range(br.read(8)):
                    br.string(); br.string()
            elif t == NET_SIGNONSTATE:
                br.read(8); br.read(32)
            elif t == SVC_SERVERINFO:
                br.read(16); br.read(32); br.read(1); br.read(1); br.read(32); br.read(16); br.read(32)
                br.read(8); br.read(8)
                self.tick_interval = br.float()
                br.read(8)
                for _ in range(4):
                    br.string()
            elif t == SVC_SENDTABLE:
                br.read(1)
                br.skip(br.read(16))
            elif t == SVC_CLASSINFO:
                n = br.read(16)
                if not br.bit():
                    for _ in range(n):
                        br.read(highest_bit(n) + 1); br.string(); br.string()
            elif t == SVC_SETPAUSE:
                br.read(1)
            elif t == SVC_CREATESTRINGTABLE:
                name = br.string()
                mx = br.read(16)
                count = br.read(highest_bit(mx) + 1)
                length = br.read(20)
                fixed = br.bit()
                size, bits = (br.read(12), br.read(4)) if fixed else (0, 0)
                tb = {"name": name, "max": mx, "fixed": fixed, "bits": bits, "entries": []}
                self.tables.append(tb)
                end = br.pos + length
                self.safe_update(tb, Bits(br.data, br.pos, end), count, tick)
                br.pos = end
            elif t == SVC_UPDATESTRINGTABLE:
                tb = self.tables[br.read(5)]
                count = br.read(16) if br.bit() else 1
                # En este protocolo el largo de una actualización va en 16 bits (en el svc_CreateStringTable son 20).
                # Con 20 se perdía el resto del paquete: los que entraban o se reconectaban durante la partida
                # quedaban sin nombre ni lugar, y la cámara seguía a otro (mix de flow en de_cbble, 2026-10-29).
                length = br.read(16)
                end = br.pos + length
                self.safe_update(tb, Bits(br.data, br.pos, end), count, tick)
                br.pos = end
            elif t == SVC_VOICEINIT:
                self.voice_codec = br.string(); br.read(8)
            elif t == SVC_VOICEDATA:
                client = br.read(8)  # en este motor no hay byte de proximidad
                n = br.read(16)
                if n % 8 == 0:
                    self.voice.append((tick, client, br.bytes(n // 8)))
                else:
                    br.skip(n)
            elif t == SVC_SOUNDS:
                reliable = br.bit()
                if not reliable:
                    br.read(8)
                br.skip(br.read(8 if reliable else 16))
            elif t == SVC_SETVIEW:
                br.read(11)
            elif t == SVC_FIXANGLE:
                br.read(1); br.read(48)
            elif t == SVC_CROSSHAIRANGLE:
                br.read(48)
            elif t == SVC_BSPDECAL:
                br.vector_coord()
                br.read(9)
                if br.bit():
                    br.read(11); br.read(11)
                br.read(1)
            elif t == SVC_USERMESSAGE:
                br.read(8)
                br.skip(br.read(11))
            elif t == SVC_ENTITYMESSAGE:
                br.read(11); br.read(9)
                br.skip(br.read(11))
            elif t == SVC_GAMEEVENT:
                length = br.read(11)
                end = br.pos + length
                self.game_event(Bits(br.data, br.pos, end), tick)
                br.pos = end
            elif t == SVC_PACKETENTITIES:
                br.read(11)
                if br.bit():
                    br.read(32)
                br.read(1); br.read(11)
                length = br.read(20)
                br.read(1)
                br.skip(length)
            elif t == SVC_TEMPENTITIES:
                br.read(8)
                br.skip(br.read(17))
            elif t == SVC_PREFETCH:
                br.read(13)
            elif t == SVC_MENU:
                br.read(16)
                br.skip(br.read(16))
            elif t == SVC_GAMEEVENTLIST:
                n = br.read(9)
                length = br.read(20)
                end = br.pos + length
                for _ in range(n):
                    eid, name, keys = br.read(9), br.string(), []
                    while (kt := br.read(3)) != 0:
                        keys.append((br.string(), kt))
                    self.event_desc[eid] = (name, keys)
                br.pos = end
            else:
                raise ValueError(f"mensaje {t} sin soporte en el tick {tick}")

    def game_event(self, br, tick):
        eid = br.read(9)
        if eid not in self.event_desc:
            return
        name, keys = self.event_desc[eid]
        if name not in ("player_death", "round_start", "round_end", "round_freeze_end", "player_team"):
            return
        ev = {"event": name, "tick": tick, "server_tick": self.server_tick, "players": None}
        for key, kt in keys:
            if kt == 1:
                ev[key] = br.string()
            elif kt == 2:
                ev[key] = round(br.float(), 3)
            elif kt == 3:
                ev[key] = br.sint(32)
            elif kt == 4:
                ev[key] = br.sint(16)
            elif kt == 5:
                ev[key] = br.read(8)
            elif kt == 6:
                ev[key] = br.bit()
            elif kt == 7:
                ev[key] = br.read(64)
        if name == "player_death":
            # Los nombres y SteamID de ese momento (un jugador puede cambiarse el nombre durante la partida).
            ev["players"] = {u: dict(player(self, u)) for u in (ev.get("attacker", 0), ev.get("userid", 0))}
        self.events.append(ev)

    # ---- archivo ----

    def parse(self):
        off, raw = 1072, self.raw
        while off < len(raw):
            cmd = raw[off]
            tick = struct.unpack_from("<i", raw, off + 1)[0]
            off += 5
            if cmd in (DEM_SIGNON, DEM_PACKET):
                off += CMDINFO_BYTES + 8
                n = struct.unpack_from("<i", raw, off)[0]
                off += 4
                try:
                    # Los ticks de los signon no son de la grabación (en la demo de flow del 2026-10-29, 234850 en una
                    # de 232332 ticks): lo que traen es el estado del principio.
                    self.messages(raw[off:off + n], 0 if cmd == DEM_SIGNON else tick)
                except (EOFError, ValueError, IndexError) as e:
                    self.errors.append(f"tick {tick}: {e}")
                off += n
            elif cmd == DEM_SYNCTICK:
                pass
            elif cmd in (DEM_CONSOLECMD, DEM_DATATABLES):
                off += 4 + struct.unpack_from("<i", raw, off)[0]
            elif cmd == DEM_USERCMD:
                off += 8 + struct.unpack_from("<i", raw, off + 4)[0]
            elif cmd == DEM_STOP:
                break
            else:
                self.errors.append(f"comando {cmd} desconocido en el byte {off - 5}; se corta la lectura")
                break
        # En algunas demos el svc_ServerInfo no se lee bien (la del primer mix con la 2.5.0 dio 7e-11): se usa la
        # cabecera, que tiene los ticks y los segundos de la grabación.
        if not self.tick_interval or not 0.0009 < self.tick_interval < 0.11:
            h = self.header
            self.tick_interval = h["playback_time"] / h["playback_ticks"] if h["playback_ticks"] else None
        return self


def player(d, userid):
    p = d.players.get(userid)
    return p or {"name": f"userid {userid}", "steamid": None, "bot": False}


def rounds(d):
    """Agrupa las kills por ronda: una ronda empieza en round_start y se cuenta solo si terminó (round_end).
    La demo arranca con la primera ronda en curso (sin su round_start): esa ronda va desde el tick 0.
    Las kills entre un round_end y el round_start siguiente no cuentan, como en las stats del plugin.
    Los números de ronda incluyen las que reinicia el plugin al empezar: no son los de match_clips."""
    out, cur = [], {"start_tick": 0, "freeze_end_tick": None, "kills": [], "end": None}
    for ev in d.events:
        if ev["event"] == "round_start":
            cur = {"start_tick": ev["tick"], "freeze_end_tick": None, "kills": [], "end": None}
        elif cur is None:
            continue
        elif ev["event"] == "round_freeze_end":
            cur["freeze_end_tick"] = ev["tick"]
        elif ev["event"] == "player_death":
            snap = ev.get("players") or {}
            a = snap.get(ev.get("attacker", 0)) or player(d, ev.get("attacker", 0))
            v = snap.get(ev["userid"]) or player(d, ev["userid"])
            cur["kills"].append({
                "tick": ev["tick"], "server_tick": ev["server_tick"], "attacker": a["name"], "attacker_steamid": a["steamid"],
                "victim": v["name"], "victim_steamid": v["steamid"], "weapon": ev.get("weapon"), "headshot": ev.get("headshot"),
                "suicide": ev.get("attacker", 0) in (0, ev["userid"]),
            })
        elif ev["event"] == "round_end":
            cur["end"] = {"tick": ev["tick"], "winner": ev.get("winner"), "reason": ev.get("reason"), "message": ev.get("message")}
            out.append(cur)
            cur = None
    for i, r in enumerate(out, 1):
        r["n"] = i
    return out


def alive_at(d, tick):
    """Los SteamID vivos en ese tick: los que estaban en T o CT al empezar la ronda, menos los que murieron antes."""
    return _round_at(d, tick)[1]


def in_round_at(d, tick):
    """Los SteamID que jugaban la ronda en ese tick, vivos o muertos: en T o CT al empezar la ronda y sin cambiar de
    equipo ni desconectarse después. Son los que pueden servir de ancla muerta a la cámara (render_clip.spec_target)."""
    return _round_at(d, tick)[0]


# Hasta cuándo aparece en la ronda el que entra a un equipo con ella empezada: mp_freezetime (15 en live.cfg) + 20 s del juego.
JOIN_SECONDS = 35


def _spawned(d, i, start):
    """Si el que entra a T o CT desde fuera de los equipos en d.events[i] apareció en la ronda que empezó en start.

    Una pausa alarga el congelamiento y la demo no trae su fin: pasados los JOIN_SECONDS, apareció si mató o murió
    antes de la ronda siguiente (srv3-20261223T171237-ba45: "tam" entró a los 43 s y la jugó).
    shortcut: con pausa, el que entra tarde y ni mata ni muere cuenta como muerto; para verlo hay que leer
    m_bFreezePeriod de las entidades de la demo, si vuelve a salir un clip con la cámara en otro."""
    join = d.events[i]
    if join.get("disconnect") or join["team"] not in (2, 3) or join.get("oldteam") in (2, 3):
        return False
    if (join["tick"] - start) * d.tick_interval <= JOIN_SECONDS:
        return True
    for ev in d.events[i + 1:]:
        if ev["event"] == "round_start" or (ev["event"] == "player_team" and ev["userid"] == join["userid"]):
            return False
        if ev["event"] == "player_death" and join["userid"] in (ev["userid"], ev.get("attacker")):
            return True
    return False


def _round_at(d, tick):
    """(los que juegan la ronda, los vivos) en ese tick.

    La demo empieza en el vivo, así que los equipos de la primera mitad salen del "oldteam" del primer cambio de
    equipo de cada jugador. La primera ronda no tiene round_start: empieza en el tick 0."""
    team = {}
    for ev in d.events:
        if ev["event"] == "player_team" and ev["userid"] not in team and ev.get("oldteam") in (2, 3):
            team[ev["userid"]] = ev["oldteam"]
    start = 0
    for ev in d.events:
        if ev["tick"] > tick:
            break
        if ev["event"] == "round_start":
            start = ev["tick"]
    for ev in d.events:
        if ev["tick"] > start:
            break
        if ev["event"] == "player_team":
            if ev.get("disconnect"):
                team.pop(ev["userid"], None)
            else:
                team[ev["userid"]] = ev["team"]
    # El que nunca cambió de equipo en la demo no tiene equipo conocido: una partida cortada antes del medio tiempo
    # (srv3-20261112T164548-42dd, 2026-11-12: "lephyxzz漏斗" no aparecía vivo en ninguna ronda, y en la ronda 1 había
    # 3 vivos de 10). Juega si mató o murió alguna vez en la demo (un espectador nunca lo hace). Al que tiene algún
    # player_team lo sigue resolviendo lo de arriba.
    with_team_ev = {ev["userid"] for ev in d.events if ev["event"] == "player_team"}
    for ev in d.events:
        if ev["event"] == "player_death":
            for u in (ev["userid"], ev.get("attacker", 0)):
                if u and u not in with_team_ev:
                    team[u] = 2  # el número da igual: solo importa que juega
    playing = {u for u, t in team.items() if t in (2, 3)}
    alive = set(playing)
    for i, ev in enumerate(d.events):
        if ev["tick"] >= tick:
            break
        if ev["tick"] >= start and ev["event"] == "player_death":
            alive.discard(ev["userid"])
        elif ev["tick"] > start and ev["event"] == "player_team":
            # El que entra desde fuera de T y CT al principio (se reconectó) aparece y la juega: sin contarlo, spec_next
            # dejaba la cámara en él (srv1-20261226T025033-ffba, 2026-12-26).
            if _spawned(d, i, start):
                alive.add(ev["userid"])
                playing.add(ev["userid"])
            else:
                alive.discard(ev["userid"])  # el que cambia de equipo durante la ronda queda muerto
                playing.discard(ev["userid"])  # y deja de jugarla (o se desconectó)
    sids = lambda us: {player(d, u)["steamid"] for u in us if player(d, u)["steamid"]}  # noqa: E731
    return sids(playing), sids(alive)


def clips(rs):
    """Registros con 3+ kills de un jugador en la ronda, en el formato del plugin (sin clutch: el lector no sigue los vivos)."""
    out = []
    for r in rs:
        by = {}
        for k in r["kills"]:
            if not k["suicide"]:
                by.setdefault((k["attacker_steamid"], k["attacker"]), []).append(k)
        for (sid, name), ks in by.items():
            if len(ks) >= 3:
                out.append({"round": r["n"], "steamid": sid, "name": name, "kills": len(ks),
                            "kill_ticks": [k["tick"] for k in ks[:5]], "kill_server_ticks": [k["server_tick"] for k in ks[:5]],
                            "weapons": [k["weapon"] for k in ks]})
    return out


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    d = Demo(sys.argv[1]).parse()
    rs = rounds(d)
    tickrate = round(1 / d.tick_interval) if d.tick_interval else None
    if "--json" in sys.argv:
        json.dump({"header": d.header, "tickrate": tickrate, "players": d.players, "names": d.names, "rounds": rs,
                   "clips": clips(rs), "errors": d.errors}, sys.stdout, ensure_ascii=False, indent=1)
        return
    h = d.header
    print(f"{h['map']} | {h['server']} | {h['playback_time']} s, {h['playback_ticks']} ticks | tickrate {tickrate}")
    print(f"jugadores: {len(d.players)} | rondas terminadas: {len(rs)} | kills: {sum(len(r['kills']) for r in rs)}")
    if "--clips" in sys.argv:
        for c in clips(rs):
            print(f"  ronda {c['round']:>2}  {c['kills']}k  {c['name']:<24} ticks {c['kill_ticks']}  {', '.join(c['weapons'])}")
    else:
        for r in rs:
            e = r["end"]
            print(f"ronda {r['n']} (ticks {r['start_tick']}-{e['tick']}, gana {e['winner']}, {e['message']})")
            for k in r["kills"]:
                hs = " HS" if k["headshot"] else ""
                print(f"   {k['tick']:>7} (srv {k['server_tick']})  {k['attacker']} -> {k['victim']}  {k['weapon']}{hs}")
    for e in d.errors[:10]:
        print("error:", e, file=sys.stderr)
    if len(d.errors) > 10:
        print(f"... y {len(d.errors) - 10} errores más", file=sys.stderr)


if __name__ == "__main__":
    main()
