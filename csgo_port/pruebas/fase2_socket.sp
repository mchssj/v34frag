// Prueba de CS:GO: la extensión Socket recompilada manda UDP (lo que usa csstv_hud).
// Abre un socket UDP a 127.0.0.1:27599 (el relay falso de mock_supabase.mjs), manda un paquete al
// conectar y otro por segundo durante 5 s, y además uno con SocketSendTo sin conectar.
// Escribe en addons/sourcemod/logs/fase2_socket.log lo que pasa.

#include <sourcemod>
#include <socket>

#pragma semicolon 1
#pragma newdecls required

char g_sLog[PLATFORM_MAX_PATH];
Socket g_hSock;
int g_iSent;

public Plugin myinfo = { name = "CS:GO prueba de Socket", author = "CMLeague", description = "", version = "0.1" };

public void OnPluginStart()
{
	BuildPath(Path_SM, g_sLog, sizeof(g_sLog), "logs/fase2_socket.log");
	g_hSock = SocketCreate(SOCKET_UDP, OnErr);
	LogToFileEx(g_sLog, "SocketCreate: %d", g_hSock != null);
	SocketConnect(g_hSock, OnConn, OnRecv, OnDisc, "127.0.0.1", 27599);

	Socket s2 = SocketCreate(SOCKET_UDP, OnErr);
	SocketSendTo(s2, "CMH1|prueba|0|sendto|hola", -1, "127.0.0.1", 27599);
	LogToFileEx(g_sLog, "SendTo pedido");
}

// Con bots en los equipos, csstv_hud empieza a mandar: a los 20 s se pide su estado (sale en la consola).
public void OnMapStart()
{
	CreateTimer(5.0, T_Bots, _, TIMER_FLAG_NO_MAPCHANGE);
	CreateTimer(20.0, T_HudStatus, _, TIMER_FLAG_NO_MAPCHANGE);
}

public Action T_Bots(Handle t)
{
	ServerCommand("sv_hibernate_when_empty 0; bot_join_after_player 0; bot_quota_mode normal; bot_quota 4; mp_warmup_end");
	return Plugin_Stop;
}

public Action T_HudStatus(Handle t)
{
	ServerCommand("csstv_hud_status");
	return Plugin_Stop;
}

public void OnConn(Socket s, any arg)
{
	LogToFileEx(g_sLog, "conectado");
	CreateTimer(1.0, T_Send, _, TIMER_REPEAT);
}

public Action T_Send(Handle t)
{
	char buf[64];
	int len = FormatEx(buf, sizeof(buf), "CMH1|prueba|%d|send|hola", ++g_iSent);
	SocketSend(g_hSock, buf, len);
	LogToFileEx(g_sLog, "SocketSend %d (%d bytes)", g_iSent, len);
	return g_iSent >= 5 ? Plugin_Stop : Plugin_Continue;
}

public void OnRecv(Socket s, const char[] data, const int size, any arg) {}

public void OnDisc(Socket s, any arg)
{
	LogToFileEx(g_sLog, "desconectado");
}

public void OnErr(Socket s, const int type, const int num, any arg)
{
	LogToFileEx(g_sLog, "error %d (%d)", type, num);
}
