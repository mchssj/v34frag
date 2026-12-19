/**
 * SOLO PRUEBA LOCAL (paso 1 del plan 2026-12-18-csgo-guantes): ver si los guantes se ven bien antes de hacer el resto.
 * !gloves abre un menú con un acabado de cada tipo. No usa la base, la tienda ni el VIP, y no se despliega.
 */
#include <sourcemod>
#include <sdktools>
#pragma semicolon 1
#pragma newdecls required

#define N 8
static const char NOMBRE[N][] = { "Deportivos | Vice", "Especialista | Crimson Kimono", "Motociclista | Spearmint", "Conductor | King Snake",
	"Vendas | Slaughter", "Bloodhound | Snakebite", "Hydra | Case Hardened", "Colmillo roto | Jade" };
static const int DEF[N] = { 5030, 5034, 5033, 5031, 5032, 5027, 5035, 4725 };
static const int KIT[N] = { 10048, 10033, 10026, 10041, 10021, 10007, 10060, 10085 };

int g_iPuesto[MAXPLAYERS + 1] = { -1, ... };
int g_iGuante[MAXPLAYERS + 1] = { INVALID_ENT_REFERENCE, ... };
char g_sBrazos[MAXPLAYERS + 1][PLATFORM_MAX_PATH];   // el modelo de brazos que tenía, para devolverlo

public void OnPluginStart()
{
	RegConsoleCmd("sm_gloves", Cmd_Gloves, "PRUEBA: guantes");
	RegServerCmd("cml_guantes_prueba", Cmd_Prueba, "cml_guantes_prueba <userid> <0-7, -1 = los de siempre>");
	HookEvent("player_spawn", E_Spawn);
	HookEvent("player_death", E_Fin);
	HookEvent("player_team", E_Fin);
}

public void OnPluginEnd()
{
	for (int i = 1; i <= MaxClients; i++)
		if (IsClientInGame(i))
			Quitar(i, true);
}

public void OnClientDisconnect(int client)
{
	Quitar(client, false);
	g_iPuesto[client] = -1;
}

public void E_Fin(Event e, const char[] n, bool d)
{
	int c = GetClientOfUserId(e.GetInt("userid"));
	if (c)
		Quitar(c, false);
}

public void E_Spawn(Event e, const char[] n, bool d)
{
	int c = GetClientOfUserId(e.GetInt("userid"));
	if (!c)
		return;
	g_sBrazos[c][0] = '\0';
	CreateTimer(0.5, T_Poner, e.GetInt("userid"), TIMER_FLAG_NO_MAPCHANGE);   // cml_skins da el cuchillo y las armas a los 0.2 s
}

public Action T_Poner(Handle t, int userid)
{
	int c = GetClientOfUserId(userid);
	if (c && g_iPuesto[c] >= 0)
		Poner(c);
	return Plugin_Stop;
}

public Action Cmd_Prueba(int args)
{
	char a[16], b[16];
	GetCmdArg(1, a, sizeof(a));
	GetCmdArg(2, b, sizeof(b));
	int c = GetClientOfUserId(StringToInt(a)), k = StringToInt(b);
	if (c && k >= -1 && k < N)
		Elegir(c, k);
	return Plugin_Handled;
}

public Action Cmd_Gloves(int client, int args)
{
	if (client)
		Abrir(client, 0);
	return Plugin_Handled;
}

void Abrir(int client, int at)
{
	Menu m = new Menu(M_Guantes);
	m.SetTitle("Guantes (prueba)");
	m.AddItem("-1", g_iPuesto[client] < 0 ? "Los de siempre (puestos)" : "Los de siempre");
	char id[4], l[64];
	for (int i = 0; i < N; i++)
	{
		IntToString(i, id, sizeof(id));
		Format(l, sizeof(l), "%s%s", NOMBRE[i], g_iPuesto[client] == i ? " (puestos)" : "");
		m.AddItem(id, l);
	}
	m.DisplayAt(client, at, 60);
}

public int M_Guantes(Menu m, MenuAction a, int client, int item)
{
	if (a == MenuAction_End)
		delete m;
	else if (a == MenuAction_Select)
	{
		char id[4];
		m.GetItem(item, id, sizeof(id));
		int at = GetMenuSelectionPosition();
		Elegir(client, StringToInt(id));
		Abrir(client, at);
	}
	return 0;
}

void Elegir(int client, int k)
{
	g_iPuesto[client] = k;
	if (!IsPlayerAlive(client))
		return;
	if (k < 0)
	{
		Quitar(client, true);
		Refrescar(client);
	}
	else
		Poner(client);
}

void Poner(int client)
{
	if (!IsClientInGame(client) || !IsPlayerAlive(client))
		return;
	Quitar(client, false);
	int ent = CreateEntityByName("wearable_item");
	if (ent == -1)
	{
		LogError("no se pudo crear wearable_item");
		return;
	}
	char brazos[PLATFORM_MAX_PATH];
	GetEntPropString(client, Prop_Send, "m_szArmsModel", brazos, sizeof(brazos));
	if (brazos[0])
		strcopy(g_sBrazos[client], sizeof(g_sBrazos[]), brazos);
	SetEntPropString(client, Prop_Send, "m_szArmsModel", "");   // con el modelo del mapa, los guantes no se ven

	int k = g_iPuesto[client];
	SetEntProp(ent, Prop_Send, "m_iItemDefinitionIndex", DEF[k]);
	SetEntProp(ent, Prop_Send, "m_iItemIDLow", -1);
	SetEntProp(ent, Prop_Send, "m_iItemIDHigh", 0);
	SetEntProp(ent, Prop_Send, "m_nFallbackPaintKit", KIT[k]);
	SetEntPropFloat(ent, Prop_Send, "m_flFallbackWear", 0.06);
	SetEntProp(ent, Prop_Send, "m_nFallbackSeed", 0);
	SetEntPropEnt(ent, Prop_Data, "m_hOwnerEntity", client);
	SetEntPropEnt(ent, Prop_Data, "m_hParent", client);
	SetEntPropEnt(ent, Prop_Data, "m_hMoveParent", client);
	SetEntProp(ent, Prop_Send, "m_bInitialized", 1);
	DispatchSpawn(ent);
	SetEntPropEnt(client, Prop_Send, "m_hMyWearables", ent, 0);
	SetEntProp(client, Prop_Send, "m_nBody", 1);   // el modelo del jugador, sin sus propios guantes
	g_iGuante[client] = EntIndexToEntRef(ent);
	Refrescar(client);
	LogMessage("guantes de %N: %s (entidad %d, brazos del mapa \"%s\")", client, NOMBRE[k], ent, g_sBrazos[client]);
}

void Quitar(int client, bool brazos)
{
	int ent = EntRefToEntIndex(g_iGuante[client]);
	g_iGuante[client] = INVALID_ENT_REFERENCE;
	if (ent != INVALID_ENT_REFERENCE)
		AcceptEntityInput(ent, "Kill");
	if (!IsClientInGame(client))
		return;
	if (ent != INVALID_ENT_REFERENCE)
		SetEntPropEnt(client, Prop_Send, "m_hMyWearables", -1, 0);
	if (brazos && ent != INVALID_ENT_REFERENCE)
	{
		SetEntProp(client, Prop_Send, "m_nBody", 0);
		SetEntPropString(client, Prop_Send, "m_szArmsModel", g_sBrazos[client]);
	}
}

/** Guarda y vuelve a sacar el arma, para que el cliente arme de nuevo los brazos. */
void Refrescar(int client)
{
	int arma = GetEntPropEnt(client, Prop_Send, "m_hActiveWeapon");
	if (arma == -1)
		return;
	SetEntPropEnt(client, Prop_Send, "m_hActiveWeapon", -1);
	DataPack dp;
	CreateDataTimer(0.1, T_Arma, dp, TIMER_FLAG_NO_MAPCHANGE);
	dp.WriteCell(GetClientUserId(client));
	dp.WriteCell(EntIndexToEntRef(arma));
}

public Action T_Arma(Handle t, DataPack dp)
{
	dp.Reset();
	int c = GetClientOfUserId(dp.ReadCell()), arma = EntRefToEntIndex(dp.ReadCell());
	if (c && arma != INVALID_ENT_REFERENCE && IsPlayerAlive(c) && GetEntPropEnt(c, Prop_Send, "m_hActiveWeapon") == -1
		&& GetEntPropEnt(arma, Prop_Send, "m_hOwnerEntity") == c)
		SetEntPropEnt(c, Prop_Send, "m_hActiveWeapon", arma);
	return Plugin_Stop;
}
