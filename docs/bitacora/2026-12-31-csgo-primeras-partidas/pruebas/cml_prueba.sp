#include <sourcemod>
#include <sdktools>
#include <sdkhooks>
#include <cstrike>
#pragma semicolon 1
#pragma newdecls required
public Plugin myinfo = { name = "cml_prueba", author = "", description = "", version = "1" };
public void OnPluginStart()
{
	RegServerCmd("p_tab", Tab);
	RegServerCmd("p_matar", Matar);   // p_matar <lado que muere> [cuantos]: cada uno a manos de un rival distinto
	RegServerCmd("p_cmd", Fake);      // p_cmd <userid> <comando>
	RegServerCmd("p_plata", Plata);
	RegServerCmd("p_romper", Romper);
	RegServerCmd("p_zona", Zona);
	RegServerCmd("p_pasar", Pasar);
	RegServerCmd("p_arma", Arma);
	RegServerCmd("p_soltar", Soltar);
	RegServerCmd("p_vaciar", Vaciar);
}
public Action Tab(int a)
{
	int r = GetPlayerResourceEntity();
	PrintToServer("cong %d desde %.1f cola %d", GameRules_GetProp("m_bFreezePeriod"), GetGameTime() - GameRules_GetPropFloat("m_fRoundStartTime"), GameRules_GetProp("m_bIsQueuedMatchmaking"));
	for (int i = 1; i <= MaxClients; i++)
	{
		if (!IsClientInGame(i) || IsClientSourceTV(i)) continue;
		char w[2][40];
		int def[2], pk[2];
		for (int s = 0; s < 2; s++)
		{
			int e = GetPlayerWeaponSlot(i, s);
			strcopy(w[s], sizeof(w[]), "-");
			if (e != -1) { GetEdictClassname(e, w[s], sizeof(w[])); def[s] = GetEntProp(e, Prop_Send, "m_iItemDefinitionIndex"); pk[s] = GetEntProp(e, Prop_Send, "m_iClip1"); }
		}
		int act = GetEntPropEnt(i, Prop_Send, "m_hActiveWeapon");
		PrintToServer("#%d %N eq%d vivo%d K%d D%d A%d M%d P%d color%d $%d | %s/%d(%d) %s/%d(%d) activa %d", GetClientUserId(i), i, GetClientTeam(i), IsPlayerAlive(i), GetClientFrags(i), GetClientDeaths(i),
			CS_GetClientAssists(i), CS_GetMVPCount(i), CS_GetClientContributionScore(i), GetEntProp(r, Prop_Send, "m_iCompTeammateColor", _, i),
			GetEntProp(i, Prop_Send, "m_iAccount"), w[0], def[0], pk[0], w[1], def[1], pk[1], act == -1 ? -1 : GetEntProp(act, Prop_Send, "m_iItemDefinitionIndex"));
	}
	return Plugin_Handled;
}
public Action Matar(int a)
{
	char s[8]; GetCmdArg(1, s, sizeof(s)); int lado = StringToInt(s);
	GetCmdArg(2, s, sizeof(s)); int max = a > 1 ? StringToInt(s) : 99;
	int k[MAXPLAYERS], n, c;
	for (int i = 1; i <= MaxClients; i++) if (IsClientInGame(i) && IsPlayerAlive(i) && GetClientTeam(i) == 5 - lado) k[n++] = i;
	for (int i = 1; i <= MaxClients && c < max && n; i++)
		if (IsClientInGame(i) && IsPlayerAlive(i) && GetClientTeam(i) == lado)
		{ SetEntProp(i, Prop_Send, "m_ArmorValue", 0); SDKHooks_TakeDamage(i, k[GetRandomInt(0, n - 1)], k[GetRandomInt(0, n - 1)], 500.0, DMG_BULLET); c++; }
	PrintToServer("muertos %d", c);
	return Plugin_Handled;
}
public Action Fake(int a)
{
	char s[16], full[192]; GetCmdArg(1, s, sizeof(s)); GetCmdArgString(full, sizeof(full));
	int c = GetClientOfUserId(StringToInt(s));
	if (c) FakeClientCommand(c, "%s", full[strlen(s) + 1]);
	return Plugin_Handled;
}
public Action Plata(int a)
{
	char s[16]; GetCmdArg(1, s, sizeof(s)); int c = GetClientOfUserId(StringToInt(s)); GetCmdArg(2, s, sizeof(s));
	if (c) SetEntProp(c, Prop_Send, "m_iAccount", StringToInt(s));
	return Plugin_Handled;
}

public Action Romper(int a)
{
	for (int i = 1; i <= MaxClients; i++) if (IsClientInGame(i))
	{ SetEntProp(i, Prop_Data, i % 2 ? "m_iFrags" : "m_iDeaths", 0); CS_SetClientAssists(i, 0); CS_SetMVPCount(i, 0); CS_SetClientContributionScore(i, 0); }
	return Plugin_Handled;
}
public Action Zona(int a)
{
	char s[16]; GetCmdArg(1, s, sizeof(s)); int c = GetClientOfUserId(StringToInt(s));
	if (c) PrintToServer("zona %d vivo %d", GetEntProp(c, Prop_Send, "m_bInBuyZone"), IsPlayerAlive(c));
	return Plugin_Handled;
}
public Action Vaciar(int a)
{
	char s[16]; GetCmdArg(1, s, sizeof(s)); int c = GetClientOfUserId(StringToInt(s)); GetCmdArg(2, s, sizeof(s));
	int w = c ? GetPlayerWeaponSlot(c, StringToInt(s)) : -1;
	if (w != -1) { RemovePlayerItem(c, w); AcceptEntityInput(w, "Kill"); }
	return Plugin_Handled;
}

int Cli(int n) { char s[16]; GetCmdArg(n, s, sizeof(s)); return GetClientOfUserId(StringToInt(s)); }
public Action Pasar(int a)   // p_pasar <de> <a> <ranura>
{
	char s[8]; GetCmdArg(3, s, sizeof(s)); int slot = StringToInt(s), x = Cli(1), y = Cli(2);
	int w = GetPlayerWeaponSlot(x, slot), old = GetPlayerWeaponSlot(y, slot);
	if (old != -1) { RemovePlayerItem(y, old); AcceptEntityInput(old, "Kill"); }
	CS_DropWeapon(x, w, true);
	EquipPlayerWeapon(y, w);
	return Plugin_Handled;
}
public Action Arma(int a)
{
	char s[8]; GetCmdArg(2, s, sizeof(s)); int c = Cli(1), w = GetPlayerWeaponSlot(c, StringToInt(s));
	if (w == -1) PrintToServer("arma nada"); else PrintToServer("arma def %d skin %d dueno anterior %d ref %d vivo %d", GetEntProp(w, Prop_Send, "m_iItemDefinitionIndex"), GetEntProp(w, Prop_Send, "m_nFallbackPaintKit"), GetEntPropEnt(w, Prop_Send, "m_hPrevOwner"), EntIndexToEntRef(w), IsPlayerAlive(c));
	return Plugin_Handled;
}

public Action Soltar(int a) { int c = Cli(1), w = GetPlayerWeaponSlot(c, 0); CS_DropWeapon(c, w, true); EquipPlayerWeapon(c, w); return Plugin_Handled; }
