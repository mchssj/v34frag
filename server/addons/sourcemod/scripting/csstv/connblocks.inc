/**
 * Bloqueos de KACR por reconexión (2.13.0; plan docs/bitacora/2026-11-28-desbloqueo-kacr).
 *
 * KACR (kacr_client_antispamconnect) banea la IP 1 minuto en el motor (addip) si vuelve a conectar antes de 15 s.
 *  - 2.13.1: KACR llama a BanIdentity sin `command`, y así SourceMod no dispara OnBanIdentity (banning.inc): se escucha
 *    el `addip` que termina mandando el motor. Cada addip de una IP exacta de 1 a 60 minutos se anota en la web
 *    (csstv_conn_block_add) con el nick y el SteamID de la última conexión de esa IP (el cliente ya fue rechazado).
 *    Los baneos que llegan con `command` (sm_banip, sm_addban, un !ban…) los ve OnBanIdentity / OnBanClient (bans.inc),
 *    que marca la IP para que su addip no se tome como bloqueo. El bloqueo lo sigue poniendo el motor, como siempre.
 *  - 2.13.2: KACR lleva su propia cuenta de reconexiones (15 s) y, al volver a entrar enseguida de levantado, bloquea
 *    otra vez. Durante CB_GRACE_SECONDS después de levantar, el addip de KACR para esa IP se frena (Plugin_Handled):
 *    KACR rechaza ese intento, pero no queda el bloqueo de 1 minuto y el siguiente entra.
 *  - Mientras haya un bloqueo vigente, cada 5 s pregunta a la web (csstv_conn_block_poll) qué se levantó y hace removeip.
 *  - !desbloquear: soporte, moderadores y admins de la web (la base decide por el SteamID). Sin número, la lista de los
 *    vigentes de los tres servidores; con número, lo levanta. Con la web caída, solo con el flag b y solo los de acá.
 */

#if defined _csstv_connblocks_included
	#endinput
#endif
#define _csstv_connblocks_included

#define CB_POLL_SECONDS 5.0
#define CB_MAX_LIST     20
#define CB_GRACE_SECONDS 60

StringMap g_hCbSkip;         // IP -> hasta cuándo (unix) su próximo addip es de un baneo pedido (no de KACR)
StringMap g_hCbGrace;        // IP -> hasta cuándo (unix) se frena el addip de KACR (recién levantada)
StringMap g_hCbSeen;         // IP -> "nick|steam" de la última conexión desde esa IP
ArrayList g_hCbLocal;        // {vence (unix)} de cada bloqueo de este servidor, mismo índice que g_hCbLocalText
ArrayList g_hCbLocalText;    // "IP|nick"
bool g_bCbPolling;
char g_sCbIds[MAXPLAYERS + 1][CB_MAX_LIST][40];   // lo último que listó cada uno: número -> id de la web
int g_iCbIds[MAXPLAYERS + 1];
bool g_bCbLocalList[MAXPLAYERS + 1];             // la última lista fue la local (web caída)

void ConnBlocks_Init()
{
	g_hCbLocal = new ArrayList();
	g_hCbLocalText = new ArrayList(ByteCountToCells(112));
	g_hCbSkip = new StringMap();
	g_hCbSeen = new StringMap();
	g_hCbGrace = new StringMap();
	RegServerCmd("addip", ConnBlocks_OnAddIp);   // engancha el del motor y lo deja seguir
	RegConsoleCmd("sm_desbloquear", Cmd_Desbloquear, "sm_desbloquear [número]: los bloqueos de KACR por reconexión y levantarlos (soporte, moderadores y admins).");
	CreateTimer(CB_POLL_SECONDS, Timer_CbPoll, _, TIMER_REPEAT);
}

/** OnClientConnect: el nick de quien conecta (sin pisar el SteamID que haya de una conexión anterior). */
void ConnBlocks_OnConnect(int client)
{
	if (IsFakeClient(client))
		return;
	char ip[48], nick[64], old[112], steam[40];
	if (!GetClientIP(client, ip, sizeof(ip)) || !GetClientName(client, nick, sizeof(nick)))
		return;
	if (g_hCbSeen.GetString(ip, old, sizeof(old)))
	{
		int bar = FindCharInString(old, '|');
		if (bar >= 0)
			strcopy(steam, sizeof(steam), old[bar + 1]);
	}
	ConnBlocks_See(ip, nick, steam);
}

void ConnBlocks_See(const char[] ip, const char[] nick, const char[] steam)
{
	if (g_hCbSeen.Size > 512)
		g_hCbSeen.Clear();
	char v[112];
	Format(v, sizeof(v), "%s|%s", nick, steam);
	g_hCbSeen.SetString(ip, v);
}

/** OnBanIdentity / OnBanClient con BANFLAG_IP: un baneo pedido. Su addip no es un bloqueo de KACR. */
void ConnBlocks_SkipNext(const char[] ip)
{
	g_hCbSkip.SetValue(ip, GetTime() + 10);
}

/** El addip del motor: `addip <minutos> <IP>`. */
public Action ConnBlocks_OnAddIp(int argc)
{
	if (argc < 2)
		return Plugin_Continue;
	char args[96], parts[2][48];
	GetCmdArgString(args, sizeof(args));
	StripQuotes(args);
	TrimString(args);
	if (ExplodeString(args, " ", parts, 2, sizeof(parts[])) != 2)
		return Plugin_Continue;
	TrimString(parts[1]);
	StripQuotes(parts[1]);
	int until;
	if (g_hCbSkip.GetValue(parts[1], until))
	{
		g_hCbSkip.Remove(parts[1]);
		if (until >= GetTime())
			return Plugin_Continue;
	}
	int minutes = StringToInt(parts[0]);
	if (minutes >= 1 && minutes <= 60 && g_hCbGrace.GetValue(parts[1], until))
	{
		if (until >= GetTime())
		{
			LogMessage("[csstv] Bloqueo de KACR frenado: la IP se levantó hace menos de %d s.", CB_GRACE_SECONDS);
			return Plugin_Handled;   // el motor no hace el addip
		}
		g_hCbGrace.Remove(parts[1]);
	}
	ConnBlocks_OnIpBan(parts[1], minutes);
	return Plugin_Continue;
}

void ConnBlocks_OnClientDisconnect(int client)
{
	if (client > 0 && IsClientConnected(client) && !IsFakeClient(client))
	{
		char ip[48], nick[64], steam[40];
		if (GetClientIP(client, ip, sizeof(ip)) && GetClientName(client, nick, sizeof(nick)))
		{
			if (!Link_ClientKey(client, steam, sizeof(steam)))
				steam[0] = '\0';
			ConnBlocks_See(ip, nick, steam);
		}
	}
	g_iCbIds[client] = 0;
	g_bCbLocalList[client] = false;
}

bool ConnBlocks_IsIpv4(const char[] s)
{
	int dots, digits;
	for (int i = 0; s[i] != '\0'; i++)
	{
		if (s[i] == '.')
		{
			if (!digits)
				return false;
			dots++;
			digits = 0;
		}
		else if (s[i] >= '0' && s[i] <= '9')
		{
			if (++digits > 3)
				return false;
		}
		else
			return false;
	}
	return dots == 3 && digits > 0;
}

/** Desde el addip: un bloqueo por IP corto y automático (KACR). Un !banip sigue yendo a la web. */
void ConnBlocks_OnIpBan(const char[] identity, int time)
{
	if (time < 1 || time > 60 || !ConnBlocks_IsIpv4(identity))
		return;
	char nick[64], steam[40], ip[48], seen[112];
	bool found;
	for (int i = 1; i <= MaxClients; i++)
	{
		if (IsClientConnected(i) && !IsFakeClient(i) && GetClientIP(i, ip, sizeof(ip)) && StrEqual(ip, identity))
		{
			GetClientName(i, nick, sizeof(nick));
			if (!Link_ClientKey(i, steam, sizeof(steam)))
				steam[0] = '\0';
			found = true;
			break;
		}
	}
	if (!found && g_hCbSeen.GetString(identity, seen, sizeof(seen)))
	{
		int bar = FindCharInString(seen, '|');
		if (bar >= 0)
		{
			strcopy(steam, sizeof(steam), seen[bar + 1]);
			seen[bar] = '\0';
		}
		strcopy(nick, sizeof(nick), seen);
	}
	LogMessage("[csstv] Bloqueo de KACR (%d min) de \"%s\": se anota en la web.", time, nick);
	ConnBlocks_RememberLocal(identity, nick, GetTime() + time * 60);

	char eNick[128], body[400];
	Bans_JsonEsc(nick, eNick, sizeof(eNick));
	Format(body, sizeof(body), "\"p_ip\":\"%s\",\"p_nick\":\"%s\",\"p_steam\":\"%s\",\"p_minutes\":%d", identity, eNick, steam, time);
	Bans_Post("csstv_conn_block_add", body, ConnBlocks_OnAdded);
}

public void ConnBlocks_OnAdded(bool success, const char[] error, System2HTTPRequest request, System2HTTPResponse response, HTTPRequestMethod method)
{
	char out[256];
	int status = Bans_Read(success, response, out, sizeof(out));
	if (status != 200)
		LogMessage("[csstv] No se pudo anotar un bloqueo de KACR en la web (%d): %s", status, success ? out : error);
}

void ConnBlocks_RememberLocal(const char[] ip, const char[] nick, int until)
{
	char text[112];
	Format(text, sizeof(text), "%s|%s", ip, nick);
	for (int i = g_hCbLocal.Length - 1; i >= 0; i--)
	{
		char t[112];
		g_hCbLocalText.GetString(i, t, sizeof(t));
		int bar = FindCharInString(t, '|');
		if (g_hCbLocal.Get(i) < GetTime() || (bar > 0 && strncmp(t, text, bar + 1) == 0))
		{
			g_hCbLocal.Erase(i);
			g_hCbLocalText.Erase(i);
		}
	}
	g_hCbLocal.Push(until);
	g_hCbLocalText.PushString(text);
}

/** ¿Queda algún bloqueo vigente en este servidor? Borra los vencidos. */
bool ConnBlocks_AnyActive()
{
	int now = GetTime();
	for (int i = g_hCbLocal.Length - 1; i >= 0; i--)
	{
		if (g_hCbLocal.Get(i) < now)
		{
			g_hCbLocal.Erase(i);
			g_hCbLocalText.Erase(i);
		}
	}
	return g_hCbLocal.Length > 0;
}

void ConnBlocks_Forget(const char[] ip)
{
	char t[112];
	int n = strlen(ip);
	for (int i = g_hCbLocal.Length - 1; i >= 0; i--)
	{
		g_hCbLocalText.GetString(i, t, sizeof(t));
		if (strncmp(t, ip, n) == 0 && t[n] == '|')
		{
			g_hCbLocal.Erase(i);
			g_hCbLocalText.Erase(i);
		}
	}
}

void ConnBlocks_RemoveIp(const char[] ip)
{
	if (!ConnBlocks_IsIpv4(ip))
		return;
	ServerCommand("removeip %s", ip);
	ConnBlocks_Forget(ip);
	if (g_hCbGrace.Size > 256)
		g_hCbGrace.Clear();
	g_hCbGrace.SetValue(ip, GetTime() + CB_GRACE_SECONDS);
	LogMessage("[csstv] Bloqueo de KACR levantado: removeip %s", ip);
}

public Action Timer_CbPoll(Handle timer)
{
	if (g_bCbPolling || !ConnBlocks_AnyActive() || !Bans_CanSend())
		return Plugin_Continue;
	g_bCbPolling = Bans_Post("csstv_conn_block_poll", "", ConnBlocks_OnPoll);
	return Plugin_Continue;
}

public void ConnBlocks_OnPoll(bool success, const char[] error, System2HTTPRequest request, System2HTTPResponse response, HTTPRequestMethod method)
{
	g_bCbPolling = false;
	char out[1024];
	if (Bans_Read(success, response, out, sizeof(out)) != 200 || !out[0])
		return;
	char ips[32][48];
	int n = ExplodeString(out, ";", ips, sizeof(ips), sizeof(ips[]));
	for (int i = 0; i < n; i++)
	{
		TrimString(ips[i]);
		ConnBlocks_RemoveIp(ips[i]);
	}
}

// ---------------------------------------------------------------------------------------------------------------
// !desbloquear
// ---------------------------------------------------------------------------------------------------------------

public Action Cmd_Desbloquear(int client, int args)
{
	char steam[40];
	if (client > 0 && !Link_ClientKey(client, steam, sizeof(steam)))
	{
		ReplyToCommand(client, "%s Espera a que Steam valide tu SteamID y vuelve a probar.", PREFIX);
		return Plugin_Handled;
	}
	if (client == 0)
	{
		// La consola del servidor: la lista local, sin la web.
		ConnBlocks_LocalList(0, args);
		return Plugin_Handled;
	}
	if (args < 1)
	{
		char body[96];
		Format(body, sizeof(body), "\"p_steam\":\"%s\"", steam);
		if (!Bans_Post("csstv_conn_block_list", body, ConnBlocks_OnList, GetClientUserId(client)))
			ConnBlocks_LocalOrDeny(client, 0);
		return Plugin_Handled;
	}
	char arg[16];
	GetCmdArg(1, arg, sizeof(arg));
	int n = StringToInt(arg);
	if (g_bCbLocalList[client])
	{
		ConnBlocks_LocalOrDeny(client, n);
		return Plugin_Handled;
	}
	if (n < 1 || n > g_iCbIds[client])
	{
		ReplyToCommand(client, "%s Escribe !desbloquear para ver la lista y después !desbloquear <número>.", PREFIX);
		return Plugin_Handled;
	}
	char body[160];
	Format(body, sizeof(body), "\"p_steam\":\"%s\",\"p_id\":\"%s\"", steam, g_sCbIds[client][n - 1]);
	DataPack dp = new DataPack();
	dp.WriteCell(GetClientUserId(client));
	dp.WriteCell(n);
	if (!Bans_Post("csstv_conn_block_lift", body, ConnBlocks_OnLift, dp))
	{
		delete dp;
		ConnBlocks_LocalOrDeny(client, 0);
	}
	return Plugin_Handled;
}

/** Sin la web: la lista local, solo con el flag b. */
void ConnBlocks_LocalOrDeny(int client, int n)
{
	if (!CheckCommandAccess(client, "csstv_desbloquear_local", ADMFLAG_GENERIC, true))
	{
		PrintToChat(client, "%s La web no responde: prueba en un rato.", PREFIX);
		return;
	}
	ConnBlocks_LocalList(client, n);
}

/** La lista local (o levantar el número n de ella). */
void ConnBlocks_LocalList(int client, int n)
{
	ConnBlocks_AnyActive();
	if (client > 0)
	{
		g_bCbLocalList[client] = true;
		g_iCbIds[client] = 0;
	}
	if (client == 0 && n == 0 && GetCmdArgs() >= 1)
	{
		char arg[16];
		GetCmdArg(1, arg, sizeof(arg));
		n = StringToInt(arg);
	}
	int count = g_hCbLocal.Length;
	if (n >= 1 && n <= count)
	{
		char t[112], ip[48];
		g_hCbLocalText.GetString(n - 1, t, sizeof(t));
		SplitString(t, "|", ip, sizeof(ip));
		ConnBlocks_RemoveIp(ip);
		ReplyToCommand(client, "%s Bloqueo %d levantado: ya puede entrar.", PREFIX, n);
		LogAction(client, -1, "\"%L\" levantó un bloqueo de KACR (lista local)", client);
		return;
	}
	if (!count)
	{
		ReplyToCommand(client, "%s No hay nadie bloqueado por reconexión en este servidor.", PREFIX);
		return;
	}
	ReplyToCommand(client, "%s Bloqueados por reconexión en este servidor (la web no responde):", PREFIX);
	for (int i = 0; i < count; i++)
	{
		char t[112], ip[48], nick[64] = "?";
		g_hCbLocalText.GetString(i, t, sizeof(t));
		int bar = SplitString(t, "|", ip, sizeof(ip));
		if (bar > 0 && t[bar] != '\0')
			strcopy(nick, sizeof(nick), t[bar]);
		int left = g_hCbLocal.Get(i) - GetTime();
		ReplyToCommand(client, " %d. %s (%d s)", i + 1, nick, left > 0 ? left : 0);
	}
	ReplyToCommand(client, "%s !desbloquear <número> para levantarlo.", PREFIX);
}

public void ConnBlocks_OnList(bool success, const char[] error, System2HTTPRequest request, System2HTTPResponse response, HTTPRequestMethod method)
{
	int client = GetClientOfUserId(request.Any);
	if (!client)
		return;
	char out[4096];
	int status = Bans_Read(success, response, out, sizeof(out));
	if (status == 0 || status >= 500)
	{
		// Llega después de la consulta: sin esto, la respuesta iría a la consola.
		ReplySource old = SetCmdReplySource(SM_REPLY_TO_CHAT);
		ConnBlocks_LocalOrDeny(client, 0);
		SetCmdReplySource(old);
		return;
	}
	if (status != 200)
	{
		PrintToChat(client, "%s Solo soporte, moderadores y admins pueden levantar bloqueos.", PREFIX);
		return;
	}
	g_bCbLocalList[client] = false;
	g_iCbIds[client] = 0;
	if (!out[0])
	{
		PrintToChat(client, "%s No hay nadie bloqueado por reconexión.", PREFIX);
		return;
	}
	char rows[CB_MAX_LIST][160];
	int n = ExplodeString(out, ";", rows, sizeof(rows), sizeof(rows[]));
	PrintToChat(client, "%s Bloqueados por reconexión (1 minuto):", PREFIX);
	for (int i = 0; i < n; i++)
	{
		char f[4][64];
		if (ExplodeString(rows[i], "|", f, sizeof(f), sizeof(f[])) < 4)
			continue;
		strcopy(g_sCbIds[client][g_iCbIds[client]], sizeof(g_sCbIds[][]), f[0]);
		g_iCbIds[client]++;
		int left = StringToInt(f[3]) - GetTime();
		PrintToChat(client, " %d. %s, en %s (%d s)", g_iCbIds[client], f[2], f[1], left > 0 ? left : 0);
	}
	PrintToChat(client, "%s !desbloquear <número> para levantarlo.", PREFIX);
}

public void ConnBlocks_OnLift(bool success, const char[] error, System2HTTPRequest request, System2HTTPResponse response, HTTPRequestMethod method)
{
	DataPack dp = view_as<DataPack>(request.Any);
	dp.Reset();
	int client = GetClientOfUserId(dp.ReadCell());
	int n = dp.ReadCell();
	delete dp;
	char out[256];
	int status = Bans_Read(success, response, out, sizeof(out));
	if (status == 200)
	{
		// La IP viene solo si el bloqueo es de este servidor: removeip en el acto. Si es de otro, lo toma su poll.
		if (out[0])
			ConnBlocks_RemoveIp(out);
		if (client)
			PrintToChat(client, "%s Bloqueo %d levantado: ya puede entrar.", PREFIX, n);
		LogAction(client, -1, "\"%L\" levantó un bloqueo de KACR", client);
		return;
	}
	if (!client)
		return;
	if (status == 0 || status >= 500)
		PrintToChat(client, "%s La web no responde: prueba en un rato.", PREFIX);
	else if (StrContains(out, "vigente") != -1)
		PrintToChat(client, "%s Ese bloqueo ya venció o ya lo levantaron.", PREFIX);
	else
		PrintToChat(client, "%s Solo soporte, moderadores y admins pueden levantar bloqueos.", PREFIX);
}
