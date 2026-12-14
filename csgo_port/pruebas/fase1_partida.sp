// Prueba de CS:GO: una partida entera con bots y los plugins de CMLeague, con el reporter apuntado al
// Supabase falso (mock_supabase.mjs). Agrega 8 bots, corta el calentamiento de CS:GO y empieza un mix
// MR2 con sm_live. Escribe en addons/sourcemod/logs/fase1_partida.log el estado del reporter cada
// 10 s hasta que la partida termina. Además prueba un pedido HTTPS con System2 (TLS por Schannel).

#include <sourcemod>
#include <sdktools>
#include <system2>

#pragma semicolon 1
#pragma newdecls required

char g_sLog[PLATFORM_MAX_PATH];
bool g_bLive;

public Plugin myinfo = { name = "CS:GO partida de prueba", author = "CMLeague", description = "", version = "0.2" };

public void OnPluginStart()
{
	BuildPath(Path_SM, g_sLog, sizeof(g_sLog), "logs/fase1_partida.log");
	System2HTTPRequest req = new System2HTTPRequest(OnHttps, "https://www.cloudflare.com/cdn-cgi/trace");
	req.Timeout = 20;
	req.GET();
	delete req;
}

public void OnHttps(bool success, const char[] error, System2HTTPRequest request, System2HTTPResponse response, HTTPRequestMethod method)
{
	char body[64];
	if (response != null)
		response.GetContent(body, sizeof(body));
	ReplaceString(body, sizeof(body), "\n", " ");
	LogToFileEx(g_sLog, "https: ok=%d status=%d error=%s inicio=%s", success, response != null ? response.StatusCode : 0, error, body);
}

public void OnMapStart()
{
	if (g_bLive)
		return;
	CreateTimer(5.0, T_Bots, _, TIMER_FLAG_NO_MAPCHANGE);
	CreateTimer(20.0, T_Live, _, TIMER_FLAG_NO_MAPCHANGE);
	CreateTimer(10.0, T_Estado, _, TIMER_REPEAT | TIMER_FLAG_NO_MAPCHANGE);
}

public Action T_Bots(Handle t)
{
	ServerCommand("sv_hibernate_when_empty 0; bot_join_after_player 0; bot_quota_mode normal; bot_dont_shoot 0; bot_difficulty 2; bot_quota 8; csstv_include_bots 1; mp_warmup_end");
	LogToFileEx(g_sLog, "bots pedidos");
	return Plugin_Stop;
}

public Action T_Live(Handle t)
{
	g_bLive = true;
	char url[160], key[64], tok[64], send[8];
	ConVar c;
	if ((c = FindConVar("csstv_api_url")) != null) c.GetString(url, sizeof(url));
	if ((c = FindConVar("csstv_api_key")) != null) c.GetString(key, sizeof(key));
	if ((c = FindConVar("csstv_server_token")) != null) c.GetString(tok, sizeof(tok));
	if ((c = FindConVar("csstv_send")) != null) c.GetString(send, sizeof(send));
	LogToFileEx(g_sLog, "config: url=%s key=%d letras token=%d letras send=%s", url, strlen(key), strlen(tok), send);
	if ((c = FindConVar("csstv_server_token")) != null)
	{
		LogToFileEx(g_sLog, "flags token=0x%x key=0x%x", c.Flags, FindConVar("csstv_api_key").Flags);
		if (!tok[0])
		{
			c.SetString("prueba");
			c.GetString(tok, sizeof(tok));
			LogToFileEx(g_sLog, "token con SetString: %d letras", strlen(tok));
			ServerCommand("sm_csstv_license");
		}
	}
	CreateTimer(3.0, T_Live2, _, TIMER_FLAG_NO_MAPCHANGE);
	return Plugin_Stop;
}

void Prop(int ent, const char[] name)
{
	char cls[48];
	GetEntityClassname(ent, cls, sizeof(cls));
	LogToFileEx(g_sLog, "prop %s.%s send=%d data=%d", cls, name, HasEntProp(ent, Prop_Send, name), HasEntProp(ent, Prop_Data, name));
}

/** Props que usan los plugins de CMLeague: cuáles existen en CS:GO. */
void ChequearProps()
{
	static const char player[][] = { "m_ArmorValue", "m_bHasDefuser", "m_bHasHelmet", "m_bHasNightVision", "m_hActiveWeapon",
		"m_hMyWeapons", "m_iAccount", "m_iAmmo", "m_iClass", "m_iPlayerState", "m_szLastPlaceName" };
	for (int c = 1; c <= MaxClients; c++)
	{
		if (!IsClientInGame(c) || !IsPlayerAlive(c))
			continue;
		for (int i = 0; i < sizeof(player); i++)
			Prop(c, player[i]);
		int w = GetEntPropEnt(c, Prop_Send, "m_hActiveWeapon");
		if (w > 0)
		{
			Prop(w, "m_iPrimaryAmmoType");
			Prop(w, "m_hOwnerEntity");
		}
		break;
	}
}

public void OnEntityCreated(int ent, const char[] cls)
{
	static bool nade, ragdoll;
	if (!nade && StrContains(cls, "_projectile") != -1)
	{
		nade = true;
		RequestFrame(F_Prop, EntIndexToEntRef(ent));
	}
	else if (!ragdoll && StrEqual(cls, "cs_ragdoll"))
	{
		ragdoll = true;
		RequestFrame(F_Prop, EntIndexToEntRef(ent));
	}
}

public void F_Prop(int ref)
{
	int ent = EntRefToEntIndex(ref);
	if (ent == INVALID_ENT_REFERENCE)
		return;
	Prop(ent, "m_hThrower");
	Prop(ent, "m_hPlayer");
}

public Action T_Live2(Handle t)
{
	ChequearProps();
	ServerCommand("sm_live mr2");
	LogToFileEx(g_sLog, "sm_live mr2");
	return Plugin_Stop;
}

public Action T_Estado(Handle t)
{
	static int vueltas;
	char estado[64];
	ConVar cv = FindConVar("csstv_state");
	if (cv != null)
		cv.GetString(estado, sizeof(estado));
	int n;
	for (int c = 1; c <= MaxClients; c++)
		if (IsClientInGame(c))
			n++;
	ConVar mr = FindConVar("mp_maxrounds"), ht = FindConVar("mp_halftime");
	LogToFileEx(g_sLog, "estado=%s jugadores=%d CT=%d T=%d mp_maxrounds=%d mp_halftime=%d", estado, n,
		GetTeamScore(3), GetTeamScore(2), mr != null ? mr.IntValue : -1, ht != null ? ht.IntValue : -1);
	if (++vueltas >= 180 || (g_bLive && vueltas > 6 && StrEqual(estado, "calentamiento")))
	{
		LogToFileEx(g_sLog, "FIN");
		return Plugin_Stop;
	}
	return Plugin_Continue;
}
