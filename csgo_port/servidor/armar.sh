#!/usr/bin/env bash
# Arma la carpeta csgo/ de un servidor de CS:GO de CMLeague: baja Metamod y SourceMod oficiales (las versiones probadas)
# y les pone encima lo nuestro (plugins, extensiones, gamedata de PTaH y cfg). Reemplaza al árbol que antes iba en el repo.
#
# Uso (Git Bash o Linux):  csgo_port/servidor/armar.sh <carpeta csgo del servidor> [windows|linux]
# Con ARCHIVOS=<carpeta>, toma de ahí los .zip o .tar.gz que ya estén (con su nombre original) en vez de bajarlos.
# Después se completa lo propio de cada servidor (ver servidor/README.md).
set -euo pipefail

DEST=${1:?Uso: armar.sh <carpeta csgo del servidor> [windows|linux]}
SO=${2:-windows}
AQUI=$(cd "$(dirname "$0")" && pwd)
PORT=$(cd "$AQUI/.." && pwd)

case "$SO" in
  windows) MM="https://mms.alliedmods.net/mmsdrop/1.11/mmsource-1.11.0-git1163-windows.zip"
           SM="https://sm.alliedmods.net/smdrop/1.12/sourcemod-1.12.0-git7264-windows.zip" ;;
  linux)   MM="https://mms.alliedmods.net/mmsdrop/1.11/mmsource-1.11.0-git1156-linux.tar.gz"
           SM="https://sm.alliedmods.net/smdrop/1.12/sourcemod-1.12.0-git7264-linux.tar.gz" ;;
  *) echo "SO: windows o linux" >&2; exit 1 ;;
esac

mkdir -p "$DEST"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

bajar() {  # bajar <url>: lo baja (o lo toma de $ARCHIVOS si ya está ahí) y lo descomprime en $DEST
  local f="$TMP/$(basename "$1")"
  # ARCHIVOS: carpeta con los paquetes ya bajados a mano (por ejemplo, si el antivirus bloquea la descarga).
  if [ -n "${ARCHIVOS:-}" ] && [ -f "$ARCHIVOS/$(basename "$1")" ]; then cp "$ARCHIVOS/$(basename "$1")" "$f"
  else curl -fsSL -o "$f" "$1"; fi
  case "$f" in
    *.zip) unzip -qo "$f" -d "$DEST" ;;
    *.tar.gz) tar -xzf "$f" -C "$DEST" ;;
  esac
}
bajar "$MM"
bajar "$SM"
[ -f "$DEST/addons/metamod.vdf" ] || printf '"Plugin"\n{\n\t"file"\t"addons/metamod/bin/server"\n}\n' > "$DEST/addons/metamod.vdf"

SMD="$DEST/addons/sourcemod"
# Nuestros plugins. El Bridge del anticheat va en disabled/ hasta que estén el 181 y el agente 0.7.3 (README).
cp "$PORT"/plugins/*.smx "$SMD/plugins/"
mkdir -p "$SMD/plugins/disabled"
mv -f "$SMD/plugins/cml_anticheat_bridge.smx" "$SMD/plugins/disabled/"

# Extensiones: System2, Socket y PTaH. Las de Linux no van en el repo (no se probó Linux): se bajan de sus releases.
if [ "$SO" = windows ]; then
  cp "$PORT"/extensions/windows/*.dll "$SMD/extensions/"
else
  echo "Linux: copiar a $SMD/extensions/ los .so de System2 3.3.2, Socket 3.0.2 y PTaH 1.1.4 (y data/system2/ de System2)" >&2
fi
cp "$PORT/extensions/gamedata/PTaH.games.txt" "$SMD/gamedata/"

# Sin esto SourceMod no deja dar otros cuchillos (cml_skins).
sed -i 's/"FollowCSGOServerGuidelines"[[:space:]]*"yes"/"FollowCSGOServerGuidelines"\t"no"/' "$SMD/configs/core.cfg"
grep -q '"FollowCSGOServerGuidelines"[[:space:]]*"no"' "$SMD/configs/core.cfg" || { echo "No se pudo cambiar FollowCSGOServerGuidelines" >&2; exit 1; }

# Nuestros cfg (server.cfg es una plantilla: no pisa uno que ya exista).
mkdir -p "$DEST/cfg"
for f in $(cd "$AQUI/csgo/cfg" && find . -type f); do
  [ "$f" = ./server.cfg ] && [ -f "$DEST/cfg/server.cfg" ] && continue
  mkdir -p "$DEST/cfg/$(dirname "$f")"
  cp "$AQUI/csgo/cfg/$f" "$DEST/cfg/$f"
done

echo "Listo: $DEST. Falta lo propio del servidor (servidor/README.md)."
