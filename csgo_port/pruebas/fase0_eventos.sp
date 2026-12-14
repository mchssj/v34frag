// Fase 0 de CS:GO: comprueba que SourceMod ve los eventos y las propiedades
// que usan nuestros plugins. Escribe todo en addons/sourcemod/logs/fase0.log.
// Se prueba con bots en un servidor local; no se sube a ningún servidor.

#include <sourcemod>
#include <sdktools>
#include <sdkhooks>
#include <cstrike>

#pragma semicolon 1
#pragma newdecls required

char g_sLog[PLATFORM_MAX_PATH];
int g_iCuenta[64];

static const char g_sEventos[][] = {
	"player_death", "player_hurt", "player_blind", "player_spawn",
	"round_start", "round_end", "round_freeze_end",
	"bomb_planted", "bomb_defused", "bomb_exploded", "bomb_dropped", "bomb_pickup",
	"weapon_fire", "flashbang_detonate", "smokegrenade_detonate", "hegrenade_detonate",
	"item_purchase", "cs_win_panel_match"
};

static const char g_sProps[][] = {
	"m_iAccount", "m_iHealth", "m_ArmorValue", "m_bHasHelmet", "m_bHasDefuser",
	"m_iTeamNum", "m_lifeState", "m_flFlashDuration", "m_flFlashMaxAlpha", "m_iMVPs"
};

public Plugin myinfo = {
	name = "CS:GO fase 0",
	author = "CMLeague",
	description = "Prueba de eventos y propiedades en CSSO",
	version = "0.1"
};

void Log(const char[] fmt, any ...)
{
	char buf[512];
	VFormat(buf, sizeof(buf), fmt, 2);
	LogToFileEx(g_sLog, "%s", buf);
}

public void OnPluginStart()
{
	BuildPath(Path_SM, g_sLog, sizeof(g_sLog), "logs/fase0.log");

	char juego[64];
	GetGameFolderName(juego, sizeof(juego));
	Log("INICIO juego=%s engine=%d", juego, view_as<int>(GetEngineVersion()));

	for (int i = 0; i < sizeof(g_sEventos); i++)
	{
		bool ok = HookEventEx(g_sEventos[i], Ev_Generico);
		Log("HOOK %s %s", g_sEventos[i], ok ? "ok" : "NO EXISTE");
	}

	for (int i = 0; i < sizeof(g_sProps); i++)
	{
		int off = FindSendPropInfo("CCSPlayer", g_sProps[i]);
		Log("PROP CCSPlayer.%s offset=%d", g_sProps[i], off);
	}

	int off = FindSendPropInfo("CCSPlayerResource", "m_iKills");
	Log("PROP CCSPlayerResource.m_iKills offset=%d", off);

	CreateTimer(15.0, T_Estado, _, TIMER_REPEAT);
}

// gamemodes.txt de CSSO pisa bot_quota después del server.cfg: los bots se
// agregan desde acá, unos segundos después de cargar el mapa.
public void OnMapStart()
{
	CreateTimer(5.0, T_Bots, _, TIMER_FLAG_NO_MAPCHANGE);
}

public Action T_Bots(Handle timer)
{
	ServerCommand("sv_hibernate_when_empty 0; bot_join_after_player 0; bot_quota_mode normal; bot_dont_shoot 0; bot_difficulty 2; mp_freezetime 1; mp_roundtime 1; mp_roundtime_defuse 1; mp_maxrounds 30; bot_quota 8; mp_warmup_end");
	Log("BOTS pedidos");
	return Plugin_Stop;
}

public void OnClientPutInServer(int client)
{
	bool ok = SDKHookEx(client, SDKHook_OnTakeDamage, Hk_Danio);
	Log("SDKHOOK OnTakeDamage cliente=%d %s", client, ok ? "ok" : "FALLA");
}

public Action Hk_Danio(int victim, int &attacker, int &inflictor, float &damage, int &damagetype)
{
	static int n;
	if (n++ < 5)
		Log("DANIO victima=%d atacante=%d danio=%.1f tipo=%d", victim, attacker, damage, damagetype);
	return Plugin_Continue;
}

public void Ev_Generico(Event event, const char[] name, bool dontBroadcast)
{
	int idx = -1;
	for (int i = 0; i < sizeof(g_sEventos); i++)
		if (StrEqual(name, g_sEventos[i])) { idx = i; break; }
	if (idx < 0 || g_iCuenta[idx]++ >= 4)
		return;

	if (StrEqual(name, "player_death"))
	{
		char arma[64];
		event.GetString("weapon", arma, sizeof(arma));
		Log("EV player_death userid=%d attacker=%d assister=%d weapon=%s headshot=%d penetrated=%d blind=%d thrusmoke=%d noscope=%d inair=%d teamkill=%d",
			event.GetInt("userid"), event.GetInt("attacker"), event.GetInt("assister"), arma,
			event.GetBool("headshot"), event.GetBool("penetrated"), event.GetBool("blind"),
			event.GetBool("thrusmoke"), event.GetBool("noscope"), event.GetBool("inair"), event.GetBool("teamkill"));
	}
	else if (StrEqual(name, "player_hurt"))
	{
		char arma[64];
		event.GetString("weapon", arma, sizeof(arma));
		Log("EV player_hurt userid=%d attacker=%d health=%d armor=%d weapon=%s dmg_health=%d dmg_armor=%d hitgroup=%d",
			event.GetInt("userid"), event.GetInt("attacker"), event.GetInt("health"), event.GetInt("armor"), arma,
			event.GetInt("dmg_health"), event.GetInt("dmg_armor"), event.GetInt("hitgroup"));
	}
	else if (StrEqual(name, "round_end"))
	{
		char msg[128];
		event.GetString("message", msg, sizeof(msg));
		Log("EV round_end winner=%d reason=%d message=%s", event.GetInt("winner"), event.GetInt("reason"), msg);
	}
	else if (StrEqual(name, "weapon_fire") || StrEqual(name, "item_purchase"))
	{
		char arma[64];
		event.GetString(StrEqual(name, "weapon_fire") ? "weapon" : "weapon", arma, sizeof(arma));
		Log("EV %s userid=%d weapon=%s", name, event.GetInt("userid"), arma);
	}
	else
	{
		Log("EV %s userid=%d", name, event.GetInt("userid"));
	}
}

public Action T_Estado(Handle timer)
{
	static int vueltas;
	vueltas++;
	int n = 0;
	for (int c = 1; c <= MaxClients; c++)
	{
		if (!IsClientInGame(c))
			continue;
		n++;
		if (n > 3)
			continue;
		char nombre[64], arma[64];
		GetClientName(c, nombre, sizeof(nombre));
		arma[0] = '\0';
		int w = GetEntPropEnt(c, Prop_Send, "m_hActiveWeapon");
		if (w > 0)
			GetEntityClassname(w, arma, sizeof(arma));
		Log("ESTADO %s team=%d vivo=%d plata=%d vida=%d armadura=%d casco=%d kills=%d muertes=%d arma=%s",
			nombre, GetClientTeam(c), IsPlayerAlive(c),
			GetEntProp(c, Prop_Send, "m_iAccount"), GetEntProp(c, Prop_Send, "m_iHealth"),
			GetEntProp(c, Prop_Send, "m_ArmorValue"), GetEntProp(c, Prop_Send, "m_bHasHelmet"),
			GetClientFrags(c), GetClientDeaths(c), arma);
	}
	Log("ESTADO jugadores=%d score CT=%d T=%d", n, CS_GetTeamScore(CS_TEAM_CT), CS_GetTeamScore(CS_TEAM_T));
	if (vueltas >= 12)
	{
		Log("FIN");
		return Plugin_Stop;
	}
	return Plugin_Continue;
}
