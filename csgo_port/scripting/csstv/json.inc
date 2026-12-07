/**
 * Armado del JSON del resultado (SourceMod 1.8 no trae JSON nativo).
 * Los textos se escapan y los bytes que no son UTF-8 válido se reemplazan por '?',
 * porque un nick mal codificado haría que Supabase rechace todo el JSON.
 */

#if defined _csstv_json_included
	#endinput
#endif
#define _csstv_json_included

#define JSON_MAX 65536

char g_sJson[JSON_MAX];
int g_iJsonLen;

void J_Reset()
{
	g_sJson[0] = '\0';
	g_iJsonLen = 0;
}

void J_Raw(const char[] s)
{
	if (g_iJsonLen < JSON_MAX - 1)
		g_iJsonLen += strcopy(g_sJson[g_iJsonLen], JSON_MAX - g_iJsonLen, s);
}

void J_Char(int c)
{
	if (g_iJsonLen < JSON_MAX - 1)
	{
		g_sJson[g_iJsonLen++] = c;
		g_sJson[g_iJsonLen] = '\0';
	}
}

void J_Int(int value)
{
	char buf[16];
	IntToString(value, buf, sizeof(buf));
	J_Raw(buf);
}

/** Agrega un string JSON entre comillas, escapado. */
void J_Str(const char[] s)
{
	J_Char('"');
	int len = strlen(s);
	int i = 0;
	while (i < len)
	{
		int c = s[i] & 0xFF;
		if (c < 0x80)
		{
			if (c == '"' || c == '\\')
			{
				J_Char('\\');
				J_Char(c);
			}
			else if (c < 0x20)
			{
				char esc[8];
				Format(esc, sizeof(esc), "\\u%04x", c);
				J_Raw(esc);
			}
			else
			{
				J_Char(c);
			}
			i++;
			continue;
		}
		int n = 0;
		if (c >= 0xC2 && c <= 0xDF) n = 2;
		else if (c >= 0xE0 && c <= 0xEF) n = 3;
		else if (c >= 0xF0 && c <= 0xF4) n = 4;
		bool valid = n > 0 && i + n <= len;
		for (int k = 1; valid && k < n; k++)
		{
			int cc = s[i + k] & 0xFF;
			if (cc < 0x80 || cc > 0xBF)
				valid = false;
		}
		if (valid)
		{
			for (int k = 0; k < n; k++)
				J_Char(s[i + k] & 0xFF);
			i += n;
		}
		else
		{
			J_Char('?');
			i++;
		}
	}
	J_Char('"');
}

void J_KeyInt(const char[] key, int value, bool comma = true)
{
	if (comma) J_Char(',');
	J_Str(key);
	J_Char(':');
	J_Int(value);
}

void J_KeyStr(const char[] key, const char[] value, bool comma = true)
{
	if (comma) J_Char(',');
	J_Str(key);
	J_Char(':');
	J_Str(value);
}

/** ,"key":{"arma":n,...} con las armas que tienen algo. */
void Json_WeaponCounts(const char[] key, int rec, int base)
{
	J_Char(',');
	J_Str(key);
	J_Raw(":{");
	bool first = true;
	for (int w = 0; w < WEAPON_COUNT; w++)
	{
		if (g_Stats[rec][base + w] <= 0)
			continue;
		J_KeyInt(g_sWeapons[w], g_Stats[rec][base + w], !first);
		first = false;
	}
	J_Char('}');
}

/**
 * Arma el resultado en g_sJson. Con cancelled = true la partida se guarda como cancelada
 * (reason: "admin" o "map_change"; by: nick de quien la canceló).
 * Con liveSeq > 0 es una foto del mix en curso (csstv/live.inc): "status":"live" y "live_seq".
 */
void Json_BuildPayload(int endedAt, bool cancelled = false, const char[] reason = "", const char[] by = "", int liveSeq = 0)
{
	char map[64], tag[24];
	GetCurrentMap(map, sizeof(map));
	g_cvServerTag.GetString(tag, sizeof(tag));
	SanitizeId(tag);

	J_Reset();
	J_Char('{');
	J_KeyInt("schema", 1, false);
	J_KeyStr("plugin_version", PLUGIN_VERSION);
	char game[8];
	Game_Code(game, sizeof(game));
	J_KeyStr("game", game);   // reporter con juegos (csgo_port): "v34", "csso" o "csgo"; la base lo compara con el juego del servidor
	J_KeyStr("server_tag", tag);
	J_KeyStr("match_uid", g_sMatchUid);
	J_KeyStr("map", map);
	J_KeyInt("started_at", g_iStartedAt);
	J_KeyInt("ended_at", endedAt);
	J_KeyInt("max_rounds", g_iMatchMaxRounds);
	J_KeyInt("overtimes", g_iSegment);
	if (liveSeq > 0)
	{
		// Live_Recover busca este texto exacto para pasarlo a cancelado por caída.
		J_KeyStr("status", "live");
		J_KeyInt("live_seq", liveSeq);
	}
	else if (cancelled)
	{
		J_KeyStr("status", "cancelled");
		J_KeyStr("cancel_reason", reason);
		J_KeyStr("cancelled_by", by);
	}
	else
	{
		J_KeyStr("status", "finished");
		if (g_bSurrender)
			J_KeyStr("end_reason", "surrender");
	}
	// Nick con el que se nombró a cada equipo ("Equipo <nick>"); vacío si no hubo.
	J_Raw(",\"team_names\":{");
	J_KeyStr("a", g_sTeamNick[0], false);
	J_KeyStr("b", g_sTeamNick[1]);
	J_Char('}');
	// !match: código de la partida de la web y qué equipo de ella es el equipo A (lo verifica la base).
	if (g_sMatchLinkCode[0])
	{
		J_KeyStr("link_code", g_sMatchLinkCode);
		J_KeyInt("link_side_a", g_iMatchLinkSideA);
	}
	J_Raw(",\"demo\":");
	J_Raw(g_bDemoRecorded ? "true" : "false");

	J_Raw(",\"score\":{");
	J_KeyInt("a", g_iTotA, false);
	J_KeyInt("b", g_iTotB);
	J_Char('}');

	J_Raw(",\"winner\":");
	if (cancelled || liveSeq > 0) J_Raw("null");
	else if (g_iTotA > g_iTotB) J_Str("a");
	else if (g_iTotB > g_iTotA) J_Str("b");
	else J_Raw("null");

	J_Raw(",\"rounds\":[");
	for (int r = 0; r < g_iRoundLogCount; r++)
	{
		if (r) J_Char(',');
		J_Char('{');
		J_KeyInt("n", r + 1, false);
		J_KeyStr("winner", g_iRoundLogWinner[r] == 1 ? "a" : "b");
		J_KeyStr("a_side", g_iRoundLogSideA[r] == TEAM_CT ? "CT" : "T");
		J_KeyInt("reason", g_iRoundLogReason[r]);
		J_KeyInt("a_eq", g_iRoundLogEqA[r]);
		J_KeyInt("b_eq", g_iRoundLogEqB[r]);
		J_Char('}');
	}
	J_Char(']');

	J_Raw(",\"players\":[");
	bool first = true;
	for (int p = 0; p < g_iRecCount; p++)
	{
		if (g_Stats[p][ST_ROUNDS] == 0)
			continue; // no llegó a jugar una ronda completa
		if (!first) J_Char(',');
		first = false;
		J_Char('{');
		J_KeyStr("steamid", g_RecSteam[p], false);
		J_KeyStr("name", g_RecName[p]);
		J_KeyStr("team", g_Stats[p][ST_ROUNDS_A] >= g_Stats[p][ST_ROUNDS_B] ? "a" : "b");
		J_KeyInt("rounds", g_Stats[p][ST_ROUNDS]);
		J_KeyInt("kills", g_Stats[p][ST_KILLS]);
		J_KeyInt("deaths", g_Stats[p][ST_DEATHS]);
		J_KeyInt("assists", g_Stats[p][ST_ASSISTS]);
		J_KeyInt("headshots", g_Stats[p][ST_HS]);
		J_KeyInt("damage", g_Stats[p][ST_DAMAGE]);
		J_KeyInt("k1", g_Stats[p][ST_K1]);
		J_KeyInt("k2", g_Stats[p][ST_K2]);
		J_KeyInt("k3", g_Stats[p][ST_K3]);
		J_KeyInt("k4", g_Stats[p][ST_K4]);
		J_KeyInt("k5", g_Stats[p][ST_K5]);
		J_KeyInt("first_kills", g_Stats[p][ST_FK]);
		J_KeyInt("first_deaths", g_Stats[p][ST_FD]);
		J_KeyInt("plants", g_Stats[p][ST_PLANTS]);
		J_KeyInt("defuses", g_Stats[p][ST_DEFUSES]);
		J_KeyInt("teamkills", g_Stats[p][ST_TK]);
		J_KeyInt("suicides", g_Stats[p][ST_SUICIDES]);
		// 2.7.0: datos para las medallas (claves nuevas, mismo schema)
		J_KeyInt("survived", g_Stats[p][ST_SURVIVED]);
		J_KeyInt("won_ct", g_Stats[p][ST_WON_CT]);
		J_KeyInt("won_t", g_Stats[p][ST_WON_T]);
		J_KeyInt("pistol_won", g_Stats[p][ST_PISTOL_WON]);
		J_KeyInt("eco_won", g_Stats[p][ST_ECO_WON]);
		J_KeyInt("bombs_exploded", g_Stats[p][ST_BOMBS]);
		J_Raw(",\"clutches\":{");
		for (int c = 0; c < 5; c++)
		{
			char key[8];
			Format(key, sizeof(key), "1v%d", c + 1);
			J_KeyInt(key, g_Stats[p][ST_CLUTCH1 + c], c > 0);
		}
		J_Char('}');
		J_KeyInt("clutch_tries", g_Stats[p][ST_CLUTCH_TRIES]);
		Json_WeaponCounts("weapon_kills", p, ST_WKILLS);
		Json_WeaponCounts("weapon_hs", p, ST_WHS);
		J_Char('}');
	}
	J_Char(']');
	Clips_WriteJson();   // al final: si no entran, se sacan sin cortar el resto
	J_Char('}');
}
