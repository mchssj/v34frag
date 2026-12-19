/**
 * El 2 vs 2 de CS:GO en modo Wingman (2.14.0, bitácora 2026-12-19-csgo-wingman).
 *
 * Inferno, Overpass, Vertigo y Cobblestone traen una versión reducida que el mapa activa al cargar, y solo con
 * game_type 0 y game_mode 2. Antes de cargar el mapa de una sala de 2 por equipo se pone ese modo, y para lo demás el
 * competitivo (1). Si la sala toca en el mapa que ya está, pero cargado en el otro modo, se recarga.
 *
 * El 2 vs 2 va a 16 rondas y sin prórroga: 8-8 es empate (Daniel, 2026-12-19). Fuera de CS:GO no hace nada.
 */

#define GAMEMODE_COMPETITIVE 1
#define GAMEMODE_WINGMAN 2

ConVar g_cvWmRounds;
ConVar g_cvWmOvertime;
ConVar g_cvWmGgDiff;

int g_iMapMode;          // game_mode con el que se cargó el mapa actual
bool g_bWmReloaded;      // ya se recargó este mapa por el modo: no se insiste, para no quedar recargando
bool g_bMatchWingman;    // la partida en curso es un 2 vs 2 (queda fijo al empezar)

void Wm_OnPluginStart()
{
	g_cvWmRounds   = CreateConVar("csstv_2v2_maxrounds", "16", "CS:GO, sala de 2 vs 2: rondas del tiempo reglamentario (16 = MR8).", _, true, 2.0, true, 60.0);
	g_cvWmOvertime = CreateConVar("csstv_2v2_overtime", "0", "CS:GO, sala de 2 vs 2: jugar prórroga si hay empate (0 = termina empatada).", _, true, 0.0, true, 1.0);
	g_cvWmGgDiff   = CreateConVar("csstv_2v2_gg_min_diff", "5", "CS:GO, sala de 2 vs 2: rondas abajo para poder rendirse con !gg (0 = desactivado).", _, true, 0.0, true, 30.0);
}

/** La sala tomada es de 2 por equipo. */
bool Wm_Lobby()
{
	return Game_IsCSGO() && Mm_HasLobby() && g_iMmRosterTotal > 0 && g_iMmRosterTotal <= 4;
}

/** Reglas de 2 vs 2: las de la partida en curso o, en el calentamiento, las de la sala. */
bool Wm_Rules()
{
	return g_State == State_Warmup ? Wm_Lobby() : g_bMatchWingman;
}

int Wm_MaxRounds()
{
	return Wm_Rules() ? g_cvWmRounds.IntValue : g_cvMaxRounds.IntValue;
}

bool Wm_Overtime()
{
	return Wm_Rules() ? g_cvWmOvertime.BoolValue : g_cvOvertime.BoolValue;
}

int Wm_GgMinDiff()
{
	return Wm_Rules() ? g_cvWmGgDiff.IntValue : g_cvGgMinDiff.IntValue;
}

void Wm_OnMapStart()
{
	if (!Game_IsCSGO())
		return;
	ConVar mode = FindConVar("game_mode");
	int now = mode != null ? mode.IntValue : GAMEMODE_COMPETITIVE;
	char map[PLATFORM_MAX_PATH];
	GetCurrentMap(map, sizeof(map));
	LogMessage("Mapa %s cargado en modo %s (game_mode %d).", map, now == GAMEMODE_WINGMAN ? "Wingman" : "competitivo", now);
	g_iMapMode = now;
}

/** Deja puesto el modo para el próximo mapa. true si el mapa actual se cargó en otro y hay que recargarlo. */
bool Wm_Prepare()
{
	if (!Game_IsCSGO())
		return false;
	if (Mm_HasLobby() && g_iMmRosterTotal <= 0)
		return false;   // sala retomada tras un reinicio: todavía no se sabe de cuántos es; lo decide el próximo poll
	int want = Wm_Lobby() ? GAMEMODE_WINGMAN : GAMEMODE_COMPETITIVE;
	ConVar type = FindConVar("game_type"), mode = FindConVar("game_mode");
	if (type == null || mode == null)
		return false;
	if (type.IntValue != 0)
		type.IntValue = 0;
	if (mode.IntValue != want)
		mode.IntValue = want;
	if (g_iMapMode == want)
	{
		g_bWmReloaded = false;
		return false;
	}
	return true;
}

/** Como Wm_Prepare, para el mapa que ya está cargado: pide recargarlo una sola vez. */
bool Wm_NeedsReload()
{
	if (!Wm_Prepare())
		return false;
	if (g_bWmReloaded)
	{
		LogError("El mapa se recargó y sigue en game_mode %d: se juega así.", g_iMapMode);
		return false;
	}
	g_bWmReloaded = true;
	return true;
}
