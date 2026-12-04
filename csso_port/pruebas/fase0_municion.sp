// Prueba de CSSO: qué índice de m_iAmmo usa cada granada y qué clases existen.
// Escribe en addons/sourcemod/logs/fase0_municion.log. Se prueba con bots en un servidor local.

#include <sourcemod>
#include <sdktools>

#pragma semicolon 1
#pragma newdecls required

char g_sLog[PLATFORM_MAX_PATH];

public Plugin myinfo = { name = "CSSO municion", author = "CMLeague", description = "", version = "0.1" };

public void OnPluginStart()
{
	BuildPath(Path_SM, g_sLog, sizeof(g_sLog), "logs/fase0_municion.log");
}

public void OnMapStart()
{
	CreateTimer(5.0, T_Bots, _, TIMER_FLAG_NO_MAPCHANGE);
	CreateTimer(25.0, T_Probar, _, TIMER_FLAG_NO_MAPCHANGE);
}

public Action T_Bots(Handle t)
{
	ServerCommand("sv_hibernate_when_empty 0; bot_join_after_player 0; bot_quota_mode normal; bot_dont_shoot 1; bot_stop 1; bot_quota 2; mp_warmup_end");
	return Plugin_Stop;
}

int Primero()
{
	for (int c = 1; c <= MaxClients; c++)
		if (IsClientInGame(c) && IsPlayerAlive(c))
			return c;
	return 0;
}

void Foto(int c, const char[] que)
{
	int n = GetEntPropArraySize(c, Prop_Send, "m_iAmmo");
	char buf[512];
	FormatEx(buf, sizeof(buf), "%s:", que);
	for (int i = 0; i < n; i++)
	{
		int v = GetEntProp(c, Prop_Send, "m_iAmmo", _, i);
		if (v)
			Format(buf, sizeof(buf), "%s [%d]=%d", buf, i, v);
	}
	LogToFileEx(g_sLog, "%s", buf);
}

public Action T_Probar(Handle t)
{
	int c = Primero();
	if (!c)
	{
		LogToFileEx(g_sLog, "sin jugadores vivos");
		return Plugin_Stop;
	}
	int n = GetEntPropArraySize(c, Prop_Send, "m_iAmmo");
	LogToFileEx(g_sLog, "m_iAmmo tiene %d lugares", n);
	for (int i = 0; i < n; i++)
		SetEntProp(c, Prop_Send, "m_iAmmo", 0, _, i);
	static const char cls[][] = { "weapon_hegrenade", "weapon_flashbang", "weapon_smokegrenade", "weapon_molotov",
		"weapon_incgrenade", "weapon_incendiarygrenade", "weapon_decoy", "weapon_m4a4", "weapon_m4a1_silencer",
		"weapon_usp_silencer", "weapon_knife_t", "weapon_knife", "weapon_galilar", "weapon_ssg08" };
	for (int k = 0; k < sizeof(cls); k++)
	{
		for (int i = 0; i < n; i++)
			SetEntProp(c, Prop_Send, "m_iAmmo", 0, _, i);
		int e = GivePlayerItem(c, cls[k]);
		char real[48];
		real[0] = '\0';
		if (e > 0)
			GetEntityClassname(e, real, sizeof(real));
		char que[96];
		FormatEx(que, sizeof(que), "%s -> ent=%d clase=%s", cls[k], e, real);
		Foto(c, que);
	}
	LogToFileEx(g_sLog, "FIN");
	return Plugin_Stop;
}
