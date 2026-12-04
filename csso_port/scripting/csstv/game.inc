/**
 * Juego en el que corre el plugin: CS:S v34 (carpeta "cstrike") o CS Source Offensive 2.1
 * (carpeta "csso", con el Metamod y el SourceMod de sourcemod-offensive, solo 32 bits).
 * El mismo .smx sirve para los dos: se detecta al cargar (2026-12-03-csso).
 *
 * Diferencias de CSSO que toca este include:
 * - Armas de CS:GO: glock18, hkp2000, usp_silencer, m4a4, m4a1_silencer, galilar, sg553,
 *   ssg08, mp7, mp9, molotov, etc. Los cuchillos tienen skin (knife_t, knife_karambit...).
 * - player_death: "blind" y "thrusmoke" (en ClientMod son "attackerblind" y "smoke").
 * - No hay ClientMod: CM_GetClientModAuth no existe y se usan los colores básicos.
 */

#if defined _csstv_game_included
	#endinput
#endif
#define _csstv_game_included

bool g_bGameCSSO;

void Game_Init()
{
	char folder[32];
	GetGameFolderName(folder, sizeof(folder));
	g_bGameCSSO = StrEqual(folder, "csso", false);
}

stock bool Game_IsCSSO()
{
	return g_bGameCSSO;
}

/** Código del juego tal como lo guarda la base: "v34" o "csso". */
stock void Game_Code(char[] out, int maxlen)
{
	strcopy(out, maxlen, g_bGameCSSO ? "csso" : "v34");
}

/**
 * Nombre de arma de player_death (o de una clase sin "weapon_") llevado al que usan las stats:
 * todos los cuchillos son "knife", el fuego de la molotov es "molotov" y se quita el "_off"
 * de las armas con silenciador sacado. En v34 no cambia nada.
 */
stock void Game_NormalizeWeapon(char[] weapon, int maxlen)
{
	if (!g_bGameCSSO)
		return;
	if (StrContains(weapon, "weapon_") == 0)
		strcopy(weapon, maxlen, weapon[7]);
	if (StrContains(weapon, "knife") == 0 || StrEqual(weapon, "bayonet"))
	{
		strcopy(weapon, maxlen, "knife");
		return;
	}
	if (StrEqual(weapon, "inferno") || StrEqual(weapon, "incgrenade") || StrEqual(weapon, "incendiarygrenade"))
	{
		strcopy(weapon, maxlen, "molotov");
		return;
	}
	int n = strlen(weapon);
	if (n > 4 && StrEqual(weapon[n - 4], "_off"))
		weapon[n - 4] = '\0';
}

/** Campo de player_death para "el atacante estaba encandilado". */
stock void Game_DeathBlindField(char[] out, int maxlen)
{
	strcopy(out, maxlen, g_bGameCSSO ? "blind" : "attackerblind");
}

/** Campo de player_death para "a través de un humo". */
stock void Game_DeathSmokeField(char[] out, int maxlen)
{
	strcopy(out, maxlen, g_bGameCSSO ? "thrusmoke" : "smoke");
}

/** Pistolas de cada juego (clases con "weapon_"). */
stock bool Game_IsPistolClass(const char[] cls)
{
	static const char v34[][] = { "weapon_glock", "weapon_usp", "weapon_p228", "weapon_deagle", "weapon_elite", "weapon_fiveseven" };
	static const char csso[][] = { "weapon_glock18", "weapon_hkp2000", "weapon_usp_silencer", "weapon_p250", "weapon_deagle",
		"weapon_elite", "weapon_fiveseven", "weapon_tec9", "weapon_cz75a", "weapon_revolver" };
	if (g_bGameCSSO)
	{
		for (int i = 0; i < sizeof(csso); i++)
			if (StrEqual(cls, csso[i]))
				return true;
		return false;
	}
	for (int i = 0; i < sizeof(v34); i++)
		if (StrEqual(cls, v34[i]))
			return true;
	return false;
}

/** Granadas de cada juego (clase con "weapon_"). */
stock bool Game_IsGrenadeClass(const char[] cls)
{
	if (StrContains(cls, "grenade") != -1 || StrEqual(cls, "weapon_flashbang"))
		return true;
	return g_bGameCSSO && (StrEqual(cls, "weapon_molotov") || StrEqual(cls, "weapon_decoy"));
}

/**
 * Flags de un cvar secreto que se carga desde un .cfg (token, webhook). En v34 lleva FCVAR_DONTRECORD,
 * pero el motor de CSSO ignora en los .cfg los cvars con ese flag (queda vacío), así que ahí va sin él.
 * Llamar a Game_Init() antes.
 */
stock int Game_SecretCvarFlags()
{
	return g_bGameCSSO ? FCVAR_PROTECTED : (FCVAR_PROTECTED | FCVAR_DONTRECORD);
}

/**
 * "reason" de round_end en la numeración de CS:S (la de v34: 0 bomba, 6 desactivada, 7 CT, 8 T, 9 empate…),
 * para que la web reciba lo mismo de los dos juegos. CSSO numera solo los motivos que tiene, en el
 * mismo orden (los marcados "SO" en cstrike.inc): 0 bomba, 1 desactivada, 2 CT, 3 T, 4 empate,
 * 5 rehenes rescatados, 6 objetivo salvado, 7 rehenes no rescatados, 8 comienzo, 9 y 10 rendición.
 */
stock int Game_NormalizeRoundReason(int reason)
{
	if (!g_bGameCSSO)
		return reason;
	static const int css[] = { 0, 6, 7, 8, 9, 10, 11, 12, 15, 16, 17 };
	return reason >= 0 && reason < sizeof(css) ? css[reason] : reason;
}

/** Rifle por defecto de cada lado (TEAM_T = 2, TEAM_CT = 3). */
stock void Game_DefaultRifle(int team, char[] out, int maxlen)
{
	if (team == 2)
		strcopy(out, maxlen, "weapon_ak47");
	else
		strcopy(out, maxlen, g_bGameCSSO ? "weapon_m4a4" : "weapon_m4a1");
}
