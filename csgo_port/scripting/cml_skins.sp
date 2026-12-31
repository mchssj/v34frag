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
 * - Desde la 1.2.3 (Daniel, 2026-12-18) los menús siguen abiertos después de elegir, en la misma página, y !ws dice qué
 *   skins son de un cuchillo que no tiene o no lleva puesto: solo se ven con ese cuchillo.
 * - Desde la 1.3.0 (plan docs/bitacora/2026-12-18-csgo-guantes, replanteo 192): los guantes, solo VIP y un par para T y CT.
 *   Al aparecer, después del cuchillo y las armas, se crea un wearable_item con el tipo, el acabado, el desgaste y la
 *   semilla, se vacía el modelo de brazos del mapa (con él no se ven) y se vuelve a sacar el arma. !gloves: elegir el tipo
 *   y después el acabado. cml_gloves "0" apaga solo los guantes.
 * - Desde la 1.4.0 (bitácora 2026-12-31-csgo-primeras-partidas): !usp / !p2000 y !m4a1 / !m4a4 eligen la variante. La
 *   pistola se cambia al aparecer y las dos al comprarlas. No es de la tienda: sirve a todos, también con cml_skins "0".
 *   Desde la 1.5.0 (Daniel, 2026-12-31) solo se eligen en el calentamiento y en la primera ronda de cada mitad, el juego
 *   cobra el precio de la que te toca, y !m4 compra la M4A1-S con $2900 (el menú del juego muestra la M4A4 y pide 3100).
 * - Desde la 1.4.1 (Daniel, 2026-12-31) un arma queda para siempre con la skin de su primer dueño (o sin skin, si no
 *   tenía), también en las rondas siguientes: así se le puede pasar una skin a un compañero.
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
#include <clientprefs>
#include <system2>
#undef REQUIRE_EXTENSIONS
#include <PTaH>
#define REQUIRE_EXTENSIONS
#include "csstv/game.inc"

#pragma semicolon 1
#pragma newdecls required
#pragma dynamic 262144   // la respuesta de un VIP con muchas skins puede tener unos 100 KB

#define PLUGIN_VERSION "1.5.0"
#define MAX_ENT 2048
#define PRICE_M4A4 3100   // items_game.txt; la USP-S y la P2000 cuestan lo mismo
#define PRICE_M4A1S 2900
#define REOPEN_NONE  0
#define REOPEN_KNIFE 1
#define REOPEN_SKINS 2
#define REOPEN_SKINS_OFF 3   // igual, pero eligió "Sin skin": sin el aviso del cuchillo
#define REOPEN_GLOVES 4
#define REOPEN_GLOVE_TYPES 5

public Plugin myinfo =
{
	name = "CMLeague skins",
	author = "CMLeague",
	description = "Cuchillos y skins de la tienda en CS:GO",
	version = PLUGIN_VERSION,
	url = ""
};

ConVar g_cvEnabled, g_cvRefresh, g_cvGloves;
ConVar g_cvApiUrl, g_cvApiKey, g_cvToken, g_cvSend;

int g_iKnifeDef[MAXPLAYERS + 1];                   // 0: el de siempre
char g_sKnifeCls[MAXPLAYERS + 1][48];
StringMap g_hSkins[MAXPLAYERS + 1];                 // clase → "paint_kit desgaste semilla"
ArrayList g_hOwnKnives[MAXPLAYERS + 1];             // "item_id clase def|nombre"
ArrayList g_hOwnSkins[MAXPLAYERS + 1];              // "item_id clase paint_kit|nombre"
bool g_bLoaded[MAXPLAYERS + 1];
bool g_bGiving[MAXPLAYERS + 1];
char g_sMenuClass[MAXPLAYERS + 1][48];
int g_iReopen[MAXPLAYERS + 1];                     // el menú que se vuelve a abrir cuando la base guarda: REOPEN_*
int g_iReopenAt[MAXPLAYERS + 1];                   // … y desde qué opción (la página donde estaba)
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
int g_iFirstRef[MAX_ENT + 1];                      // el arma (y no otra con el mismo índice) …
int g_iFirstOwner[MAX_ENT + 1];                    // … y el userid del primero que la tuvo (1.4.1)
// Guantes (1.3.0)
int g_iGloveDef[MAXPLAYERS + 1];                   // el tipo elegido; 0: los de siempre
int g_iGloveKit[MAXPLAYERS + 1];
float g_fGloveWear[MAXPLAYERS + 1];
int g_iGloveSeed[MAXPLAYERS + 1];
ArrayList g_hOwnGloves[MAXPLAYERS + 1];             // "item_id def paint_kit|nombre"
int g_iGloveMenu[MAXPLAYERS + 1];                  // el tipo abierto en !gloves
int g_iGloveEnt[MAXPLAYERS + 1] = { INVALID_ENT_REFERENCE, ... };   // los que tiene puestos …
char g_sGloveSig[MAXPLAYERS + 1][48];              // … y qué son: si no cambió nada, no se vuelven a crear
char g_sArms[MAXPLAYERS + 1][PLATFORM_MAX_PATH];   // los brazos del mapa, para devolverlos
bool g_bGloveBody[MAXPLAYERS + 1];                 // se le cambió el cuerpo (m_nBody) y hay que devolverlo
// Variantes (1.4.0): 0 sin elegir (la que dé el juego), 1 la de silenciador, 2 la otra
// shortcut: se guarda en cada servidor (clientprefs), pasarlo a la base cuando haya más de un servidor de CS:GO
Cookie g_hCookiePistol, g_hCookieRifle;
int g_iPistol[MAXPLAYERS + 1], g_iRifle[MAXPLAYERS + 1];
int g_iBuyTick[MAXPLAYERS + 1];                    // el tick de su última compra

public void OnPluginStart()
{
	Game_Init();
	g_cvEnabled = CreateConVar("cml_skins", "1", "Cuchillos y skins de la tienda (solo CS:GO).", _, true, 0.0, true, 1.0);
	g_cvRefresh = CreateConVar("cml_skins_refresh", "20", "Segundos mínimos entre dos pedidos a la base por jugador al empezar cada ronda (lo que cambie en la web se ve desde la ronda siguiente). 0: solo al entrar.", _, true, 0.0);
	g_cvGloves = CreateConVar("cml_gloves", "1", "Guantes de la tienda. 0: apaga solo los guantes (con cml_skins 0 se apaga todo).", _, true, 0.0, true, 1.0);
	AutoExecConfig(true, "cml_skins");

	RegConsoleCmd("sm_knife", Cmd_Knife, "Elegir uno de tus cuchillos de la tienda");
	RegConsoleCmd("sm_ws", Cmd_Ws, "Elegir las skins de tus armas (VIP)");
	RegConsoleCmd("sm_gloves", Cmd_Gloves, "Elegir tus guantes de la tienda (VIP)");
	RegConsoleCmd("sm_usp", Cmd_Variant, "Jugar con la USP-S en lugar de la P2000 (queda guardado)");
	RegConsoleCmd("sm_p2000", Cmd_Variant, "Jugar con la P2000 en lugar de la USP-S (queda guardado)");
	RegConsoleCmd("sm_m4a1", Cmd_Variant, "Jugar con la M4A1-S en lugar de la M4A4 (queda guardado)");
	RegConsoleCmd("sm_m4a4", Cmd_Variant, "Jugar con la M4A4 en lugar de la M4A1-S (queda guardado)");
	RegConsoleCmd("sm_m4", Cmd_BuyM4, "Comprar la M4A1-S por $2900 (con !m4a1 elegido)");
	g_hCookiePistol = new Cookie("cml_pistola", "CS:GO: 1 USP-S, 2 P2000", CookieAccess_Private);
	g_hCookieRifle = new Cookie("cml_m4", "CS:GO: 1 M4A1-S, 2 M4A4", CookieAccess_Private);
	RegServerCmd("cml_skins_fake", Cmd_Fake, "Solo pruebas: cml_skins_fake <userid> \"<línea>;<línea>…\" (como si la base respondiera eso).");
	RegServerCmd("cml_skins_estado", Cmd_Estado, "Solo pruebas: cml_skins_estado <userid> (las armas que tiene, con su índice y su skin).");
	RegServerCmd("cml_skins_pedir", Cmd_Pedir, "Solo pruebas: cml_skins_pedir <userid> <SteamID> (pide a la base lo de ese SteamID).");

	HookEvent("player_spawn", Event_PlayerSpawn);
	HookEvent("round_start", Event_RoundStart, EventHookMode_PostNoCopy);
	HookEvent("round_end", Event_RoundEnd, EventHookMode_PostNoCopy);
	HookEvent("player_death", Event_PlayerDeath);
	HookEvent("player_death", Event_GlovesEnd);
	HookEvent("player_team", Event_GlovesEnd);
	g_cvGloves.AddChangeHook(OnGlovesChanged);
	g_cvEnabled.AddChangeHook(OnGlovesChanged);

	for (int c = 1; c <= MaxClients; c++)
	{
		g_hNames[c] = new StringMap();
		g_hStat[c] = new StringMap();
		g_hStickers[c] = new StringMap();
		g_hPending[c] = new StringMap();
		g_hSkins[c] = new StringMap();
		g_hOwnKnives[c] = new ArrayList(ByteCountToCells(128));
		g_hOwnSkins[c] = new ArrayList(ByteCountToCells(128));
		g_hOwnGloves[c] = new ArrayList(ByteCountToCells(128));
		if (IsClientInGame(c))
		{
			OnClientPutInServer(c);
			if (AreClientCookiesCached(c))
				OnClientCookiesCached(c);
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

/** Sin el plugin, nadie puede quedar con los guantes puestos ni sin los brazos del mapa. */
public void OnPluginEnd()
{
	for (int c = 1; c <= MaxClients; c++)
		if (IsClientInGame(c))
			RemoveGloves(c, true);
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
	g_iGloveDef[client] = 0;
	g_hOwnGloves[client].Clear();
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
	g_iReopen[client] = REOPEN_NONE;
	g_iGloveEnt[client] = INVALID_ENT_REFERENCE;
	g_bGloveBody[client] = false;
	g_sArms[client][0] = '\0';
	SDKHook(client, SDKHook_WeaponEquipPost, OnWeaponEquipPost);
}

public void OnClientPostAdminCheck(int client)
{
	Request(client, "");
}

public void OnClientDisconnect(int client)
{
	SendKills(client);
	RemoveGloves(client, false);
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
		PrintToChat(client, " \x04[CMLeague]\x01 Steam todavía no confirmó tu cuenta: prueba de nuevo en unos segundos.");
		return;
	}
	System2HTTPRequest req = NewRequest(client, "csstv_loadout_set", "", extra, OnSetResponse);
	if (req == null)
	{
		PrintToChat(client, " \x04[CMLeague]\x01 No se pudo guardar: este servidor no está conectado a la web.");
		return;
	}
	req.POST();
	delete req;
}

public void OnResponse(bool success, const char[] error, System2HTTPRequest request, System2HTTPResponse response, HTTPRequestMethod method)
{
	int client = GetClientOfUserId(request.Any);
	if (client)
		Receive(client, success, error, response, false);
}

/** Lo que eligió en !knife o !ws: con lo guardado ya puesto, se le vuelve a abrir el menú donde estaba. */
public void OnSetResponse(bool success, const char[] error, System2HTTPRequest request, System2HTTPResponse response, HTTPRequestMethod method)
{
	int client = GetClientOfUserId(request.Any);
	if (!client)
		return;
	int reopen = g_iReopen[client];
	g_iReopen[client] = REOPEN_NONE;
	if (!Receive(client, success, error, response, true))
		return;
	if (reopen == REOPEN_SKINS)
		KnifeSkinHint(client, g_sMenuClass[client]);
	if (GetClientMenu(client) != MenuSource_None)   // ya abrió otro: no se lo tapa
		return;
	if (reopen == REOPEN_KNIFE)
		ShowKnives(client, g_iReopenAt[client]);
	else if (reopen == REOPEN_SKINS || reopen == REOPEN_SKINS_OFF)
		ShowSkins(client, g_iReopenAt[client]);
	else if (reopen == REOPEN_GLOVES)
		ShowGloves(client, g_iReopenAt[client]);
	else if (reopen == REOPEN_GLOVE_TYPES)
		ShowGloveTypes(client, g_iReopenAt[client]);
}

/** true si la base respondió bien. saving: lo pidió el jugador desde un menú, así que siempre se le dice si falló. */
bool Receive(int client, bool success, const char[] error, System2HTTPResponse response, bool saving)
{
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
			PrintToChat(client, " \x04[CMLeague]\x01 Vincula tu cuenta de Steam en cmleague.lat (Mi perfil > Vinculación) para usar la tienda.");
		else if (StrContains(msg, "siendo VIP") != -1)
			PrintToChat(client, " \x04[CMLeague]\x01 %s se usan siendo VIP.", StrContains(msg, "guantes") != -1 ? "Los guantes" : "Las skins");
		else if (saving)
			PrintToChat(client, " \x04[CMLeague]\x01 No se pudo guardar. Prueba de nuevo en unos segundos.");
		return false;
	}
	Load(client, text);
	if (IsPlayerAlive(client))
		ApplyAll(client);
	return true;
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
	else if (StrEqual(p[0], "G") && parts >= 5)
	{
		g_iGloveDef[client] = StringToInt(p[1]);
		g_iGloveKit[client] = StringToInt(p[2]);
		g_fGloveWear[client] = StringToFloat(p[3]);
		g_iGloveSeed[client] = StringToInt(p[4]);
	}
	else if (StrEqual(p[0], "g"))
		g_hOwnGloves[client].PushString(line[2]);
}

// ---------------------------------------------------------------------------------------------------------------
// Aplicar
// ---------------------------------------------------------------------------------------------------------------

public void Event_PlayerSpawn(Event event, const char[] name, bool dontBroadcast)
{
	int client = GetClientOfUserId(event.GetInt("userid"));
	if (!client)
		return;
	RemoveGloves(client, false);   // al aparecer el juego vuelve a poner los brazos del mapa: se arman de nuevo
	g_sArms[client][0] = '\0';
	if (Game_IsCSGO())
		CreateTimer(0.2, T_Apply, GetClientUserId(client), TIMER_FLAG_NO_MAPCHANGE);
}

public Action T_Apply(Handle t, int userid)
{
	int client = GetClientOfUserId(userid);
	if (client && IsClientInGame(client) && IsPlayerAlive(client))
	{
		PreferPistol(client);
		if (Active())
			ApplyAll(client);
	}
	return Plugin_Stop;
}

// ---------------------------------------------------------------------------------------------------------------
// USP-S o P2000, M4A1-S o M4A4 (1.4.0)
// ---------------------------------------------------------------------------------------------------------------

public void OnClientConnected(int client)
{
	g_iPistol[client] = 0;
	g_iRifle[client] = 0;
	g_iBuyTick[client] = -1;
}

public void OnClientCookiesCached(int client)
{
	g_iPistol[client] = g_hCookiePistol.GetInt(client);
	g_iRifle[client] = g_hCookieRifle.GetInt(client);
}

public Action Cmd_Variant(int client, int args)
{
	if (!client || !Game_IsCSGO())
		return Plugin_Handled;
	bool warmup = InWarmup();
	ConVar first = FindConVar("csstv_first_round");
	if (!warmup && first != null && !first.BoolValue)
	{
		PrintToChat(client, " \x04[CMLeague]\x01 Ese comando solo se puede usar en el \x04calentamiento\x01 y en la \x04primera ronda de cada mitad\x01.");
		return Plugin_Handled;
	}
	char cmd[16];
	GetCmdArg(0, cmd, sizeof(cmd));
	bool usp = StrEqual(cmd, "sm_usp", false), m4a1 = StrEqual(cmd, "sm_m4a1", false);
	bool pistol = usp || StrEqual(cmd, "sm_p2000", false);
	int want = usp || m4a1 ? 1 : 2;
	if (pistol)
		g_iPistol[client] = want;
	else
		g_iRifle[client] = want;
	bool saved = AreClientCookiesCached(client);
	if (saved)
		(pistol ? g_hCookiePistol : g_hCookieRifle).SetInt(client, want);
	PrintToChat(client, " \x04[CMLeague]\x01 %s \x04%s\x01. %s", pistol ? "Tu pistola de CT:" : "Tu M4:",
	            pistol ? (usp ? "USP-S" : "P2000") : (m4a1 ? "M4A1-S" : "M4A4"),
	            saved ? "Queda guardada." : "Vale hasta que salgas: todavía no se pudo guardar.");
	if (usp)
		PrintToChat(client, " \x04[CMLeague]\x01 El menú de compra sigue mostrando la P2000: cómprala y te damos la USP-S.");
	else if (m4a1)
		PrintToChat(client, " \x04[CMLeague]\x01 El menú de compra sigue mostrando la M4A4: cómprala y te damos la M4A1-S por $%d. Si no te alcanza para el menú, escribe \x04!m4\x01.", PRICE_M4A1S);
	// Se cambia ya: en el calentamiento las dos (son gratis); en la partida, solo la pistola y mientras están todos quietos.
	if (IsPlayerAlive(client) && (warmup || GameRules_GetProp("m_bFreezePeriod")))
	{
		PreferPistol(client);
		if (warmup)
			PreferSlot(client, CS_SLOT_PRIMARY);
	}
	return Plugin_Handled;
}

bool InWarmup()
{
	ConVar cv = FindConVar("csstv_state");
	char state[32];
	if (cv != null)
		cv.GetString(state, sizeof(state));
	return cv == null || StrEqual(state, "calentamiento");   // sin el reporter no hay partida
}

/** !m4: la compra de siempre (el juego revisa la zona, el tiempo, la plata y la ronda de cuchillo) sin pasar por el menú. */
public Action Cmd_BuyM4(int client, int args)
{
	if (!client || !Game_IsCSGO())
		return Plugin_Handled;
	if (g_iRifle[client] != 1)
	{
		PrintToChat(client, " \x04[CMLeague]\x01 \x04!m4\x01 compra la M4A1-S, y no la tienes elegida. Escribe \x04!m4a1\x01 en el calentamiento o en la primera ronda de cada mitad.");
		return Plugin_Handled;
	}
	if (GetClientTeam(client) != CS_TEAM_CT || !IsPlayerAlive(client))
	{
		PrintToChat(client, " \x04[CMLeague]\x01 La M4A1-S solo la compran los CT vivos.");
		return Plugin_Handled;
	}
	if (GetEntProp(client, Prop_Send, "m_iAccount") < PRICE_M4A1S)
	{
		PrintToChat(client, " \x04[CMLeague]\x01 No te alcanza: la M4A1-S cuesta $%d.", PRICE_M4A1S);
		return Plugin_Handled;
	}
	int had = GetPlayerWeaponSlot(client, CS_SLOT_PRIMARY);
	char cls[48];
	if (had != -1)
	{
		Game_WeaponClass(had, cls, sizeof(cls));
		if (StrEqual(cls, "weapon_m4a1_silencer"))
		{
			PrintToChat(client, " \x04[CMLeague]\x01 Ya tienes una M4A1-S.");
			return Plugin_Handled;
		}
	}
	int before = GetEntProp(client, Prop_Send, "m_iAccount");
	FakeClientCommand(client, "buy m4a1");
	if (GetEntProp(client, Prop_Send, "m_iAccount") == before)
		PrintToChat(client, " \x04[CMLeague]\x01 Ahora no se puede comprar: tienes que estar en la zona y en el tiempo de compra, y no tener ya una M4.");
	return Plugin_Handled;
}

/** El menú muestra siempre la M4A4: se cobra lo que cuesta la que le va a tocar. */
public Action CS_OnGetWeaponPrice(int client, const char[] weapon, int &price)
{
	if (!Game_IsCSGO() || client < 1 || client > MaxClients || StrContains(weapon, "m4a1") == -1 || !g_iRifle[client])
		return Plugin_Continue;
	price = g_iRifle[client] == 1 ? PRICE_M4A1S : PRICE_M4A4;
	return Plugin_Changed;
}

/** La clase que prefiere en lugar de esa. false: se queda con la que tiene. */
bool Preferred(int client, const char[] cls, char[] out, int len)
{
	if (StrEqual(cls, "weapon_hkp2000") && g_iPistol[client] == 1)
		strcopy(out, len, "weapon_usp_silencer");
	else if (StrEqual(cls, "weapon_usp_silencer") && g_iPistol[client] == 2)
		strcopy(out, len, "weapon_hkp2000");
	else if (StrEqual(cls, "weapon_m4a1") && g_iRifle[client] == 1)
		strcopy(out, len, "weapon_m4a1_silencer");
	else if (StrEqual(cls, "weapon_m4a1_silencer") && g_iRifle[client] == 2)
		strcopy(out, len, "weapon_m4a1");
	else
		return false;
	return true;
}

/** La cambia por la que prefiere, con las balas de la nueva. Devuelve el arma que le quedó. */
int Prefer(int client, int weapon)
{
	char cls[48], want[48];
	Game_WeaponClass(weapon, cls, sizeof(cls));
	if (!Preferred(client, cls, want, sizeof(want)))
		return weapon;
	return Regive(client, weapon, want, false);
}

/** true si es el primero que tuvo el arma. Si todavía no tenía dueño, queda para él. */
bool IsFirstOwner(int client, int weapon)
{
	if (weapon > MAX_ENT)
		return false;
	int ref = EntIndexToEntRef(weapon);
	if (g_iFirstRef[weapon] != ref)
	{
		g_iFirstRef[weapon] = ref;
		g_iFirstOwner[weapon] = GetClientUserId(client);
	}
	return g_iFirstOwner[weapon] == GetClientUserId(client);
}

/** Al aparecer, si la pistola se la dio el juego. La que le sacó a otro queda como está. */
void PreferPistol(int client)
{
	PreferSlot(client, CS_SLOT_SECONDARY);
}

void PreferSlot(int client, int slot)
{
	int w = GetPlayerWeaponSlot(client, slot);
	if (w != -1 && IsFirstOwner(client, w))
		Prefer(client, w);
}

public Action CS_OnBuyCommand(int client, const char[] weapon)
{
	g_iBuyTick[client] = GetGameTickCount();
	return Plugin_Continue;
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
		ApplySkin(client, w);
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
	// Los guantes, cuando el juego ya terminó de sacar el arma que se acaba de dar.
	CreateTimer(0.3, T_Gloves, GetClientUserId(client), TIMER_FLAG_NO_MAPCHANGE);
}

// ---------------------------------------------------------------------------------------------------------------
// Guantes (1.3.0)
// ---------------------------------------------------------------------------------------------------------------

public Action T_Gloves(Handle t, int userid)
{
	int client = GetClientOfUserId(userid);
	if (client && IsClientInGame(client) && IsPlayerAlive(client) && g_bLoaded[client])
		ApplyGloves(client);
	return Plugin_Stop;
}

public void OnGlovesChanged(ConVar cv, const char[] old, const char[] now)
{
	for (int c = 1; c <= MaxClients; c++)
		if (IsClientInGame(c) && IsPlayerAlive(c) && g_bLoaded[c])
			ApplyGloves(c);
}

/** Al morir o cambiar de equipo se borra la entidad, para no dejar guantes sueltos. */
public void Event_GlovesEnd(Event event, const char[] name, bool dontBroadcast)
{
	int client = GetClientOfUserId(event.GetInt("userid"));
	if (client)
		RemoveGloves(client, false);
}

/** Pone los elegidos, o devuelve los de siempre. Si ya los tiene así, no toca nada. */
void ApplyGloves(int client)
{
	bool has = EntRefToEntIndex(g_iGloveEnt[client]) != INVALID_ENT_REFERENCE;
	if (!Active() || !g_cvGloves.BoolValue || g_iGloveDef[client] == 0)
	{
		if (has || g_bGloveBody[client])
		{
			RemoveGloves(client, true);
			RefreshHands(client);
		}
		return;
	}
	char sig[48];
	Format(sig, sizeof(sig), "%d %d %.4f %d", g_iGloveDef[client], g_iGloveKit[client], g_fGloveWear[client], g_iGloveSeed[client]);
	if (has && StrEqual(sig, g_sGloveSig[client]))
		return;
	RemoveGloves(client, false);
	int ent = CreateEntityByName("wearable_item");
	if (ent == -1)
	{
		LogError("cml_gloves: no se pudo crear wearable_item");
		return;
	}
	char arms[PLATFORM_MAX_PATH];
	GetEntPropString(client, Prop_Send, "m_szArmsModel", arms, sizeof(arms));
	if (arms[0])
	{
		strcopy(g_sArms[client], sizeof(g_sArms[]), arms);
		SetEntPropString(client, Prop_Send, "m_szArmsModel", "");
	}
	SetEntProp(ent, Prop_Send, "m_iItemDefinitionIndex", g_iGloveDef[client]);
	SetEntProp(ent, Prop_Send, "m_iItemIDLow", -1);
	SetEntProp(ent, Prop_Send, "m_iItemIDHigh", 0);
	SetEntProp(ent, Prop_Send, "m_nFallbackPaintKit", g_iGloveKit[client]);
	SetEntPropFloat(ent, Prop_Send, "m_flFallbackWear", g_fGloveWear[client]);
	SetEntProp(ent, Prop_Send, "m_nFallbackSeed", g_iGloveSeed[client]);
	SetEntPropEnt(ent, Prop_Data, "m_hOwnerEntity", client);
	SetEntPropEnt(ent, Prop_Data, "m_hParent", client);
	SetEntPropEnt(ent, Prop_Data, "m_hMoveParent", client);
	SetEntProp(ent, Prop_Send, "m_bInitialized", 1);
	DispatchSpawn(ent);
	SetEntPropEnt(client, Prop_Send, "m_hMyWearables", ent, 0);
	SetEntProp(client, Prop_Send, "m_nBody", 1);   // el modelo del jugador, sin sus propios guantes
	g_bGloveBody[client] = true;
	g_iGloveEnt[client] = EntIndexToEntRef(ent);
	strcopy(g_sGloveSig[client], sizeof(g_sGloveSig[]), sig);
	RefreshHands(client);
}

/** Borra la entidad. restore: además le devuelve los brazos del mapa y su cuerpo. */
void RemoveGloves(int client, bool restore)
{
	int ent = EntRefToEntIndex(g_iGloveEnt[client]);
	g_iGloveEnt[client] = INVALID_ENT_REFERENCE;
	g_sGloveSig[client][0] = '\0';
	if (ent != INVALID_ENT_REFERENCE)
	{
		if (IsClientInGame(client))
			SetEntPropEnt(client, Prop_Send, "m_hMyWearables", -1, 0);
		AcceptEntityInput(ent, "Kill");
	}
	if (!restore || !g_bGloveBody[client] || !IsClientInGame(client))
		return;
	g_bGloveBody[client] = false;
	SetEntProp(client, Prop_Send, "m_nBody", 0);
	if (g_sArms[client][0])
		SetEntPropString(client, Prop_Send, "m_szArmsModel", g_sArms[client]);
}

/** Guarda y vuelve a sacar el arma, para que el cliente arme de nuevo los brazos. */
void RefreshHands(int client)
{
	if (!IsPlayerAlive(client))
		return;
	int weapon = GetEntPropEnt(client, Prop_Send, "m_hActiveWeapon");
	if (weapon == -1)
		return;
	SetEntPropEnt(client, Prop_Send, "m_hActiveWeapon", -1);
	DataPack dp;
	CreateDataTimer(0.1, T_Hands, dp, TIMER_FLAG_NO_MAPCHANGE);
	dp.WriteCell(GetClientUserId(client));
	dp.WriteCell(EntIndexToEntRef(weapon));
}

public Action T_Hands(Handle t, DataPack dp)
{
	dp.Reset();
	int client = GetClientOfUserId(dp.ReadCell());
	int weapon = EntRefToEntIndex(dp.ReadCell());
	if (!client || !IsClientInGame(client) || !IsPlayerAlive(client) || GetEntPropEnt(client, Prop_Send, "m_hActiveWeapon") != -1)
		return Plugin_Stop;   // ya sacó otra
	// Si justo la perdió, el cuchillo: no puede quedar con las manos vacías.
	if (weapon == INVALID_ENT_REFERENCE || GetEntPropEnt(weapon, Prop_Send, "m_hOwnerEntity") != client)
		weapon = GetPlayerWeaponSlot(client, CS_SLOT_KNIFE);
	if (weapon != -1)
		SetEntPropEnt(client, Prop_Send, "m_hActiveWeapon", weapon);
	return Plugin_Stop;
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
	if (!Game_IsCSGO() || weapon <= MaxClients)
		return;
	IsFirstOwner(client, weapon);   // se anota al recibirla, aunque todavía no haya llegado lo suyo de la web
	if (g_bGiving[client])
		return;
	bool bought = g_iBuyTick[client] == GetGameTickCount() || (g_iRifle[client] && InWarmup());   // en el calentamiento, también el arma gratis
	if (!bought && (!Active() || !g_bLoaded[client]))
		return;
	DataPack dp = new DataPack();
	dp.WriteCell(GetClientUserId(client));
	dp.WriteCell(EntIndexToEntRef(weapon));
	dp.WriteCell(bought);
	RequestFrame(F_Equip, dp);
}

public void F_Equip(DataPack dp)
{
	dp.Reset();
	int client = GetClientOfUserId(dp.ReadCell());
	int weapon = EntRefToEntIndex(dp.ReadCell());
	bool bought = dp.ReadCell();
	delete dp;
	if (!client || weapon == INVALID_ENT_REFERENCE || !IsPlayerAlive(client))
		return;
	if (GetEntPropEnt(weapon, Prop_Send, "m_hOwnerEntity") != client)
		return;
	if (bought && IsFirstOwner(client, weapon))
		weapon = Prefer(client, weapon);
	if (weapon != -1 && Active() && g_bLoaded[client])
		ApplySkin(client, weapon);
}

void ApplySkin(int client, int weapon)
{
	char cls[48];
	Game_WeaponClass(weapon, cls, sizeof(cls));
	if (IsKnife(cls) || StrEqual(cls, "weapon_c4")
	    || Game_IsGrenadeClass(cls) || StrEqual(cls, "weapon_taser") || StrEqual(cls, "weapon_healthshot"))
		return;   // el cuchillo va aparte (ApplyKnife)
	// Un arma que fue de otro (tirada o de un muerto) queda con la skin de su dueño, como en CS:GO. No sirve m_hPrevOwner:
	// en la ronda siguiente ya no dice quién era.
	if (IsFirstOwner(client, weapon) && NeedsSkin(client, weapon, cls))
		Regive(client, weapon, cls);
}

/** Vuelve a dar el arma con la skin y, si es la misma, con las mismas balas. Devuelve la nueva (-1 si no se pudo). */
int Regive(int client, int weapon, const char[] cls, bool ammo = true)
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
		if (Active())
			PutSkin(client, nw, cls);
		if (ammo && clip >= 0)
			SetEntProp(nw, Prop_Send, "m_iClip1", clip);
		if (ammo && reserve >= 0)
			SetEntProp(nw, Prop_Send, "m_iPrimaryReserveAmmoCount", reserve);
		if (active)
		{
			char ent[48];
			GetEntityClassname(nw, ent, sizeof(ent));   // "use" busca por la clase de la entidad (la USP-S es weapon_hkp2000)
			FakeClientCommandEx(client, "use %s", ent);
		}
	}
	g_bGiving[client] = false;
	return nw;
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
		PrintToChat(client, " \x04[CMLeague]\x01 Todavía no llegó lo tuyo de la web. Prueba en unos segundos.");
		Request(client, "");
		return false;
	}
	return true;
}

public Action Cmd_Knife(int client, int args)
{
	if (CanUseMenu(client))
	{
		if (g_hOwnKnives[client].Length == 0)
			PrintToChat(client, " \x04[CMLeague]\x01 Los cuchillos se compran con puntos en la tienda de la web.");
		ShowKnives(client, 0);
	}
	return Plugin_Handled;
}

void ShowKnives(int client, int at)
{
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
	m.DisplayAt(client, at, 30);
}

public int Menu_Knife(Menu m, MenuAction action, int client, int item)
{
	if (action == MenuAction_End)
		delete m;
	else if (action == MenuAction_Select)
	{
		char id[64];
		m.GetItem(item, id, sizeof(id));
		g_iReopen[client] = REOPEN_KNIFE;
		g_iReopenAt[client] = GetMenuSelectionPosition();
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
		PrintToChat(client, " \x04[CMLeague]\x01 Las skins son VIP: se compran una por una en la tienda de la web.");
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
		switch (KnifeState(client, p[1]))
		{
			case 1: StrCat(label, sizeof(label), " (no lo llevas puesto)");
			case 2: StrCat(label, sizeof(label), " (no tienes el cuchillo)");
		}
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

/** Una skin de cuchillo solo se ve con ese cuchillo puesto. 0: se ve (o no es un cuchillo); 1: lo tiene, pero lleva otro;
 *  2: no lo tiene. */
int KnifeState(int client, const char[] cls)
{
	if (!IsKnife(cls) || (g_iKnifeDef[client] != 0 && StrEqual(cls, g_sKnifeCls[client])))
		return 0;
	char row[128], p[3][64];
	for (int i = 0; i < g_hOwnKnives[client].Length; i++)
	{
		g_hOwnKnives[client].GetString(i, row, sizeof(row));
		if (ExplodeString(row, " ", p, sizeof(p), sizeof(p[]), true) >= 3 && StrEqual(p[1], cls))
			return 1;
	}
	return 2;
}

void KnifeSkinHint(int client, const char[] cls)
{
	switch (KnifeState(client, cls))
	{
		case 1: PrintToChat(client, " \x04[CMLeague]\x01 Guardada. Se ve cuando te pongas ese cuchillo con \x04!knife\x01.");
		case 2: PrintToChat(client, " \x04[CMLeague]\x01 Guardada, pero no tienes ese cuchillo: cómpralo en la tienda de la web para ver la skin.");
	}
}

void ShowSkins(int client, int at = 0)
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
	m.DisplayAt(client, at, 30);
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
		g_iReopen[client] = id[0] ? REOPEN_SKINS : REOPEN_SKINS_OFF;
		g_iReopenAt[client] = GetMenuSelectionPosition();
		RequestSet(client, g_sMenuClass[client], id);
	}
	return 0;
}

public Action Cmd_Gloves(int client, int args)
{
	if (!CanUseMenu(client))
		return Plugin_Handled;
	if (!g_cvGloves.BoolValue)
		PrintToChat(client, " \x04[CMLeague]\x01 Los guantes están apagados en este servidor.");
	else if (g_hOwnGloves[client].Length == 0)
		PrintToChat(client, " \x04[CMLeague]\x01 Los guantes son VIP: se compran uno por uno en la tienda de la web.");
	else
		ShowGloveTypes(client, 0);
	return Plugin_Handled;
}

/** Una fila de g_hOwnGloves ("item_id def paint_kit|Sport Gloves | Vice") en sus partes. */
bool GloveRow(int client, int i, char[] id, int idlen, int &def, int &kit, char[] name, int namelen)
{
	char row[128], p[3][64];
	g_hOwnGloves[client].GetString(i, row, sizeof(row));
	int bar = FindCharInString(row, '|');
	if (bar == -1 || ExplodeString(row, " ", p, sizeof(p), sizeof(p[]), true) < 3)
		return false;
	strcopy(id, idlen, p[0]);
	def = StringToInt(p[1]);
	kit = StringToInt(p[2]);
	strcopy(name, namelen, row[bar + 1]);
	return true;
}

void ShowGloveTypes(int client, int at)
{
	Menu m = new Menu(Menu_GloveType);
	m.SetTitle("Guantes: elige el tipo");
	m.AddItem("", g_iGloveDef[client] == 0 ? "Los de siempre (puestos)" : "Los de siempre");
	StringMap seen = new StringMap();
	char id[64], name[96], key[12];
	int def, kit;
	for (int i = 0; i < g_hOwnGloves[client].Length; i++)
	{
		if (!GloveRow(client, i, id, sizeof(id), def, kit, name, sizeof(name)))
			continue;
		IntToString(def, key, sizeof(key));
		if (!seen.SetValue(key, 1, false))
			continue;
		int sep = StrContains(name, " | ");
		if (sep != -1)
			name[sep] = '\0';   // "Sport Gloves | Vice" → "Sport Gloves"
		if (def == g_iGloveDef[client])
			StrCat(name, sizeof(name), " (puestos)");
		m.AddItem(key, name);
	}
	delete seen;
	m.DisplayAt(client, at, 30);
}

public int Menu_GloveType(Menu m, MenuAction action, int client, int item)
{
	if (action == MenuAction_End)
		delete m;
	else if (action == MenuAction_Select)
	{
		char key[12];
		m.GetItem(item, key, sizeof(key));
		if (key[0])
		{
			g_iGloveMenu[client] = StringToInt(key);
			ShowGloves(client, 0);
			return 0;
		}
		g_iReopen[client] = REOPEN_GLOVE_TYPES;
		g_iReopenAt[client] = GetMenuSelectionPosition();
		RequestSet(client, "gloves", "");
	}
	return 0;
}

void ShowGloves(int client, int at)
{
	Menu m = new Menu(Menu_Gloves);
	m.SetTitle("Guantes");
	char id[64], name[96];
	int def, kit;
	for (int i = 0; i < g_hOwnGloves[client].Length; i++)
	{
		if (!GloveRow(client, i, id, sizeof(id), def, kit, name, sizeof(name)) || def != g_iGloveMenu[client])
			continue;
		if (def == g_iGloveDef[client] && kit == g_iGloveKit[client])
			StrCat(name, sizeof(name), " (puestos)");
		m.AddItem(id, name);
	}
	m.ExitBackButton = true;
	m.DisplayAt(client, at, 30);
}

public int Menu_Gloves(Menu m, MenuAction action, int client, int item)
{
	if (action == MenuAction_End)
		delete m;
	else if (action == MenuAction_Cancel && item == MenuCancel_ExitBack)
		ShowGloveTypes(client, 0);
	else if (action == MenuAction_Select)
	{
		char id[64];
		m.GetItem(item, id, sizeof(id));
		g_iReopen[client] = REOPEN_GLOVES;
		g_iReopenAt[client] = GetMenuSelectionPosition();
		RequestSet(client, "gloves", id);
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
	int glove = EntRefToEntIndex(g_iGloveEnt[client]);
	LogMessage("cml_skins_estado: %N guantes %s (%d suyos), brazos del mapa \"%s\"", client,
	           glove != INVALID_ENT_REFERENCE && GetEntPropEnt(client, Prop_Send, "m_hMyWearables", 0) == glove ? g_sGloveSig[client] : "los de siempre",
	           g_hOwnGloves[client].Length, g_sArms[client]);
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
