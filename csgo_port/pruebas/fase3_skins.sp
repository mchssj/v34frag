// Prueba de CS:GO: si el servidor puede dar un cuchillo distinto y una skin (paint kit) sin extensiones extra.
// Necesita FollowCSGOServerGuidelines "no" en addons/sourcemod/configs/core.cfg.
// sm_prueba_dar <userid> <clase>: le da un arma nueva, como si la comprara (para probar cml_skins).
// sm_prueba_skins: a cada bot vivo le saca el cuchillo, le da weapon_knife_karambit con Fade (38) y a su arma
// principal le pone Redline (282 en la AK) o un paint kit cualquiera, y deja en fase3_skins.log lo que quedó.
// sm_prueba_matar <atacante> <víctima>: el atacante mata a la víctima con el arma que tiene en la mano (StatTrak, 1.2.0).
// sm_prueba_fin_ronda: termina la ronda (round_end) y deja en el log si es calentamiento.

#include <sourcemod>
#include <sdktools>
#include <cstrike>
#include <sdkhooks>

#pragma semicolon 1
#pragma newdecls required

char g_sLog[PLATFORM_MAX_PATH];

public void OnPluginStart()
{
	BuildPath(Path_SM, g_sLog, sizeof(g_sLog), "logs/fase3_skins.log");
	RegServerCmd("sm_prueba_skins", Cmd_Prueba);
	RegServerCmd("sm_prueba_matar", Cmd_Matar);
	RegServerCmd("sm_prueba_fin_ronda", Cmd_FinRonda);
	RegServerCmd("sm_prueba_dar", Cmd_Dar, "sm_prueba_dar <userid> <clase>: le da un arma nueva (para probar cml_skins al agarrar)");
}

void Skin(int w, int kit, float wear, int seed)
{
	SetEntProp(w, Prop_Send, "m_iItemIDLow", -1);
	SetEntProp(w, Prop_Send, "m_iItemIDHigh", 0);
	SetEntProp(w, Prop_Send, "m_nFallbackPaintKit", kit);
	SetEntPropFloat(w, Prop_Send, "m_flFallbackWear", wear);
	SetEntProp(w, Prop_Send, "m_nFallbackSeed", seed);
	SetEntProp(w, Prop_Send, "m_nFallbackStatTrak", -1);
}

void Dump(int c, int w, const char[] what)
{
	char cls[48];
	GetEntityClassname(w, cls, sizeof(cls));
	LogToFileEx(g_sLog, "%N %s: ent=%d %s def=%d kit=%d wear=%.2f idlow=%d", c, what, w, cls,
		GetEntProp(w, Prop_Send, "m_iItemDefinitionIndex"), GetEntProp(w, Prop_Send, "m_nFallbackPaintKit"),
		GetEntPropFloat(w, Prop_Send, "m_flFallbackWear"), GetEntProp(w, Prop_Send, "m_iItemIDLow"));
}

public Action Cmd_Matar(int args)
{
	char a[16], v[16];
	GetCmdArg(1, a, sizeof(a));
	GetCmdArg(2, v, sizeof(v));
	int att = GetClientOfUserId(StringToInt(a)), vic = GetClientOfUserId(StringToInt(v));
	if (!att || !vic || !IsPlayerAlive(att) || !IsPlayerAlive(vic))
	{
		LogToFileEx(g_sLog, "sm_prueba_matar: falta alguno vivo");
		return Plugin_Handled;
	}
	int w = GetEntPropEnt(att, Prop_Send, "m_hActiveWeapon");
	SDKHooks_TakeDamage(vic, att, att, 1000.0, DMG_BULLET, w);
	LogToFileEx(g_sLog, "sm_prueba_matar: %N mató a %N con %d (calentamiento %d)", att, vic, w, GameRules_GetProp("m_bWarmupPeriod"));
	return Plugin_Handled;
}

public Action Cmd_FinRonda(int args)
{
	LogToFileEx(g_sLog, "sm_prueba_fin_ronda (calentamiento %d)", GameRules_GetProp("m_bWarmupPeriod"));
	CS_TerminateRound(1.0, CSRoundEnd_Draw, true);
	return Plugin_Handled;
}

public Action Cmd_Prueba(int args)
{
	for (int c = 1; c <= MaxClients; c++)
	{
		if (!IsClientInGame(c) || !IsPlayerAlive(c))
			continue;
		int k = GetPlayerWeaponSlot(c, CS_SLOT_KNIFE);
		if (k != -1)
		{
			RemovePlayerItem(c, k);
			AcceptEntityInput(k, "Kill");
		}
		int nk = GivePlayerItem(c, "weapon_knife_karambit");
		if (nk == -1)
			LogToFileEx(g_sLog, "%N: GivePlayerItem(weapon_knife_karambit) = -1", c);
		else
		{
			Skin(nk, 38, 0.01, 0);
			EquipPlayerWeapon(c, nk);
			Dump(c, nk, "cuchillo");
		}
		int p = GetPlayerWeaponSlot(c, CS_SLOT_PRIMARY);
		if (p == -1)
			p = GetPlayerWeaponSlot(c, CS_SLOT_SECONDARY);
		if (p != -1)
		{
			Skin(p, 282, 0.15, 7);
			Dump(c, p, "arma");
		}
	}
	return Plugin_Handled;
}

public Action Cmd_Dar(int args)
{
	char buf[16], cls[48];
	GetCmdArg(1, buf, sizeof(buf));
	GetCmdArg(2, cls, sizeof(cls));
	int c = GetClientOfUserId(StringToInt(buf));
	if (!c || !IsPlayerAlive(c))
		return Plugin_Handled;
	int slot = StrEqual(cls, "weapon_usp_silencer") || StrEqual(cls, "weapon_glock") ? CS_SLOT_SECONDARY : CS_SLOT_PRIMARY;
	int old = GetPlayerWeaponSlot(c, slot);
	if (old != -1)
	{
		CS_DropWeapon(c, old, false, true);
	}
	int w = GivePlayerItem(c, cls);
	LogToFileEx(g_sLog, "%N: dar %s = %d", c, cls, w);
	return Plugin_Handled;
}
