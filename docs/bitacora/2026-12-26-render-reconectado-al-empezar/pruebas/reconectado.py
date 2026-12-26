"""Quién está vivo cuando alguien entra a un equipo con la ronda empezada, con eventos armados a mano (sin demo).

Uso:  python reconectado.py
"""
import os
import sys
from types import SimpleNamespace

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), *[".."] * 4, "render"))
import leer_demo  # noqa: E402
import render_clip  # noqa: E402

NAMES = {1: "ancla", 2: "reconectado", 3: "キラー nachyz", 4: "rival"}  # el lugar es el mismo número


def team(tick, u, old, new, disconnect=False):
    return {"event": "player_team", "tick": tick, "userid": u, "oldteam": old, "team": new, "disconnect": disconnect}


def demo(*extra):
    events = [team(10, u, 0, t) for u, t in ((1, 2), (3, 3), (4, 2))] + [{"event": "round_start", "tick": 1000}, *extra]
    return SimpleNamespace(
        events=sorted(events, key=lambda e: e["tick"]), tick_interval=0.01,
        players={u: {"name": n, "steamid": f"S{u}", "bot": False} for u, n in NAMES.items()},
        name_at=lambda sid, t: NAMES[int(sid[1:])], slot_at=lambda sid, t: int(sid[1:]))


def death(tick, u):
    return {"event": "player_death", "tick": tick, "userid": u, "attacker": 4}


def vivos(d, tick=9000):
    return leer_demo.alive_at(d, tick)


BASE = {"S1", "S3", "S4"}
entra = team(1565, 2, 0, 3)
assert vivos(demo()) == BASE
assert vivos(demo(entra)) == BASE | {"S2"}, "el que se reconecta al principio está vivo"
assert vivos(demo(entra), 1500) == BASE, "antes de entrar no está"
assert vivos(demo(team(1565, 2, 1, 3))) == BASE | {"S2"}, "desde espectador, igual"
assert vivos(demo(entra, death(5000, 2))) == BASE, "si muere, deja de estar vivo"
assert "S2" in leer_demo.in_round_at(demo(entra, death(5000, 2)), 9000), "y sigue sirviendo de ancla muerta"
assert vivos(demo(entra, team(3000, 2, 3, 0, True))) == BASE, "si se va, no está"
assert vivos(demo(team(4500, 2, 0, 3))) == BASE | {"S2"}, "35 s justos: aparece"
tarde = team(4501, 2, 0, 3)
assert vivos(demo(tarde)) == BASE, "después de los 35 s no aparece"
assert vivos(demo(tarde, death(9500, 2))) == BASE | {"S2"}, "con una pausa sí: muere más tarde en la misma ronda"
assert vivos(demo(tarde, {"event": "round_start", "tick": 9200}, death(9500, 2))) == BASE, "morir en la siguiente no cuenta"
assert vivos(demo(team(1565, 1, 2, 3))) == {"S3", "S4"}, "de T a CT con la ronda empezada queda muerto"
assert vivos(demo(entra, {"event": "round_start", "tick": 8000})) == BASE | {"S2"}, "la ronda siguiente la juega"
# Un paso desde el reconectado, no uno desde "ancla" (que dejaba la cámara en el reconectado).
assert render_clip.spec_target(demo(entra), "S3", 9000) == ['spec_player "reconectado"', "spec_next"]
print("OK")
