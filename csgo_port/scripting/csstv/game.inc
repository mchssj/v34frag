/**
 * Juego en el que corre el plugin, detectado al cargar por la carpeta del juego:
 * - "cstrike": CS:S v34 (ClientMod).
 * - "csso":    CS Source Offensive 2.1, con el SourceMod de sourcemod-offensive (solo Windows de 32 bits).
 * - "csgo":    CS:GO (la última versión, la de CS:GO Legacy), con el SourceMod y el Metamod oficiales.
 * El mismo .smx sirve para los tres (csso_port y csgo_port).
 *
 * CSSO y CS:GO tienen las armas de CS:GO ("juego GO", Game_IsGO), pero no las nombran igual:
 *
 * | Arma      | CSSO (clase y player_death)  | CS:GO (player_death)  | CS:GO (clase de la entidad)   |
 * |-----------|------------------------------|-----------------------|-------------------------------|
 * | Glock-18  | glock18                      | glock                 | weapon_glock                  |
 * | M4A4      | m4a4                         | m4a1                  | weapon_m4a1                   |
 * | SG 553    | sg553                        | sg556                 | weapon_sg556                  |
 * | M4A1-S    | m4a1_silencer                | m4a1_silencer         | weapon_m4a1 (índice 60)       |
 * | USP-S     | usp_silencer                 | usp_silencer          | weapon_hkp2000 (índice 61)    |
 * | CZ75-Auto | cz75a                        | cz75a                 | weapon_p250 (índice 63)       |
 * | R8        | revolver                     | revolver              | weapon_deagle (índice 64)     |
 * | MP5-SD    | mp5sd                        | mp5sd                 | weapon_mp7 (índice 23)        |
 *
 * En CS:GO las stats guardan los nombres de player_death tal cual (decidido por Kyan el 2026-12-03): "m4a1" es la M4A4.
 * La base distingue el juego de cada partida ("game"), así que no se mezcla con la M4A1 de v34.
 * Para la clase real de un arma en la mano, usar Game_WeaponClass (en CS:GO mira m_iItemDefinitionIndex).
 *
 * Otras diferencias:
 * - player_death: v34 "attackerblind"/"smoke", CSSO "blind"/"thrusmoke", CS:GO "attackerblind"/"thrusmoke".
 * - round_end "reason": CSSO numera solo sus motivos y CS:GO suma 1 a la numeración de CS:S (Game_NormalizeRoundReason).
 * - m_iAmmo de las granadas: v34 y CSSO 11/12/13 (HE, flash, humo), CSSO 16 molotov; CS:GO 14/15/16 y 17 molotov.
 * - Ni CSSO ni CS:GO tienen ClientMod.
 */

#if defined _csstv_game_included
	#endinput
#endif
#define _csstv_game_included

#define GAME_V34  0
#define GAME_CSSO 1
#define GAME_CSGO 2

int g_iGame;

void Game_Init()
{
	char folder[32];
	GetGameFolderName(folder, sizeof(folder));
	if (StrEqual(folder, "csso", false))
		g_iGame = GAME_CSSO;
	else if (StrEqual(folder, "csgo", false))
		g_iGame = GAME_CSGO;
	else
		g_iGame = GAME_V34;
}

stock bool Game_IsCSSO()
{
	return g_iGame == GAME_CSSO;
}

stock bool Game_IsCSGO()
{
	return g_iGame == GAME_CSGO;
}

/** CSSO o CS:GO: armas de CS:GO, cuchillo de T "weapon_knife_t", molotov, sin ClientMod ni agente del anticheat. */
stock bool Game_IsGO()
{
	return g_iGame != GAME_V34;
}

/** Código del juego tal como lo guarda la base: "v34", "csso" o "csgo". */
stock void Game_Code(char[] out, int maxlen)
{
	static const char codes[][] = { "v34", "csso", "csgo" };
	strcopy(out, maxlen, codes[g_iGame]);
}

/**
 * Nombre de arma de player_death (o de una clase, con o sin "weapon_") llevado al que usan las stats:
 * todos los cuchillos son "knife", el fuego de la molotov y la incendiaria es "molotov" y se quita el "_off"
 * de las armas con silenciador sacado. En v34 no cambia nada.
 */
stock void Game_NormalizeWeapon(char[] weapon, int maxlen)
{
	if (g_iGame == GAME_V34)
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

/**
 * Clase de un arma ("weapon_..."). En CS:GO, las variantes que comparten clase con otra (M4A1-S, USP-S, CZ75-Auto,
 * R8 y MP5-SD) se distinguen por m_iItemDefinitionIndex; así se pueden volver a dar con GivePlayerItem.
 */
stock void Game_WeaponClass(int weapon, char[] cls, int maxlen)
{
	GetEdictClassname(weapon, cls, maxlen);
	if (g_iGame != GAME_CSGO || !HasEntProp(weapon, Prop_Send, "m_iItemDefinitionIndex"))
		return;
	switch (GetEntProp(weapon, Prop_Send, "m_iItemDefinitionIndex"))
	{
		case 23: strcopy(cls, maxlen, "weapon_mp5sd");
		case 60: strcopy(cls, maxlen, "weapon_m4a1_silencer");
		case 61: strcopy(cls, maxlen, "weapon_usp_silencer");
		case 63: strcopy(cls, maxlen, "weapon_cz75a");
		case 64: strcopy(cls, maxlen, "weapon_revolver");
	}
}

/** Campo de player_death para "el atacante estaba encandilado". */
stock void Game_DeathBlindField(char[] out, int maxlen)
{
	strcopy(out, maxlen, g_iGame == GAME_CSSO ? "blind" : "attackerblind");
}

/** Campo de player_death para "a través de un humo". */
stock void Game_DeathSmokeField(char[] out, int maxlen)
{
	strcopy(out, maxlen, g_iGame == GAME_V34 ? "smoke" : "thrusmoke");
}

/** Pistolas de cada juego (clases con "weapon_", las de Game_WeaponClass). */
stock bool Game_IsPistolClass(const char[] cls)
{
	static const char v34[][] = { "weapon_glock", "weapon_usp", "weapon_p228", "weapon_deagle", "weapon_elite", "weapon_fiveseven" };
	static const char go[][] = { "weapon_glock18", "weapon_glock", "weapon_hkp2000", "weapon_usp_silencer", "weapon_p250",
		"weapon_deagle", "weapon_elite", "weapon_fiveseven", "weapon_tec9", "weapon_cz75a", "weapon_revolver" };
	if (g_iGame != GAME_V34)
	{
		for (int i = 0; i < sizeof(go); i++)
			if (StrEqual(cls, go[i]))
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
	return g_iGame != GAME_V34 && (StrEqual(cls, "weapon_molotov") || StrEqual(cls, "weapon_decoy"));
}

/** Clase de la incendiaria de los CT (solo CSSO y CS:GO). */
stock void Game_IncendiaryClass(char[] out, int maxlen)
{
	strcopy(out, maxlen, g_iGame == GAME_CSGO ? "weapon_incgrenade" : "weapon_incendiarygrenade");
}

/** Índices de m_iAmmo de las granadas. HE, flash y humo van seguidos en los tres juegos. */
stock int Game_AmmoHE()
{
	return g_iGame == GAME_CSGO ? 14 : 11;
}

stock int Game_AmmoFlash()
{
	return Game_AmmoHE() + 1;
}

stock int Game_AmmoSmoke()
{
	return Game_AmmoHE() + 2;
}

/** Molotov e incendiaria (comparten el lugar). -1 en v34, que no las tiene. */
stock int Game_AmmoMolotov()
{
	switch (g_iGame)
	{
		case GAME_CSSO: return 16;
		case GAME_CSGO: return 17;
	}
	return -1;
}

/**
 * Flags de un cvar secreto que se carga desde un .cfg (token, webhook). En v34 y CS:GO lleva FCVAR_DONTRECORD,
 * pero el motor de CSSO ignora en los .cfg los cvars con ese flag (queda vacío), así que ahí va sin él.
 * Llamar a Game_Init() antes.
 */
stock int Game_SecretCvarFlags()
{
	return g_iGame == GAME_CSSO ? FCVAR_PROTECTED : (FCVAR_PROTECTED | FCVAR_DONTRECORD);
}

/**
 * "reason" de round_end en la numeración de CS:S (la de v34: 0 bomba, 6 desactivada, 7 CT, 8 T, 9 empate…),
 * para que la web reciba lo mismo de los tres juegos.
 * - CSSO numera solo los motivos que tiene, en el mismo orden (los marcados "SO" en cstrike.inc): 0 bomba,
 *   1 desactivada, 2 CT, 3 T, 4 empate, 5 rehenes rescatados, 6 objetivo salvado, 7 rehenes no rescatados,
 *   8 comienzo, 9 y 10 rendición.
 * - CS:GO usa la numeración de CS:S más 1 (1 bomba, 7 desactivada, 8 CT, 9 T, 10 empate…).
 */
stock int Game_NormalizeRoundReason(int reason)
{
	if (g_iGame == GAME_CSGO)
		return reason > 0 ? reason - 1 : reason;
	if (g_iGame != GAME_CSSO)
		return reason;
	static const int css[] = { 0, 6, 7, 8, 9, 10, 11, 12, 15, 16, 17 };
	return reason >= 0 && reason < sizeof(css) ? css[reason] : reason;
}

/** Rifle por defecto de cada lado (TEAM_T = 2, TEAM_CT = 3). En CS:GO "weapon_m4a1" es la M4A4. */
stock void Game_DefaultRifle(int team, char[] out, int maxlen)
{
	if (team == 2)
		strcopy(out, maxlen, "weapon_ak47");
	else
		strcopy(out, maxlen, g_iGame == GAME_CSSO ? "weapon_m4a4" : "weapon_m4a1");
}
