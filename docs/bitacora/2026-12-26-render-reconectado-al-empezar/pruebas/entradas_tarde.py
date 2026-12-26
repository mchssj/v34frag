"""Los que entran a T o CT con la ronda empezada, en demos reales: a los cuántos segundos, si mataron o murieron en
esa ronda (o sea, si aparecieron) y si leer_demo.alive_at los ve vivos justo antes. Termina en 1 si falta alguno.

Uso:  python entradas_tarde.py <demo.dem> [<demo.dem> ...]
"""
import os
import sys
from concurrent.futures import ProcessPoolExecutor

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), *[".."] * 4, "render"))
import leer_demo  # noqa: E402


def entradas(path):
    d = leer_demo.Demo(path).parse()
    out, start, en_ronda = [], 0, True
    for i, ev in enumerate(d.events):
        if ev["event"] == "round_start":
            start, en_ronda = ev["tick"], True
        elif ev["event"] == "round_end":
            en_ronda = False
        if (ev["event"] != "player_team" or not en_ronda or ev.get("disconnect") or ev["team"] not in (2, 3)
                or ev.get("oldteam") in (2, 3)):
            continue
        prueba = None  # el tick de su primera kill o de su muerte en la ronda
        for e in d.events[i + 1:]:
            if e["event"] in ("round_start", "round_end") or (e["event"] == "player_team" and e["userid"] == ev["userid"]):
                break
            if e["event"] == "player_death" and ev["userid"] in (e["userid"], e.get("attacker")):
                prueba = e["tick"]
                break
        p = leer_demo.player(d, ev["userid"])
        visto = p["steamid"] in leer_demo.alive_at(d, prueba or ev["tick"] + 1)
        out.append(((ev["tick"] - start) * d.tick_interval, prueba is not None, visto, ev["tick"], p["name"]))
    return os.path.basename(path), out


if __name__ == "__main__":
    mal = 0
    with ProcessPoolExecutor(max_workers=4) as ex:
        for nombre, filas in ex.map(entradas, sys.argv[1:]):
            for s, jugo, visto, tick, quien in filas:
                mal += jugo and not visto
                print(f"{nombre}  {s:5.1f} s  tick {tick}  {ascii(quien)}  {'mata o muere' if jugo else 'sin kills ni muerte'}, "
                      f"{'vivo' if visto else 'muerto'}" + ("  <-- MAL" if jugo and not visto else ""))
    print("MAL" if mal else "OK")
    sys.exit(1 if mal else 0)
