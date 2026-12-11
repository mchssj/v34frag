/**
 * cml_skins: los cuchillos y las skins de la tienda de CMLeague en CS:GO (plan docs/bitacora/2026-12-03-csgo-cuchillos-y-skins).
 *
 * - Al entrar, le pide a la base lo que tiene equipado y comprado cada jugador (csstv_loadout, con el token del
 *   servidor y los cvars del reporter: csstv_api_url, csstv_api_key y csstv_server_token). La base solo devuelve lo
 *   que la cuenta puede usar hoy: los cuchillos comprados y, siendo VIP, las skins compradas.
 * - Desde la 1.1.0 lo vuelve a pedir al empezar cada ronda (cada cml_skins_refresh segundos como mucho, 20 por
 *   omisión): lo que se compra o se equipa en la web, y el fin del VIP, se ven desde la ronda siguiente.
 * - Al aparecer, le cambia el cuchillo. A cada arma que agarra nueva (comprada o dada, nunca de otro) le pone su
 *   skin: se vuelve a dar en el momento con m_nFallbackPaintKit, el desgaste y la semilla, para que se vea.
 * - !knife: elegir uno de sus cuchillos o el de siempre. !ws: elegir el arma y después la skin. Se guarda en la base
 *   (csstv_loadout_set) y vale en todos los servidores de CS:GO; el desgaste y la semilla se eligen en la web.
 * - Desde la 1.2.0 (plan docs/bitacora/2026-12-03-csgo-nombre-stattrak-stickers): el nombre (m_szCustomName), el
 *   StatTrak (m_nFallbackStatTrak) y hasta 4 stickers por skin, que se eligen en la web. Los stickers necesitan la
 *   extensión PTaH (atributos 113+4n y 114+4n del arma); sin ella, todo lo demás funciona igual y los stickers no se
 *   ven. Las kills con un arma con StatTrak (suya, contra el otro equipo, fuera del calentamiento) suben el contador
 *   en el momento y se mandan a la base (csstv_stattrak) al terminar la ronda y al salir.
 *
 * Solo CS:GO, con FollowCSGOServerGuidelines "no" en addons/sourcemod/configs/core.cfg (si no, SourceMod no deja
 * dar otros cuchillos). Con csstv_send "0" no le pide nada a la base (igual que el reporter).
 *
 * Pruebas con bots: cml_skins_fake <userid> "<línea>;<línea>…" hace como si la base respondiera esas líneas, y
 * cml_skins_pedir <userid> <SteamID> pide a la base lo de ese SteamID para ese jugador, y desde la 1.2.1 lo recuerda
 * para guardar (!knife, !ws) y para la recarga de cada ronda: en LAN el jugador es STEAM_ID_LAN y no tiene SteamID64.
 */

#include <sourcemod>
#include <sdktools>
#include <sdkhooks>
#include <cstrike>
#include <system2>
#undef REQUIRE_EXTENSIONS
#include <PTaH>
#define REQUIRE_EXTENSIONS
#include "csstv/game.inc"

#pragma semicolon 1
#pragma newdecls required
#pragma dynamic 262144   // la respuesta de un VIP con muchas skins puede tener unos 100 KB

#define PLUGIN_VERSION "1.2.1"
#define MAX_ENT 2048

public Plugin myinfo =
{
	name = "CMLeague skins",
	author = "CMLeague",
	description = "Cuchillos y skins de la tienda en CS:GO",
	version = PLUGIN_VERSION,
	url = ""
};

ConVar g_cvEnabled, g_cvRefresh;
ConVar g_cvApiUrl, g_cvApiKey, g_cvToken, g_cvSend;

int g_iKnifeDef[MAXPLAYERS + 1];                   // 0: el de siempre
char g_sKnifeCls[MAXPLAYERS + 1][48];
StringMap g_hSkins[MAXPLAYERS + 1];                 // clase → "paint_kit desgaste semilla"
ArrayList g_hOwnKnives[MAXPLAYERS + 1];             // "item_id clase def|nombre"
ArrayList g_hOwnSkins[MAXPLAYERS + 1];              // "item_id clase paint_kit|nombre"
bool g_bLoaded[MAXPLAYERS + 1];
bool g_bGiving[MAXPLAYERS + 1];
char g_sMenuClass[MAXPLAYERS + 1][48];
bool g_bTest[MAXPLAYERS + 1];                      // un bot cargado con cml_skins_fake: su StatTrak cuenta (pruebas)
float g_fAsked[MAXPLAYERS + 1];                    // cuándo se le pidió a la base por última vez
char g_sSteamTest[MAXPLAYERS + 1][32];             // SteamID de cml_skins_pedir: en LAN (STEAM_ID_LAN) no hay uno real (pruebas)
StringMap g_hNames[MAXPLAYERS + 1];                 // clase → nombre (1.2.0)
StringMap g_hStat[MAXPLAYERS + 1];                  // clase → kills, solo con el StatTrak encendido
StringMap g_hStickers[MAXPLAYERS + 1];              // clase → "kit0 kit1 kit2 kit3" (0: vacío)
StringMap g_hPending[MAXPLAYERS + 1];               // clase → kills todavía sin mandar a la base
int g_iSig[MAX_ENT + 1];                           // lo que se le puso a cada arma dada (firma) …
int g_iSigRef[MAX_ENT + 1];                        // … para esa entidad (y no otra con el mismo índice) …
int g_iSigOwner[MAX_ENT + 1];                      // … y para ese jugador (userid)

public void OnPluginStart()
{
	Game_Init();
	g_cvEnabled = CreateConVar("cml_skins", "1", "Cuchillos y skins de la tienda (solo CS:GO).", _, true, 0.0, true, 1.0);
	g_cvRefresh = CreateConVar("cml_skins_refresh", "20", "Segundos mínimos entre dos pedidos a la base por jugador al empezar cada ronda (lo que cambie en la web se ve desde la ronda siguiente). 0: solo al entrar.", _, true, 0.0);
	AutoExecConfig(true, "cml_skins");

	RegConsoleCmd("sm_knife", Cmd_Knife, "Elegir uno de tus cuchillos de la tienda");
	RegConsoleCmd("sm_ws", Cmd_Ws, "Elegir las skins de tus armas (VIP)");
	RegServerCmd("cml_skins_fake", Cmd_Fake, "Solo pruebas: cml_skins_fake <userid> \"<línea>;<línea>…\" (como si la base respondiera eso).");
	RegServerCmd("cml_skins_estado", Cmd_Estado, "Solo pruebas: cml_skins_estado <userid> (las armas que tiene, con su índice y su skin).");
	RegServerCmd("cml_skins_pedir", Cmd_Pedir, "Solo pruebas: cml_skins_pedir <userid> <SteamID> (pide a la base lo de ese SteamID).");

	HookEvent("player_spawn", Event_PlayerSpawn);
	HookEvent("round_start", Event_RoundStart, EventHookMode_PostNoCopy);
	HookEvent("round_end", Event_RoundEnd, EventHookMode_PostNoCopy);
	HookEvent("player_death", Event_PlayerDeath);

	for (int c = 1; c <= MaxClients; c++)
	{
		g_hNames[c] = new StringMap();
		g_hStat[c] = new StringMap();
		g_hStickers[c] = new StringMap();
		g_hPending[c] = new StringMap();
		g_hSkins[c] = new StringMap();
		g_hOwnKnives[c] = new ArrayList(ByteCountToCells(128));
		g_hOwnSkins[c] = new ArrayList(ByteCountToCells(128));
		if (IsClientInGame(c))
		{
			OnClientPutInServer(c);
			Request(c, "");
		}
	}
}

public void OnConfigsExecuted()
{
	g_cvApiUrl = FindConVar("csstv_api_url");
	g_cvApiKey = FindConVar("csstv_api_key");
	g_cvToken = FindConVar("csstv_server_token");
	g_cvSend = FindConVar("csstv_send");
	for (int c = 1; c <= MaxClients; c++)   // los que entraron antes de que cargaran los cvars del reporter
		if (IsClientInGame(c) && !g_bLoaded[c])
			Request(c, "");
}

bool Active()
{
	return Game_IsCSGO() && g_cvEnabled.BoolValue;
}

void Reset(int client)
{
	g_iKnifeDef[client] = 0;
	g_sKnifeCls[client][0] = '\0';
	g_hSkins[client].Clear();
	g_hOwnKnives[client].Clear();
	g_hOwnSkins[client].Clear();
	g_hNames[client].Clear();
	g_hStat[client].Clear();
	g_hStickers[client].Clear();
	g_bLoaded[client] = false;
	g_bGiving[client] = false;
}

/** Los stickers necesitan PTaH; sin la extensión se saltean. */
bool HasPTaH()
{
	return GetFeatureStatus(FeatureType_Native, "PTaH_GetEconItemViewFromEconEntity") == FeatureStatus_Available;
}

/** Lo que se cambió en la web (o en otro servidor) llega en la ronda siguiente: se vuelve a pedir al empezar cada una. */
public void Event_RoundStart(Event event, const char[] name, bool dontBroadcast)
{
	float every = g_cvRefresh.FloatValue;
	if (!Active() || every <= 0.0)
		return;
	float now = GetGameTime();
	for (int c = 1; c <= MaxClients; c++)
		if (IsClientInGame(c) && !IsFakeClient(c) && (g_fAsked[c] == 0.0 || now - g_fAsked[c] >= every || now < g_fAsked[c]))
			Request(c, "");
}

public void OnClientPutInServer(int client)
{
	Reset(client);
	g_hPending[client].Clear();
	g_bTest[client] = false;
	g_fAsked[client] = 0.0;
	g_sSteamTest[client][0] = '\0';
	SDKHook(client, SDKHook_WeaponEquipPost, OnWeaponEquipPost);
}

public void OnClientPostAdminCheck(int client)
{
	Request(client, "");
}

public void OnClientDisconnect(int client)
{
	SendKills(client);
	Reset(client);
	g_hPending[client].Clear();
}

// ---------------------------------------------------------------------------------------------------------------
// StatTrak (1.2.0)
// ---------------------------------------------------------------------------------------------------------------

/** La kill cuenta si fue con un arma suya con StatTrak (la que le dio este plugin), contra el otro equipo y fuera del
 *  calentamiento. Sube el contador del arma en el momento; a la base va al terminar la ronda. */
public void Event_PlayerDeath(Event event, const char[] name, bool dontBroadcast)
{
	if (!Active())
		return;
	int victim = GetClientOfUserId(event.GetInt("userid"));
	int attacker = GetClientOfUserId(event.GetInt("attacker"));
	if (!attacker || attacker == victim || !victim || !IsClientInGame(attacker) || (IsFakeClient(attacker) && !g_bTest[attacker])
	    || !g_bLoaded[attacker] || GetClientTeam(attacker) == GetClientTeam(victim) || !IsPlayerAlive(attacker))
		return;
	if (GameRules_GetProp("m_bWarmupPeriod"))
		return;
	int w = GetEntPropEnt(attacker, Prop_Send, "m_hActiveWeapon");
	if (w <= MaxClients || w > MAX_ENT || !IsValidEntity(w) || !Mine(attacker, w))
		return;
	// El arma del evento tiene que ser la que tiene en la mano (no una granada que ya tiró, por ejemplo).
	char used[48], cls[48];
	event.GetString("weapon", used, sizeof(used));
	OwnClass(attacker, w, cls, sizeof(cls));
	bool knife = IsKnife(cls);
	if (knife != (StrContains(used, "knife") != -1 || StrContains(used, "bayonet") != -1))
		return;
	if (!knife && StrContains(cls, used) == -1)
	{
		char ent[48];
		GetEntityClassname(w, ent, sizeof(ent));
		if (StrContains(ent, used) == -1)
			return;
	}
	int kills;
	if (!g_hStat[attacker].GetValue(cls, kills))
		return;   // sin StatTrak
	g_hStat[attacker].SetValue(cls, kills + 1);
	int pend;
	g_hPending[attacker].GetValue(cls, pend);
	g_hPending[attacker].SetValue(cls, pend + 1);
	SetEntProp(w, Prop_Send, "m_nFallbackStatTrak", kills + 1);
	if (g_bTest[attacker])
		LogMessage("cml_skins_stattrak: %N %s %d (%d sin mandar)", attacker, cls, kills + 1, pend + 1);
}

public void Event_RoundEnd(Event event, const char[] name, bool dontBroadcast)
{
	for (int c = 1; c <= MaxClients; c++)
		if (IsClientInGame(c) && (!IsFakeClient(c) || g_bTest[c]))
			SendKills(c);
}

/** Manda a la base las kills pendientes ({"weapon_ak47": 3, …}). */
void SendKills(int client)
{
	if (g_hPending[client] == null || g_hPending[client].Size == 0)
		return;
	StringMapSnapshot snap = g_hPending[client].Snapshot();
	char json[768], cls[48], part[80];
	int kills, n = 0;
	for (int i = 0; i < snap.Length; i++)
	{
		snap.GetKey(i, cls, sizeof(cls));
		if (!g_hPending[client].GetValue(cls, kills) || kills < 1)
			continue;
		if (kills > 100)
			kills = 100;
		Format(part, sizeof(part), "%s\"%s\":%d", n ? "," : "", cls, kills);
		StrCat(json, sizeof(json), part);
		n++;
	}
	delete snap;
	g_hPending[client].Clear();
	if (!n)
		return;
	char extra[800];
	Format(extra, sizeof(extra), ",\"p_kills\":{%s}", json);
	if (g_bTest[client])
		LogMessage("cml_skins_stattrak: %N manda %s", client, extra[1]);
	System2HTTPRequest req = NewRequest(client, "csstv_stattrak", "", extra, OnStatResponse);
	if (req == null)
		return;
	req.POST();
	delete req;
}

public void OnStatResponse(bool success, const char[] error, System2HTTPRequest request, System2HTTPResponse response, HTTPRequestMethod method)
{
	int status = success && response != null ? response.StatusCode : 0;
	if (status >= 200 && status < 300)
		return;
	char text[256];
	if (response != null)
		response.GetContent(text, sizeof(text));
	LogError("csstv_stattrak: %s %s", status ? "HTTP" : "sin conexión", status ? text : error);
}

/** La clase del arma como la guarda la base: Game_WeaponClass deja todos los cuchillos en weapon_knife, pero el
 *  StatTrak y el nombre de un cuchillo de la tienda van con su clase (weapon_knife_karambit). */
void OwnClass(int client, int weapon, char[] cls, int maxlen)
{
	Game_WeaponClass(weapon, cls, maxlen);
	if (IsKnife(cls) && g_iKnifeDef[client] != 0 && GetEntProp(weapon, Prop_Send, "m_iItemDefinitionIndex") == g_iKnifeDef[client])
		strcopy(cls, maxlen, g_sKnifeCls[client]);
}

bool IsKnife(const char[] cls)
{
	return StrContains(cls, "weapon_knife") == 0 || StrEqual(cls, "weapon_bayonet");
}

/** El arma se la dio este plugin a este jugador (con su skin, su nombre o su StatTrak). */
bool Mine(int client, int weapon)
{
	return weapon > MaxClients && weapon <= MAX_ENT && g_iSigRef[weapon] == EntIndexToEntRef(weapon)
	    && g_iSigOwner[weapon] == GetClientUserId(client);
}

// ---------------------------------------------------------------------------------------------------------------
// Base
// ---------------------------------------------------------------------------------------------------------------

bool RpcUrl(const char[] fn, char[] url, int len)
{
	if (g_cvApiUrl == null || g_cvApiKey == null || g_cvToken == null)
		return false;
	if (g_cvSend != null && !g_cvSend.BoolValue)
		return false;
	g_cvApiUrl.GetString(url, len);
	int rpc = StrContains(url, "/rpc/", false);
	if (rpc == -1)
		return false;
	url[rpc + 5] = '\0';
	StrCat(url, len, fn);
	return true;
}

/** Arma el pedido con el token del servidor. steam vacío: el del jugador. */
System2HTTPRequest NewRequest(int client, const char[] fn, const char[] steamOverride, const char[] extra, System2HTTPResponseCallback cb)
{
	if (!Active() || !IsClientInGame(client) || IsClientSourceTV(client))
		return null;
	char steam[32];
	if (steamOverride[0])
		strcopy(steam, sizeof(steam), steamOverride);
	else if (g_sSteamTest[client][0])
		strcopy(steam, sizeof(steam), g_sSteamTest[client]);
	else if (IsFakeClient(client) || !GetClientAuthId(client, AuthId_SteamID64, steam, sizeof(steam)))
		return null;
	char url[256], key[512], token[128], body[1280];
	if (!RpcUrl(fn, url, sizeof(url)))
		return null;
	g_cvApiKey.GetString(key, sizeof(key));
	g_cvToken.GetString(token, sizeof(token));
	Format(body, sizeof(body), "{\"p_token\":\"%s\",\"p_steam\":\"%s\"%s}", token, steam, extra);

	System2HTTPRequest req = new System2HTTPRequest(cb, "%s", url);
	req.SetHeader("apikey", "%s", key);
	req.SetHeader("Authorization", "Bearer %s", key);
	req.SetHeader("Content-Type", "application/json");
	req.SetUserAgent("CMLeague-Skins/%s", PLUGIN_VERSION);
	req.SetData("%s", body);
	req.Timeout = 15;
	req.Any = GetClientUserId(client);
	return req;
}

void Request(int client, const char[] steam)
{
	System2HTTPRequest req = NewRequest(client, "csstv_loadout", steam, "", OnResponse);
	if (req == null)
		return;
	g_fAsked[client] = GetGameTime();
	req.POST();
	delete req;
}

void RequestSet(int client, const char[] slot, const char[] item)
{
	char extra[192];
	Format(extra, sizeof(extra), ",\"p_slot\":\"%s\",\"p_item\":\"%s\"", slot, item);
	char steam[32];
	if (!g_sSteamTest[client][0] && !GetClientAuthId(client, AuthId_SteamID64, steam, sizeof(steam)))
	{
		PrintToChat(client, " \x07[CMLeague]\x01 Steam todavía no confirmó tu cuenta: prueba de nuevo en unos segundos.");
		return;
	}
	System2HTTPRequest req = NewRequest(client, "csstv_loadout_set", "", extra, OnResponse);
	if (req == null)
	{
		PrintToChat(client, " \x07[CMLeague]\x01 No se pudo guardar: este servidor no está conectado a la web.");
		return;
	}
	req.POST();
	delete req;
}

public void OnResponse(bool success, const char[] error, System2HTTPRequest request, System2HTTPResponse response, HTTPRequestMethod method)
{
	int client = GetClientOfUserId(request.Any);
	if (!client)
		return;
	int status = success && response != null ? response.StatusCode : 0;
	int len = response != null ? response.ContentLength + 1 : 1;
	if (len < 2)
		len = 2;
	char[] text = new char[len];
	if (response != null)
		response.GetContent(text, len);
	if (status != 200)
	{
		char msg[256];
		strcopy(msg, sizeof(msg), status ? text : error);
		LogError("csstv_loadout: %s %s", status ? "HTTP" : "sin conexión", msg);
		if (StrContains(msg, "no tiene una ficha") != -1)
			PrintToChat(client, " \x07[CMLeague]\x01 Tu SteamID no tiene una ficha en la web: vincúlala para usar la tienda.");
		else if (StrContains(msg, "siendo VIP") != -1)
			PrintToChat(client, " \x07[CMLeague]\x01 Las skins se usan siendo VIP.");
		return;
	}
	Load(client, text);
	if (IsPlayerAlive(client))
		ApplyAll(client);
}

/** La respuesta: un arreglo JSON de líneas ("K 507 weapon_knife_karambit", …). */
void Load(int client, const char[] json)
{
	Reset(client);
	g_bLoaded[client] = true;
	char line[256];
	int n = 0;
	bool inStr = false, esc = false;
	for (int i = 0; json[i] != '\0'; i++)
	{
		char ch = json[i];
		if (!inStr)
		{
			if (ch == '"')
			{
				inStr = true;
				n = 0;
			}
			continue;
		}
		if (esc)
		{
			esc = false;
			if (ch == 'n')
				ch = ' ';
			if (n < sizeof(line) - 1)
				line[n++] = ch;
			continue;
		}
		if (ch == '\\')
		{
			esc = true;
			continue;
		}
		if (ch == '"')
		{
			inStr = false;
			line[n] = '\0';
			AddLine(client, line);
			continue;
		}
		if (n < sizeof(line) - 1)
			line[n++] = ch;
	}
}

void AddLine(int client, const char[] line)
{
	char p[5][64];
	int parts = ExplodeString(line, " ", p, sizeof(p), sizeof(p[]), true);
	if (parts < 3)
		return;
	if (StrEqual(p[0], "K"))
	{
		g_iKnifeDef[client] = StringToInt(p[1]);
		strcopy(g_sKnifeCls[client], sizeof(g_sKnifeCls[]), p[2]);
	}
	else if (StrEqual(p[0], "S") && parts >= 5)
	{
		char v[64];
		Format(v, sizeof(v), "%s %s %s", p[2], p[3], p[4]);
		g_hSkins[client].SetString(p[1], v);
	}
	else if (StrEqual(p[0], "T"))
	{
		// Las kills que este servidor todavía no mandó también cuentan.
		int pend;
		g_hPending[client].GetValue(p[1], pend);
		g_hStat[client].SetValue(p[1], StringToInt(p[2]) + pend);
	}
	else if (StrEqual(p[0], "N"))
	{
		int at = 2 + strlen(p[1]) + 1;   // "N <clase> " y el resto es el nombre, con espacios
		if (at < strlen(line))
			g_hNames[client].SetString(p[1], line[at]);
	}
	else if (StrEqual(p[0], "X") && parts >= 4)
	{
		int pos = StringToInt(p[2]);
		if (pos < 0 || pos > 3)
			return;
		char cur[48], kits[4][12];
		if (!g_hStickers[client].GetString(p[1], cur, sizeof(cur)))
			strcopy(cur, sizeof(cur), "0 0 0 0");
		ExplodeString(cur, " ", kits, sizeof(kits), sizeof(kits[]));
		strcopy(kits[pos], sizeof(kits[]), p[3]);
		Format(cur, sizeof(cur), "%s %s %s %s", kits[0], kits[1], kits[2], kits[3]);
		g_hStickers[client].SetString(p[1], cur);
	}
	else if (StrEqual(p[0], "k"))
		g_hOwnKnives[client].PushString(line[2]);
	else if (StrEqual(p[0], "s"))
		g_hOwnSkins[client].PushString(line[2]);
}

// ---------------------------------------------------------------------------------------------------------------
// Aplicar
// ---------------------------------------------------------------------------------------------------------------

public void Event_PlayerSpawn(Event event, const char[] name, bool dontBroadcast)
{
	int client = GetClientOfUserId(event.GetInt("userid"));
	if (client && Active())
		CreateTimer(0.2, T_Apply, GetClientUserId(client), TIMER_FLAG_NO_MAPCHANGE);
}

public Action T_Apply(Handle t, int userid)
{
	int client = GetClientOfUserId(userid);
	if (client && IsClientInGame(client) && IsPlayerAlive(client))
		ApplyAll(client);
	return Plugin_Stop;
}

void ApplyAll(int client)
{
	if (!g_bLoaded[client])
		return;
	ApplyKnife(client);
	int max = GetEntPropArraySize(client, Prop_Send, "m_hMyWeapons");
	for (int i = 0; i < max; i++)
	{
		int w = GetEntPropEnt(client, Prop_Send, "m_hMyWeapons", i);
		if (w <= MaxClients || !IsValidEntity(w))
			continue;
		ApplySkin(client, w, true);
		w = GetEntPropEnt(client, Prop_Send, "m_hMyWeapons", i);
		char cls[48];
		int kills;
		if (w > MaxClients && IsValidEntity(w) && Mine(client, w))   // el contador, por si subió en otro servidor
		{
			OwnClass(client, w, cls, sizeof(cls));
			if (g_hStat[client].GetValue(cls, kills) && GetEntProp(w, Prop_Send, "m_nFallbackStatTrak") != kills)
				SetEntProp(w, Prop_Send, "m_nFallbackStatTrak", kills);
		}
	}
}

/** El cuchillo elegido, o el de siempre si sacó el suyo. */
void ApplyKnife(int client)
{
	int knife = GetPlayerWeaponSlot(client, CS_SLOT_KNIFE);
	if (knife == -1)
		return;
	char cls[48];
	strcopy(cls, sizeof(cls), g_sKnifeCls[client]);
	int def = GetEntProp(knife, Prop_Send, "m_iItemDefinitionIndex");
	if (g_iKnifeDef[client] == 0)
	{
		if (def == 42 || def == 59)   // ya tiene el de siempre (CT o T)
			return;
		strcopy(cls, sizeof(cls), GetClientTeam(client) == CS_TEAM_T ? "weapon_knife_t" : "weapon_knife");
	}
	else if (def == g_iKnifeDef[client] && !NeedsSkin(client, knife, cls))
		return;

	bool active = GetEntPropEnt(client, Prop_Send, "m_hActiveWeapon") == knife;
	g_bGiving[client] = true;
	RemovePlayerItem(client, knife);
	AcceptEntityInput(knife, "Kill");
	int nk = GivePlayerItem(client, cls);
	if (nk != -1)
	{
		PutSkin(client, nk, cls);
		EquipPlayerWeapon(client, nk);
		if (active)
			SetEntPropEnt(client, Prop_Send, "m_hActiveWeapon", nk);
	}
	g_bGiving[client] = false;
}

/** Todo lo que se le pone a un arma de esa clase (skin, StatTrak, nombre y stickers), resumido en un número: si cambia
 *  algo en la web, el arma se vuelve a dar. Las kills no entran (suben solas). 0: nada. */
int Wanted(int client, const char[] cls)
{
	char all[192], v[64];
	if (g_hSkins[client].GetString(cls, v, sizeof(v)))
		StrCat(all, sizeof(all), v);
	int kills;
	if (g_hStat[client].GetValue(cls, kills))
		StrCat(all, sizeof(all), "|T");
	if (g_hNames[client].GetString(cls, v, sizeof(v)))
	{
		StrCat(all, sizeof(all), "|N");
		StrCat(all, sizeof(all), v);
	}
	if (HasPTaH() && g_hStickers[client].GetString(cls, v, sizeof(v)))
	{
		StrCat(all, sizeof(all), "|X");
		StrCat(all, sizeof(all), v);
	}
	if (!all[0])
		return 0;
	int h = 5381;
	for (int i = 0; all[i] != '\0'; i++)
		h = ((h << 5) + h) ^ all[i];
	return h == 0 ? 1 : h;
}

bool NeedsSkin(int client, int weapon, const char[] cls)
{
	int have;
	if (weapon <= MAX_ENT && g_iSigRef[weapon] == EntIndexToEntRef(weapon))
		have = g_iSig[weapon];
	else
		have = GetEntProp(weapon, Prop_Send, "m_nFallbackPaintKit") != 0 ? -1 : 0;
	return Wanted(client, cls) != have;
}

/** Pone la skin, el StatTrak, el nombre y los stickers en un arma recién dada (antes de que el juego la mande a los
 *  jugadores). */
void PutSkin(int client, int weapon, const char[] cls)
{
	char v[64], p[3][16];
	bool skin = g_hSkins[client].GetString(cls, v, sizeof(v)) && ExplodeString(v, " ", p, sizeof(p), sizeof(p[])) >= 3;
	int kills;
	bool stat = g_hStat[client].GetValue(cls, kills);
	char name[64];
	bool named = g_hNames[client].GetString(cls, name, sizeof(name));
	char st[48], kits[4][12];
	bool stickers = HasPTaH() && g_hStickers[client].GetString(cls, st, sizeof(st))
	                && ExplodeString(st, " ", kits, sizeof(kits), sizeof(kits[])) == 4;
	if (weapon <= MAX_ENT)
	{
		g_iSig[weapon] = Wanted(client, cls);
		g_iSigRef[weapon] = EntIndexToEntRef(weapon);
		g_iSigOwner[weapon] = GetClientUserId(client);
	}
	if (!skin && !stat && !named && !stickers)
		return;
	int account = GetSteamAccountID(client);
	SetEntProp(weapon, Prop_Send, "m_iItemIDLow", -1);
	SetEntProp(weapon, Prop_Send, "m_iItemIDHigh", 0);
	if (skin)
	{
		SetEntProp(weapon, Prop_Send, "m_nFallbackPaintKit", StringToInt(p[0]));
		SetEntPropFloat(weapon, Prop_Send, "m_flFallbackWear", StringToFloat(p[1]));
		SetEntProp(weapon, Prop_Send, "m_nFallbackSeed", StringToInt(p[2]));
	}
	SetEntProp(weapon, Prop_Send, "m_nFallbackStatTrak", stat ? kills : -1);
	if (IsKnife(cls))
		SetEntProp(weapon, Prop_Send, "m_iEntityQuality", 3);   // ★
	else if (stat)
		SetEntProp(weapon, Prop_Send, "m_iEntityQuality", 9);   // StatTrak™
	if (named)
		SetEntPropString(weapon, Prop_Send, "m_szCustomName", name);
	if (stickers)
	{
		CEconItemView item = PTaH_GetEconItemViewFromEconEntity(weapon);
		CAttributeList attrs = item ? item.NetworkedDynamicAttributesForDemos : view_as<CAttributeList>(0);
		if (attrs)
			for (int pos = 0; pos < 4; pos++)
			{
				int kit = StringToInt(kits[pos]);
				if (kit <= 0)
					continue;
				attrs.SetOrAddAttributeValue(113 + 4 * pos, kit);       // sticker slot N id
				attrs.SetOrAddAttributeValue(114 + 4 * pos, 0.0);       // sticker slot N wear: nuevo
			}
	}
	if (account)
	{
		SetEntProp(weapon, Prop_Send, "m_iAccountID", account);
		SetEntProp(weapon, Prop_Send, "m_OriginalOwnerXuidLow", account);
		SetEntProp(weapon, Prop_Send, "m_OriginalOwnerXuidHigh", 17825793);   // 0x01100001: cuenta individual de Steam
	}
}

/** Un arma que agarra: si es nueva (nadie la tuvo) y tiene skin para esa clase, se la vuelve a dar con la skin. */
public void OnWeaponEquipPost(int client, int weapon)
{
	if (!Active() || g_bGiving[client] || !g_bLoaded[client] || weapon <= MaxClients)
		return;
	DataPack dp = new DataPack();
	dp.WriteCell(GetClientUserId(client));
	dp.WriteCell(EntIndexToEntRef(weapon));
	RequestFrame(F_Equip, dp);
}

public void F_Equip(DataPack dp)
{
	dp.Reset();
	int client = GetClientOfUserId(dp.ReadCell());
	int weapon = EntRefToEntIndex(dp.ReadCell());
	delete dp;
	if (!client || weapon == INVALID_ENT_REFERENCE || !IsPlayerAlive(client))
		return;
	if (GetEntPropEnt(weapon, Prop_Send, "m_hOwnerEntity") != client)
		return;
	ApplySkin(client, weapon, false);
}

void ApplySkin(int client, int weapon, bool spawn)
{
	char cls[48];
	Game_WeaponClass(weapon, cls, sizeof(cls));
	if (IsKnife(cls) || StrEqual(cls, "weapon_c4")
	    || Game_IsGrenadeClass(cls) || StrEqual(cls, "weapon_taser") || StrEqual(cls, "weapon_healthshot"))
		return;   // el cuchillo va aparte (ApplyKnife)
	if (!NeedsSkin(client, weapon, cls))
		return;
	if (Mine(client, weapon))   // ya era suya, de este plugin: cambió algo en la web
	{
		Regive(client, weapon, cls);
		return;
	}
	// Un arma que ya fue de otro (tirada o de un muerto) queda con la skin de su dueño, como en CS:GO.
	int prev = HasEntProp(weapon, Prop_Send, "m_hPrevOwner") ? GetEntPropEnt(weapon, Prop_Send, "m_hPrevOwner") : -1;
	if (!spawn && prev != -1 && prev != client)
		return;
	if (GetEntProp(weapon, Prop_Send, "m_nFallbackPaintKit") != 0 && prev != client)
		return;
	Regive(client, weapon, cls);
}

/** Vuelve a dar el arma con la skin, con las mismas balas. */
void Regive(int client, int weapon, const char[] cls)
{
	int clip = GetEntProp(weapon, Prop_Send, "m_iClip1");
	int reserve = HasEntProp(weapon, Prop_Send, "m_iPrimaryReserveAmmoCount") ? GetEntProp(weapon, Prop_Send, "m_iPrimaryReserveAmmoCount") : -1;
	bool active = GetEntPropEnt(client, Prop_Send, "m_hActiveWeapon") == weapon;
	g_bGiving[client] = true;
	RemovePlayerItem(client, weapon);
	AcceptEntityInput(weapon, "Kill");
	int nw = GivePlayerItem(client, cls);
	if (nw != -1)
	{
		PutSkin(client, nw, cls);
		if (clip >= 0)
			SetEntProp(nw, Prop_Send, "m_iClip1", clip);
		if (reserve >= 0)
			SetEntProp(nw, Prop_Send, "m_iPrimaryReserveAmmoCount", reserve);
		if (active)
			FakeClientCommandEx(client, "use %s", cls);
	}
	g_bGiving[client] = false;
}

// ---------------------------------------------------------------------------------------------------------------
// Menús
// ---------------------------------------------------------------------------------------------------------------

bool CanUseMenu(int client)
{
	if (!client || !Active())
		return false;
	if (!g_bLoaded[client])
	{
		PrintToChat(client, " \x07[CMLeague]\x01 Todavía no llegó lo tuyo de la web. Prueba en unos segundos.");
		Request(client, "");
		return false;
	}
	return true;
}

public Action Cmd_Knife(int client, int args)
{
	if (!CanUseMenu(client))
		return Plugin_Handled;
	Menu m = new Menu(Menu_Knife);
	m.SetTitle("Tu cuchillo");
	m.AddItem("", g_iKnifeDef[client] == 0 ? "El de siempre (puesto)" : "El de siempre");
	char row[128], p[3][64], label[96];
	for (int i = 0; i < g_hOwnKnives[client].Length; i++)
	{
		g_hOwnKnives[client].GetString(i, row, sizeof(row));
		int bar = FindCharInString(row, '|');
		if (bar == -1 || ExplodeString(row, " ", p, sizeof(p), sizeof(p[]), true) < 3)
			continue;
		bool on = StrEqual(p[1], g_sKnifeCls[client]);
		Format(label, sizeof(label), "%s%s", row[bar + 1], on ? " (puesto)" : "");
		m.AddItem(p[0], label);
	}
	if (g_hOwnKnives[client].Length == 0)
		PrintToChat(client, " \x07[CMLeague]\x01 Los cuchillos se compran con puntos en la tienda de la web.");
	m.Display(client, 30);
	return Plugin_Handled;
}

public int Menu_Knife(Menu m, MenuAction action, int client, int item)
{
	if (action == MenuAction_End)
		delete m;
	else if (action == MenuAction_Select)
	{
		char id[64];
		m.GetItem(item, id, sizeof(id));
		RequestSet(client, "knife", id);
	}
	return 0;
}

public Action Cmd_Ws(int client, int args)
{
	if (!CanUseMenu(client))
		return Plugin_Handled;
	if (g_hOwnSkins[client].Length == 0)
	{
		PrintToChat(client, " \x07[CMLeague]\x01 Las skins son VIP: se compran una por una en la tienda de la web.");
		return Plugin_Handled;
	}
	Menu m = new Menu(Menu_WsWeapon);
	m.SetTitle("Skins: elige el arma");
	StringMap seen = new StringMap();
	char row[128], p[3][64];
	for (int i = 0; i < g_hOwnSkins[client].Length; i++)
	{
		g_hOwnSkins[client].GetString(i, row, sizeof(row));
		if (ExplodeString(row, " ", p, sizeof(p), sizeof(p[]), true) < 3)
			continue;
		int dummy;
		if (seen.GetValue(p[1], dummy))
			continue;
		seen.SetValue(p[1], 1);
		int bar = FindCharInString(row, '|');
		char label[64];
		if (bar != -1)
			strcopy(label, sizeof(label), row[bar + 1]);
		else
			strcopy(label, sizeof(label), p[1]);
		int sep = StrContains(label, " | ");
		if (sep != -1)
			label[sep] = '\0';   // "AK-47 | Asiimov" → "AK-47"
		m.AddItem(p[1], label);
	}
	delete seen;
	m.Display(client, 30);
	return Plugin_Handled;
}

public int Menu_WsWeapon(Menu m, MenuAction action, int client, int item)
{
	if (action == MenuAction_End)
		delete m;
	else if (action == MenuAction_Select)
	{
		m.GetItem(item, g_sMenuClass[client], sizeof(g_sMenuClass[]));
		ShowSkins(client);
	}
	return 0;
}

void ShowSkins(int client)
{
	Menu m = new Menu(Menu_WsSkin);
	m.SetTitle("Skins");
	char cur[64], curKit[16];
	if (g_hSkins[client].GetString(g_sMenuClass[client], cur, sizeof(cur)))
		SplitString(cur, " ", curKit, sizeof(curKit));
	m.AddItem("", curKit[0] ? "Sin skin" : "Sin skin (puesta)");
	char row[128], p[3][64], label[96];
	for (int i = 0; i < g_hOwnSkins[client].Length; i++)
	{
		g_hOwnSkins[client].GetString(i, row, sizeof(row));
		if (ExplodeString(row, " ", p, sizeof(p), sizeof(p[]), true) < 3 || !StrEqual(p[1], g_sMenuClass[client]))
			continue;
		int bar = FindCharInString(row, '|');
		char kit[16];
		strcopy(kit, sizeof(kit), p[2]);
		int kb = FindCharInString(kit, '|');
		if (kb != -1)
			kit[kb] = '\0';
		if (bar != -1)
			strcopy(label, sizeof(label), row[bar + 1]);
		else
			strcopy(label, sizeof(label), p[0]);
		if (StrEqual(kit, curKit))
			StrCat(label, sizeof(label), " (puesta)");
		m.AddItem(p[0], label);
	}
	m.ExitBackButton = true;
	m.Display(client, 30);
}

public int Menu_WsSkin(Menu m, MenuAction action, int client, int item)
{
	if (action == MenuAction_End)
		delete m;
	else if (action == MenuAction_Cancel && item == MenuCancel_ExitBack)
		Cmd_Ws(client, 0);
	else if (action == MenuAction_Select)
	{
		char id[64];
		m.GetItem(item, id, sizeof(id));
		RequestSet(client, g_sMenuClass[client], id);
	}
	return 0;
}

// ---------------------------------------------------------------------------------------------------------------
// Pruebas
// ---------------------------------------------------------------------------------------------------------------

public Action Cmd_Fake(int args)
{
	char buf[16], lines[2048];
	GetCmdArg(1, buf, sizeof(buf));
	int client = GetClientOfUserId(StringToInt(buf));
	if (!client)
		return Plugin_Handled;
	GetCmdArg(2, lines, sizeof(lines));
	char json[2304];
	strcopy(json, sizeof(json), "[\"");
	ReplaceString(lines, sizeof(lines), ";", "\",\"");
	StrCat(json, sizeof(json), lines);
	StrCat(json, sizeof(json), "\"]");
	Load(client, json);
	g_bTest[client] = IsFakeClient(client);
	LogMessage("cml_skins_fake: %N cuchillo %d (%s), %d skins puestas, %d cuchillos y %d skins suyas, %d nombres, %d StatTrak, %d con stickers (PTaH %d)", client,
	           g_iKnifeDef[client], g_sKnifeCls[client], g_hSkins[client].Size, g_hOwnKnives[client].Length, g_hOwnSkins[client].Length,
	           g_hNames[client].Size, g_hStat[client].Size, g_hStickers[client].Size, HasPTaH());
	if (IsPlayerAlive(client))
		ApplyAll(client);
	return Plugin_Handled;
}

public Action Cmd_Pedir(int args)
{
	char buf[16], steam[32];
	GetCmdArg(1, buf, sizeof(buf));
	GetCmdArg(2, steam, sizeof(steam));
	int client = GetClientOfUserId(StringToInt(buf));
	if (client)
	{
		strcopy(g_sSteamTest[client], sizeof(g_sSteamTest[]), steam);   // también para guardar y para la recarga de cada ronda
		Request(client, "");
	}
	return Plugin_Handled;
}

public Action Cmd_Estado(int args)
{
	char buf[16], cls[48], ent[48];
	GetCmdArg(1, buf, sizeof(buf));
	int client = GetClientOfUserId(StringToInt(buf));
	if (!client || !IsPlayerAlive(client))
		return Plugin_Handled;
	int max = GetEntPropArraySize(client, Prop_Send, "m_hMyWeapons");
	for (int i = 0; i < max; i++)
	{
		int w = GetEntPropEnt(client, Prop_Send, "m_hMyWeapons", i);
		if (w <= MaxClients || !IsValidEntity(w))
			continue;
		GetEntityClassname(w, ent, sizeof(ent));
		Game_WeaponClass(w, cls, sizeof(cls));
		LogMessage("cml_skins_estado: %N %s (%s) índice %d skin %d desgaste %.4f semilla %d balas %d", client, cls, ent,
		           GetEntProp(w, Prop_Send, "m_iItemDefinitionIndex"), GetEntProp(w, Prop_Send, "m_nFallbackPaintKit"),
		           GetEntPropFloat(w, Prop_Send, "m_flFallbackWear"), GetEntProp(w, Prop_Send, "m_nFallbackSeed"), GetEntProp(w, Prop_Send, "m_iClip1"));
		char name[64], st[64];
		GetEntPropString(w, Prop_Send, "m_szCustomName", name, sizeof(name));
		if (HasPTaH())
		{
			CEconItemView item = PTaH_GetEconItemViewFromEconEntity(w);
			CAttributeList attrs = item ? item.NetworkedDynamicAttributesForDemos : view_as<CAttributeList>(0);
			for (int pos = 0; pos < 4 && attrs; pos++)
			{
				CEconItemAttribute a = attrs.GetAttributeByDefIndex(113 + 4 * pos);
				Format(st, sizeof(st), "%s%s%d", st, pos ? " " : "", a ? view_as<int>(a.Value) : 0);
			}
		}
		else
			strcopy(st, sizeof(st), "sin PTaH");
		LogMessage("cml_skins_estado:   nombre \"%s\" StatTrak %d calidad %d stickers [%s] suya %d", name,
		           GetEntProp(w, Prop_Send, "m_nFallbackStatTrak"), GetEntProp(w, Prop_Send, "m_iEntityQuality"), st, Mine(client, w));
	}
	return Plugin_Handled;
}
