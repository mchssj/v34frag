/**
 * !claim en CS:GO: solo avisa, no vincula (Daniel, 2026-12-18). La cuenta de Steam se vincula en la web, en Mi perfil ›
 * Vinculación (docs/bitacora/2026-12-18-steam-oficial-csgo). Queda el comando porque quien viene de v34 lo escribe por
 * costumbre: le dice si su cuenta ya está vinculada o dónde vincularla.
 *
 *  - En cualquier momento (calentamiento o partida). Un pedido cada 10 segundos por jugador.
 *  - La respuesta va solo al jugador y siempre al chat (QolChat): llega después de la consulta, cuando ReplyToCommand ya
 *    no sabe que lo escribió en el chat y la manda a la consola (Daniel, 2026-12-18). Lo que escriba después del comando se ignora.
 *
 * Lo responde la base (claim_with_code, que sabe que este servidor es de CS:GO), siempre con 200 y { ok, message, alias }:
 * ok es que ya está vinculada.
 */

#if defined _csstv_claim_included
	#endinput
#endif
#define _csstv_claim_included

#define CLAIM_COOLDOWN 10

int g_iClaimLast[MAXPLAYERS + 1];   // GetTime() del último pedido del jugador
ConVar g_cvClaim;

void Claim_Init()
{
	g_cvClaim = CreateConVar("csstv_claim", "1", "!claim habilitado: dice si tu cuenta de Steam está vinculada.", _, true, 0.0, true, 1.0);
	RegConsoleCmd("sm_claim", Cmd_Claim, "Te dice si tu cuenta de Steam está vinculada con la web (se vincula en cmleague.lat, Mi perfil, Vinculación).");
}

void Claim_ClientReset(int client)
{
	g_iClaimLast[client] = 0;
}

public Action Cmd_Claim(int client, int args)
{
	if (client <= 0 || !IsClientInGame(client))
		return Plugin_Handled;
	if (!License_Allows())
	{
		License_Reply(client);
		return Plugin_Handled;
	}
	// Sin poder consultar la base, al menos dónde se vincula.
	if (!g_cvClaim.BoolValue || !g_cvSend.BoolValue || !Http_Available() || !Http_Configured())
	{
		Claim_Where(client);
		return Plugin_Handled;
	}

	char steam[40];
	if (!Link_ClientKey(client, steam, sizeof(steam)))
	{
		QolReply(client, "[%s] {#rojo}Steam todavía no confirmó tu cuenta{#normal}: espera unos segundos y prueba de nuevo.", g_sTag);
		return Plugin_Handled;
	}

	int now = GetTime();
	if (g_iClaimLast[client] && now - g_iClaimLast[client] < CLAIM_COOLDOWN)
	{
		QolReply(client, "[%s] Espera %d segundos antes de probar de nuevo.", g_sTag, CLAIM_COOLDOWN - (now - g_iClaimLast[client]));
		return Plugin_Handled;
	}
	g_iClaimLast[client] = now;
	Claim_Send(client, steam);
	return Plugin_Handled;
}

void Claim_Where(int client)
{
	QolChat(client, "%s Vincula tu cuenta de Steam en cmleague.lat: {#amarillo}Mi perfil > Vinculación{#normal}, con CS:GO elegido arriba.", PREFIX);
}

void Claim_Send(int client, const char[] steam)
{
	char url[256], key[512], token[128], body[512];
	g_cvApiUrl.GetString(url, sizeof(url));
	int rpc = StrContains(url, "/rpc/", false);
	if (rpc == -1)
	{
		Claim_Where(client);
		return;
	}
	url[rpc + 5] = '\0';
	StrCat(url, sizeof(url), "claim_with_code");
	g_cvApiKey.GetString(key, sizeof(key));
	g_cvToken.GetString(token, sizeof(token));
	SanitizeId(token);
	Format(body, sizeof(body), "{\"p_token\":\"%s\",\"p_steam\":\"%s\",\"p_code\":\"\"}", token, steam);

	System2HTTPRequest req = new System2HTTPRequest(Claim_OnResponse, "%s", url);
	req.SetHeader("apikey", "%s", key);
	req.SetHeader("Authorization", "Bearer %s", key);
	req.SetHeader("Content-Type", "application/json");
	req.SetUserAgent("CSSTV-Reporter/%s", PLUGIN_VERSION);
	req.SetData("%s", body);
	req.Timeout = 15;
	req.Any = GetClientUserId(client);
	req.POST();
	delete req;
}

public void Claim_OnResponse(bool success, const char[] error, System2HTTPRequest request, System2HTTPResponse response, HTTPRequestMethod method)
{
	int client = GetClientOfUserId(request.Any);
	int status = success && response != null ? response.StatusCode : 0;
	char text[1024];
	if (response != null)
		response.GetContent(text, sizeof(text));

	if (status != 200)
	{
		LogError("claim_with_code: %s %s", status ? "HTTP" : "sin conexión", status ? text : error);
		if (client)
			Claim_Where(client);
		return;
	}

	if (!client)
		return;
	char ok[8], message[192], alias[64];
	Claim_JsonField(text, "ok", ok, sizeof(ok));
	Claim_JsonField(text, "message", message, sizeof(message));
	Claim_JsonField(text, "alias", alias, sizeof(alias));
	ReplaceString(message, sizeof(message), "{", "(");   // que la base no pueda meter colores
	ReplaceString(alias, sizeof(alias), "{", "(");
	if (!StrEqual(ok, "true") || !message[0])
	{
		Claim_Where(client);
		return;
	}
	// Si la vinculó recién en la web, con esto toma su nombre y su equipo sin esperar.
	Mm_OnClaimLinked();
	WebNick_Request(client);
	QolChat(client, "%s {#verde}%s{#normal} (cuenta {#amarillo}%s{#normal}).", PREFIX, message, alias);
}

/**
 * El nick listo para ir entre comillas en el JSON (solo queda en el registro de reclamos): sin
 * comillas, barras ni caracteres de control, y "?" en lugar de los bytes que no son UTF-8 válido.
 * No usa J_Str porque escribe en el buffer del resultado de la partida.
 */
void Claim_SafeNick(const char[] s, char[] out, int maxlen)
{
	int len = strlen(s), i, j;
	while (i < len && j < maxlen - 5)
	{
		int c = s[i] & 0xFF;
		if (c < 0x80)
		{
			if (c >= 0x20 && c != '"' && c != '\\')
				out[j++] = c;
			i++;
			continue;
		}
		int n = 0;
		if (c >= 0xC2 && c <= 0xDF) n = 2;
		else if (c >= 0xE0 && c <= 0xEF) n = 3;
		else if (c >= 0xF0 && c <= 0xF4) n = 4;
		bool valid = n > 0 && i + n <= len;
		for (int k = 1; valid && k < n; k++)
			if ((s[i + k] & 0xFF) < 0x80 || (s[i + k] & 0xFF) > 0xBF)
				valid = false;
		if (valid)
		{
			for (int k = 0; k < n; k++)
				out[j++] = s[i + k];
			i += n;
		}
		else
		{
			out[j++] = '?';
			i++;
		}
	}
	out[j] = '\0';
}

/**
 * Valor de una clave del objeto JSON de primer nivel: el texto sin comillas para un string,
 * o tal cual para true, false, null y números. Vacío si no está o es null.
 */
void Claim_JsonField(const char[] json, const char[] key, char[] out, int maxlen)
{
	out[0] = '\0';
	char needle[40];
	Format(needle, sizeof(needle), "\"%s\"", key);
	int p = StrContains(json, needle);
	if (p == -1)
		return;
	p += strlen(needle);
	while (json[p] == ' ' || json[p] == ':')
		p++;
	int j;
	if (json[p] == '"')
	{
		p++;
		while (json[p] != '\0' && json[p] != '"' && j < maxlen - 1)
		{
			if (json[p] == '\\' && json[p + 1] != '\0')
			{
				p++;
				switch (json[p])
				{
					case 'n', 't': out[j++] = ' ';
					case 'r': {}
					case 'u': { out[j++] = '?'; p += 4; }   // los textos en UTF-8 vienen sin escapar
					default: out[j++] = json[p];
				}
				p++;
				continue;
			}
			out[j++] = json[p++];
		}
	}
	else
	{
		while (json[p] != '\0' && json[p] != ',' && json[p] != '}' && json[p] != ' ' && j < maxlen - 1)
			out[j++] = json[p++];
		if (StrEqual(out, "null"))
			j = 0;
	}
	out[j] = '\0';
}
