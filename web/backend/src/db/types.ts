
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "ac_admin_actions": {
                  Row: {
                    "action": string,"actor": string | null,"created_at": string,"detail": NonNullable<Json>,"id": number
                  }
                  Insert: {
                    "action": string,"actor"?: string | null,"created_at"?: string,"detail"?: NonNullable<Json>,"id"?: never
                  }
                  Update: {
                    "action"?: string,"actor"?: string | null,"created_at"?: string,"detail"?: NonNullable<Json>,"id"?: never
                  }
                  Relationships: [
                    
                  ]
                },"ac_aim_stats": {
                  Row: {
                    "created_at": string,"headshots": number,"id": number,"kills": number,"map": string | null,"match_uid": string | null,"max_snap": number,"player_id": string | null,"server_id": string,"smoke_kills": number,"snaps": number,"steam_id": string
                  }
                  Insert: {
                    "created_at"?: string,"headshots": number,"id"?: never,"kills": number,"map"?: string | null,"match_uid"?: string | null,"max_snap"?: number,"player_id"?: string | null,"server_id": string,"smoke_kills": number,"snaps": number,"steam_id": string
                  }
                  Update: {
                    "created_at"?: string,"headshots"?: number,"id"?: never,"kills"?: number,"map"?: string | null,"match_uid"?: string | null,"max_snap"?: number,"player_id"?: string | null,"server_id"?: string,"smoke_kills"?: number,"snaps"?: number,"steam_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_aim_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_aim_stats_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_aim_stats_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_aim_stats_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_blocked_attempts": {
                  Row: {
                    "created_at": string,"id": number,"ip": string | null,"machine_id": string,"score": number | null,"stage": string,"steam_id": string | null,"user_id": string | null
                  }
                  Insert: {
                    "created_at"?: string,"id"?: never,"ip"?: string | null,"machine_id": string,"score"?: number | null,"stage": string,"steam_id"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"ip"?: string | null,"machine_id"?: string,"score"?: number | null,"stage"?: string,"steam_id"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_blocked_attempts_machine_id_fkey"
      columns: ["machine_id"]
isOneToOne: false
      referencedRelation: "ac_machines"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_capture_requests": {
                  Row: {
                    "created_at": string,"id": string,"reason": string,"requested_by": string | null,"resolved_at": string | null,"session_id": string,"status": string
                  }
                  Insert: {
                    "created_at"?: string,"id"?: string,"reason": string,"requested_by"?: string | null,"resolved_at"?: string | null,"session_id": string,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"reason"?: string,"requested_by"?: string | null,"resolved_at"?: string | null,"session_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_capture_requests_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "ac_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_config": {
                  Row: {
                    "agent_config": NonNullable<Json>,"agent_hashes": (string)[],"agent_latest": Json | null,"agent_min_by_game": NonNullable<Json>,"agent_min_version": string | null,"api_secret_hash": string | null,"capture_max_s": number,"capture_min_s": number,"id": number,"open_until": string | null,"require_scope": string,"retention_days": number,"risk_ip_days": number,"risk_ip_enabled": boolean,"risk_min_matches": number,"screenshot_retention_days": number,"updated_at": string
                  }
                  Insert: {
                    "agent_config"?: NonNullable<Json>,"agent_hashes"?: (string)[],"agent_latest"?: Json | null,"agent_min_by_game"?: NonNullable<Json>,"agent_min_version"?: string | null,"api_secret_hash"?: string | null,"capture_max_s"?: number,"capture_min_s"?: number,"id"?: number,"open_until"?: string | null,"require_scope"?: string,"retention_days"?: number,"risk_ip_days"?: number,"risk_ip_enabled"?: boolean,"risk_min_matches"?: number,"screenshot_retention_days"?: number,"updated_at"?: string
                  }
                  Update: {
                    "agent_config"?: NonNullable<Json>,"agent_hashes"?: (string)[],"agent_latest"?: Json | null,"agent_min_by_game"?: NonNullable<Json>,"agent_min_version"?: string | null,"api_secret_hash"?: string | null,"capture_max_s"?: number,"capture_min_s"?: number,"id"?: number,"open_until"?: string | null,"require_scope"?: string,"retention_days"?: number,"risk_ip_days"?: number,"risk_ip_enabled"?: boolean,"risk_min_matches"?: number,"screenshot_retention_days"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ac_devices": {
                  Row: {
                    "access_expires_at": string,"access_hash": string,"agent_ok": boolean | null,"agent_sha": string | null,"agent_version": string | null,"created_at": string,"game_clientmod": boolean | null,"game_csgo": boolean | null,"game_csso": boolean | null,"game_eac": boolean | null,"game_eac_why": string | null,"game_hl2": boolean | null,"game_ports": (number)[] | null,"game_reported_at": string | null,"hb_last_ts": number | null,"id": string,"last_ip": string | null,"last_seen_at": string | null,"machine_id": string | null,"name": string,"public_key": string | null,"refresh_hash": string,"revoked_at": string | null,"user_id": string
                  }
                  Insert: {
                    "access_expires_at": string,"access_hash": string,"agent_ok"?: boolean | null,"agent_sha"?: string | null,"agent_version"?: string | null,"created_at"?: string,"game_clientmod"?: boolean | null,"game_csgo"?: boolean | null,"game_csso"?: boolean | null,"game_eac"?: boolean | null,"game_eac_why"?: string | null,"game_hl2"?: boolean | null,"game_ports"?: (number)[] | null,"game_reported_at"?: string | null,"hb_last_ts"?: number | null,"id"?: string,"last_ip"?: string | null,"last_seen_at"?: string | null,"machine_id"?: string | null,"name": string,"public_key"?: string | null,"refresh_hash": string,"revoked_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "access_expires_at"?: string,"access_hash"?: string,"agent_ok"?: boolean | null,"agent_sha"?: string | null,"agent_version"?: string | null,"created_at"?: string,"game_clientmod"?: boolean | null,"game_csgo"?: boolean | null,"game_csso"?: boolean | null,"game_eac"?: boolean | null,"game_eac_why"?: string | null,"game_hl2"?: boolean | null,"game_ports"?: (number)[] | null,"game_reported_at"?: string | null,"hb_last_ts"?: number | null,"id"?: string,"last_ip"?: string | null,"last_seen_at"?: string | null,"machine_id"?: string | null,"name"?: string,"public_key"?: string | null,"refresh_hash"?: string,"revoked_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_devices_machine_id_fkey"
      columns: ["machine_id"]
isOneToOne: false
      referencedRelation: "ac_machines"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_evidence": {
                  Row: {
                    "entry": string,"entry_hash": string,"id": number,"item_sha": string,"kind": string,"prev_hash": string,"raw": string | null,"received_at": string,"ref_id": string | null,"seq": number,"session_id": string,"signature": string
                  }
                  Insert: {
                    "entry": string,"entry_hash": string,"id"?: never,"item_sha": string,"kind": string,"prev_hash": string,"raw"?: string | null,"received_at"?: string,"ref_id"?: string | null,"seq": number,"session_id": string,"signature": string
                  }
                  Update: {
                    "entry"?: string,"entry_hash"?: string,"id"?: never,"item_sha"?: string,"kind"?: string,"prev_hash"?: string,"raw"?: string | null,"received_at"?: string,"ref_id"?: string | null,"seq"?: number,"session_id"?: string,"signature"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_evidence_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "ac_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_flags": {
                  Row: {
                    "created_at": string,"dedupe": string,"detail": NonNullable<Json>,"event_id": number | null,"id": number,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"rule": string,"session_id": string,"severity": number
                  }
                  Insert: {
                    "created_at"?: string,"dedupe"?: string,"detail"?: NonNullable<Json>,"event_id"?: number | null,"id"?: never,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"rule": string,"session_id": string,"severity": number
                  }
                  Update: {
                    "created_at"?: string,"dedupe"?: string,"detail"?: NonNullable<Json>,"event_id"?: number | null,"id"?: never,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"rule"?: string,"session_id"?: string,"severity"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_flags_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "ac_process_events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_flags_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "ac_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_integrity_logs": {
                  Row: {
                    "checked_by": string | null,"created_at": string,"detail": NonNullable<Json>,"id": number,"result": string,"session_id": string
                  }
                  Insert: {
                    "checked_by"?: string | null,"created_at"?: string,"detail"?: NonNullable<Json>,"id"?: never,"result": string,"session_id": string
                  }
                  Update: {
                    "checked_by"?: string | null,"created_at"?: string,"detail"?: NonNullable<Json>,"id"?: never,"result"?: string,"session_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_integrity_logs_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "ac_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_link_requests": {
                  Row: {
                    "agent_version": string | null,"approved_at": string | null,"approved_by": string | null,"claimed_at": string | null,"created_at": string,"device_code_hash": string,"device_name": string,"expires_at": string,"id": string,"machine_id": string | null,"user_code": string
                  }
                  Insert: {
                    "agent_version"?: string | null,"approved_at"?: string | null,"approved_by"?: string | null,"claimed_at"?: string | null,"created_at"?: string,"device_code_hash": string,"device_name": string,"expires_at": string,"id"?: string,"machine_id"?: string | null,"user_code": string
                  }
                  Update: {
                    "agent_version"?: string | null,"approved_at"?: string | null,"approved_by"?: string | null,"claimed_at"?: string | null,"created_at"?: string,"device_code_hash"?: string,"device_name"?: string,"expires_at"?: string,"id"?: string,"machine_id"?: string | null,"user_code"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_link_requests_machine_id_fkey"
      columns: ["machine_id"]
isOneToOne: false
      referencedRelation: "ac_machines"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_machine_bans": {
                  Row: {
                    "ban_id": string | null,"created_at": string,"created_by": string | null,"id": string,"lift_reason": string | null,"lifted_at": string | null,"lifted_by": string | null,"machine_id": string,"reason": string
                  }
                  Insert: {
                    "ban_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"lift_reason"?: string | null,"lifted_at"?: string | null,"lifted_by"?: string | null,"machine_id": string,"reason": string
                  }
                  Update: {
                    "ban_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"lift_reason"?: string | null,"lifted_at"?: string | null,"lifted_by"?: string | null,"machine_id"?: string,"reason"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_machine_bans_ban_id_fkey"
      columns: ["ban_id"]
isOneToOne: false
      referencedRelation: "ban_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_machine_bans_ban_id_fkey"
      columns: ["ban_id"]
isOneToOne: false
      referencedRelation: "bans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_machine_bans_machine_id_fkey"
      columns: ["machine_id"]
isOneToOne: false
      referencedRelation: "ac_machines"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_machine_exceptions": {
                  Row: {
                    "created_at": string,"created_by": string | null,"machine_id": string,"note": string | null,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"machine_id": string,"note"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"machine_id"?: string,"note"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_machine_exceptions_machine_id_fkey"
      columns: ["machine_id"]
isOneToOne: false
      referencedRelation: "ac_machines"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_machine_ids": {
                  Row: {
                    "first_seen_at": string,"hash": string,"kind": string,"last_seen_at": string,"machine_id": string
                  }
                  Insert: {
                    "first_seen_at"?: string,"hash": string,"kind": string,"last_seen_at"?: string,"machine_id": string
                  }
                  Update: {
                    "first_seen_at"?: string,"hash"?: string,"kind"?: string,"last_seen_at"?: string,"machine_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_machine_ids_machine_id_fkey"
      columns: ["machine_id"]
isOneToOne: false
      referencedRelation: "ac_machines"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_machines": {
                  Row: {
                    "first_seen_at": string,"id": string,"last_seen_at": string
                  }
                  Insert: {
                    "first_seen_at"?: string,"id"?: string,"last_seen_at"?: string
                  }
                  Update: {
                    "first_seen_at"?: string,"id"?: string,"last_seen_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ac_process_events": {
                  Row: {
                    "client_id": string,"detail": Json | null,"id": number,"kind": string,"name": string,"note": string | null,"observed_at": string,"path": string | null,"pid": number,"publisher": string | null,"received_at": string,"session_id": string,"sha256": string | null,"signature": string | null,"started_at": string | null
                  }
                  Insert: {
                    "client_id": string,"detail"?: Json | null,"id"?: never,"kind": string,"name": string,"note"?: string | null,"observed_at": string,"path"?: string | null,"pid": number,"publisher"?: string | null,"received_at"?: string,"session_id": string,"sha256"?: string | null,"signature"?: string | null,"started_at"?: string | null
                  }
                  Update: {
                    "client_id"?: string,"detail"?: Json | null,"id"?: never,"kind"?: string,"name"?: string,"note"?: string | null,"observed_at"?: string,"path"?: string | null,"pid"?: number,"publisher"?: string | null,"received_at"?: string,"session_id"?: string,"sha256"?: string | null,"signature"?: string | null,"started_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_process_events_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "ac_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_required_overrides": {
                  Row: {
                    "created_at": string,"created_by": string | null,"expires_at": string | null,"kind": string,"note": string | null,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string | null,"kind": string,"note"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string | null,"kind"?: string,"note"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ac_screenshots": {
                  Row: {
                    "client_id": string,"created_at": string,"height": number,"id": string,"kind": string,"method": string,"purged_at": string | null,"request_id": string | null,"session_id": string,"sha256": string,"size_bytes": number,"storage_path": string,"stored_at": string | null,"taken_at": string,"width": number
                  }
                  Insert: {
                    "client_id": string,"created_at"?: string,"height": number,"id"?: string,"kind": string,"method": string,"purged_at"?: string | null,"request_id"?: string | null,"session_id": string,"sha256": string,"size_bytes": number,"storage_path": string,"stored_at"?: string | null,"taken_at": string,"width": number
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"height"?: number,"id"?: string,"kind"?: string,"method"?: string,"purged_at"?: string | null,"request_id"?: string | null,"session_id"?: string,"sha256"?: string,"size_bytes"?: number,"storage_path"?: string,"stored_at"?: string | null,"taken_at"?: string,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_screenshots_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "ac_capture_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_screenshots_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "ac_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_server_policy": {
                  Row: {
                    "enforce_always": boolean,"enforce_mixes": boolean,"protected": boolean,"server_id": string,"updated_at": string
                  }
                  Insert: {
                    "enforce_always"?: boolean,"enforce_mixes"?: boolean,"protected"?: boolean,"server_id": string,"updated_at"?: string
                  }
                  Update: {
                    "enforce_always"?: boolean,"enforce_mixes"?: boolean,"protected"?: boolean,"server_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_server_policy_server_id_fkey"
      columns: ["server_id"]
isOneToOne: true
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_server_policy_server_id_fkey"
      columns: ["server_id"]
isOneToOne: true
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_server_policy_server_id_fkey"
      columns: ["server_id"]
isOneToOne: true
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_sessions": {
                  Row: {
                    "device_id": string,"end_reason": string | null,"ended_at": string | null,"held": boolean,"id": string,"last_contact_at": string,"match_uid": string | null,"player_id": string,"server_id": string,"started_at": string,"status": string,"steam_id": string,"user_id": string
                  }
                  Insert: {
                    "device_id": string,"end_reason"?: string | null,"ended_at"?: string | null,"held"?: boolean,"id"?: string,"last_contact_at"?: string,"match_uid"?: string | null,"player_id": string,"server_id": string,"started_at"?: string,"status"?: string,"steam_id": string,"user_id": string
                  }
                  Update: {
                    "device_id"?: string,"end_reason"?: string | null,"ended_at"?: string | null,"held"?: boolean,"id"?: string,"last_contact_at"?: string,"match_uid"?: string | null,"player_id"?: string,"server_id"?: string,"started_at"?: string,"status"?: string,"steam_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ac_sessions_device_id_fkey"
      columns: ["device_id"]
isOneToOne: false
      referencedRelation: "ac_devices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_sessions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ac_sessions_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_sessions_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ac_sessions_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"ac_signatures": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"kinds": (string)[] | null,"label": string,"name": string | null,"sha256": string | null,"verdict": string
                  }
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"kinds"?: (string)[] | null,"label": string,"name"?: string | null,"sha256"?: string | null,"verdict": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"kinds"?: (string)[] | null,"label"?: string,"name"?: string | null,"sha256"?: string | null,"verdict"?: string
                  }
                  Relationships: [
                    
                  ]
                },"account_admin_actions": {
                  Row: {
                    "action": string,"admin_id": string | null,"created_at": string,"id": number,"user_id": string | null
                  }
                  Insert: {
                    "action": string,"admin_id"?: string | null,"created_at"?: string,"id"?: never,"user_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"admin_id"?: string | null,"created_at"?: string,"id"?: never,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"account_ips": {
                  Row: {
                    "first_seen_at": string,"ip": unknown,"last_seen_at": string,"times": number,"user_id": string,"vpn_category": string | null,"vpn_source": string | null
                  }
                  Insert: {
                    "first_seen_at"?: string,"ip": unknown,"last_seen_at"?: string,"times"?: number,"user_id": string,"vpn_category"?: string | null,"vpn_source"?: string | null
                  }
                  Update: {
                    "first_seen_at"?: string,"ip"?: unknown,"last_seen_at"?: string,"times"?: number,"user_id"?: string,"vpn_category"?: string | null,"vpn_source"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"ban_ip_exceptions": {
                  Row: {
                    "ban_ip_id": string,"created_at": string,"created_by": string | null,"id": string,"player_id": string | null,"user_id": string | null
                  }
                  Insert: {
                    "ban_ip_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"player_id"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "ban_ip_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"player_id"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ban_ip_exceptions_ban_ip_id_fkey"
      columns: ["ban_ip_id"]
isOneToOne: false
      referencedRelation: "ban_ips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "ban_ip_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"ban_ips": {
                  Row: {
                    "ban_id": string | null,"created_at": string,"created_by": string | null,"created_by_name": string | null,"created_by_steam": string | null,"expires_at": string,"game": string | null,"id": string,"ip": unknown,"lifted_at": string | null,"lifted_by": string | null,"lifted_by_name": string | null,"lifted_by_steam": string | null,"reason": string | null,"server_id": string | null,"source": string
                  }
                  Insert: {
                    "ban_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"created_by_name"?: string | null,"created_by_steam"?: string | null,"expires_at": string,"game"?: string | null,"id"?: string,"ip": unknown,"lifted_at"?: string | null,"lifted_by"?: string | null,"lifted_by_name"?: string | null,"lifted_by_steam"?: string | null,"reason"?: string | null,"server_id"?: string | null,"source"?: string
                  }
                  Update: {
                    "ban_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"created_by_name"?: string | null,"created_by_steam"?: string | null,"expires_at"?: string,"game"?: string | null,"id"?: string,"ip"?: unknown,"lifted_at"?: string | null,"lifted_by"?: string | null,"lifted_by_name"?: string | null,"lifted_by_steam"?: string | null,"reason"?: string | null,"server_id"?: string | null,"source"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ban_ips_ban_id_fkey"
      columns: ["ban_id"]
isOneToOne: false
      referencedRelation: "ban_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ban_ips_ban_id_fkey"
      columns: ["ban_id"]
isOneToOne: false
      referencedRelation: "bans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ban_ips_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "ban_ips_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "ban_ips_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "ban_ips_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "ban_ips_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "ban_ips_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "ban_ips_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "ban_ips_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ban_ips_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ban_ips_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"bans": {
                  Row: {
                    "created_at": string,"created_by": string | null,"created_by_name": string | null,"created_by_role": string | null,"created_by_steam": string | null,"description": string | null,"evades": string | null,"expires_at": string | null,"game": string | null,"id": string,"lift_reason": string | null,"lifted_at": string | null,"lifted_by": string | null,"lifted_by_name": string | null,"lifted_by_steam": string | null,"nick": string | null,"player_id": string | null,"reason": string,"reason_code": string | null,"replaced_by": string | null,"server_id": string | null,"source": string,"steam_id": string | null,"updated_at": string,"updated_by": string | null
                  }
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"created_by_name"?: string | null,"created_by_role"?: string | null,"created_by_steam"?: string | null,"description"?: string | null,"evades"?: string | null,"expires_at"?: string | null,"game"?: string | null,"id"?: string,"lift_reason"?: string | null,"lifted_at"?: string | null,"lifted_by"?: string | null,"lifted_by_name"?: string | null,"lifted_by_steam"?: string | null,"nick"?: string | null,"player_id"?: string | null,"reason": string,"reason_code"?: string | null,"replaced_by"?: string | null,"server_id"?: string | null,"source": string,"steam_id"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"created_by_name"?: string | null,"created_by_role"?: string | null,"created_by_steam"?: string | null,"description"?: string | null,"evades"?: string | null,"expires_at"?: string | null,"game"?: string | null,"id"?: string,"lift_reason"?: string | null,"lifted_at"?: string | null,"lifted_by"?: string | null,"lifted_by_name"?: string | null,"lifted_by_steam"?: string | null,"nick"?: string | null,"player_id"?: string | null,"reason"?: string,"reason_code"?: string | null,"replaced_by"?: string | null,"server_id"?: string | null,"source"?: string,"steam_id"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "bans_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_evades_fkey"
      columns: ["evades"]
isOneToOne: false
      referencedRelation: "ban_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_evades_fkey"
      columns: ["evades"]
isOneToOne: false
      referencedRelation: "bans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "bans_lifted_by_fkey"
      columns: ["lifted_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_lifted_by_fkey"
      columns: ["lifted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_lifted_by_fkey"
      columns: ["lifted_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "bans_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "ban_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "bans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"blocked_words": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"word": string
                  }
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"word": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"word"?: string
                  }
                  Relationships: [
                    
                  ]
                },"claim_codes": {
                  Row: {
                    "code": string,"created_at": string,"expires_at": string,"result": string | null,"used_at": string | null,"used_steam_id": string | null,"user_id": string
                  }
                  Insert: {
                    "code": string,"created_at"?: string,"expires_at": string,"result"?: string | null,"used_at"?: string | null,"used_steam_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"expires_at"?: string,"result"?: string | null,"used_at"?: string | null,"used_steam_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"claim_config": {
                  Row: {
                    "id": number,"max_steam_ids": number,"updated_at": string,"updated_by": string | null
                  }
                  Insert: {
                    "id"?: number,"max_steam_ids"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "id"?: number,"max_steam_ids"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"claim_log": {
                  Row: {
                    "code": string | null,"created_at": string,"id": number,"nick": string | null,"ok": boolean,"player_id": string | null,"result": string,"server_id": string | null,"steam_id": string | null,"user_id": string | null
                  }
                  Insert: {
                    "code"?: string | null,"created_at"?: string,"id"?: never,"nick"?: string | null,"ok": boolean,"player_id"?: string | null,"result": string,"server_id"?: string | null,"steam_id"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "code"?: string | null,"created_at"?: string,"id"?: never,"nick"?: string | null,"ok"?: boolean,"player_id"?: string | null,"result"?: string,"server_id"?: string | null,"steam_id"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"clip_config": {
                  Row: {
                    "featured_max": number,"featured_max_vip": number,"id": number,"per_match": number,"per_player": number,"post_seconds": number,"pre_seconds": number,"priorities": NonNullable<Json>,"split_gap_seconds": number,"updated_at": string,"updated_by": string | null,"vip_per_match": number
                  }
                  Insert: {
                    "featured_max"?: number,"featured_max_vip"?: number,"id"?: number,"per_match"?: number,"per_player"?: number,"post_seconds"?: number,"pre_seconds"?: number,"priorities"?: NonNullable<Json>,"split_gap_seconds"?: number,"updated_at"?: string,"updated_by"?: string | null,"vip_per_match"?: number
                  }
                  Update: {
                    "featured_max"?: number,"featured_max_vip"?: number,"id"?: number,"per_match"?: number,"per_player"?: number,"post_seconds"?: number,"pre_seconds"?: number,"priorities"?: NonNullable<Json>,"split_gap_seconds"?: number,"updated_at"?: string,"updated_by"?: string | null,"vip_per_match"?: number
                  }
                  Relationships: [
                    
                  ]
                },"clip_video_trash": {
                  Row: {
                    "created_at": string,"id": number,"video_drive_id": string | null,"video_key": string | null
                  }
                  Insert: {
                    "created_at"?: string,"id"?: never,"video_drive_id"?: string | null,"video_key"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"video_drive_id"?: string | null,"video_key"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"code_redemptions": {
                  Row: {
                    "amount": number | null,"code_id": string,"days": number | null,"id": string,"item_id": string | null,"redeemed_at": string,"revert_reason": string | null,"reverted_at": string | null,"reverted_by": string | null,"reward": string,"until": string | null,"user_id": string,"vip_membership_id": string | null
                  }
                  Insert: {
                    "amount"?: number | null,"code_id": string,"days"?: number | null,"id"?: string,"item_id"?: string | null,"redeemed_at"?: string,"revert_reason"?: string | null,"reverted_at"?: string | null,"reverted_by"?: string | null,"reward": string,"until"?: string | null,"user_id": string,"vip_membership_id"?: string | null
                  }
                  Update: {
                    "amount"?: number | null,"code_id"?: string,"days"?: number | null,"id"?: string,"item_id"?: string | null,"redeemed_at"?: string,"revert_reason"?: string | null,"reverted_at"?: string | null,"reverted_by"?: string | null,"reward"?: string,"until"?: string | null,"user_id"?: string,"vip_membership_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "code_redemptions_code_id_fkey"
      columns: ["code_id"]
isOneToOne: false
      referencedRelation: "redeem_codes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "code_redemptions_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "code_redemptions_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "code_redemptions_reverted_by_fkey"
      columns: ["reverted_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "code_redemptions_reverted_by_fkey"
      columns: ["reverted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "code_redemptions_reverted_by_fkey"
      columns: ["reverted_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "code_redemptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "code_redemptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "code_redemptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "code_redemptions_vip_membership_id_fkey"
      columns: ["vip_membership_id"]
isOneToOne: false
      referencedRelation: "vip_memberships"
      referencedColumns: ["id"]
    }
                  ]
                },"conn_blocks": {
                  Row: {
                    "applied_at": string | null,"blocked_at": string,"expires_at": string,"id": string,"ip": unknown,"lifted_at": string | null,"lifted_by": string | null,"lifted_by_name": string | null,"lifted_via": string | null,"nick": string | null,"server_id": string,"steam_id": string | null
                  }
                  Insert: {
                    "applied_at"?: string | null,"blocked_at"?: string,"expires_at": string,"id"?: string,"ip": unknown,"lifted_at"?: string | null,"lifted_by"?: string | null,"lifted_by_name"?: string | null,"lifted_via"?: string | null,"nick"?: string | null,"server_id": string,"steam_id"?: string | null
                  }
                  Update: {
                    "applied_at"?: string | null,"blocked_at"?: string,"expires_at"?: string,"id"?: string,"ip"?: unknown,"lifted_at"?: string | null,"lifted_by"?: string | null,"lifted_by_name"?: string | null,"lifted_via"?: string | null,"nick"?: string | null,"server_id"?: string,"steam_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "conn_blocks_lifted_by_fkey"
      columns: ["lifted_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conn_blocks_lifted_by_fkey"
      columns: ["lifted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conn_blocks_lifted_by_fkey"
      columns: ["lifted_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conn_blocks_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conn_blocks_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conn_blocks_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"connect_attempts": {
                  Row: {
                    "count": number,"hour": string,"ip": unknown,"server_id": string
                  }
                  Insert: {
                    "count": number,"hour": string,"ip": unknown,"server_id": string
                  }
                  Update: {
                    "count"?: number,"hour"?: string,"ip"?: unknown,"server_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "connect_attempts_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "connect_attempts_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "connect_attempts_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"custom_cosmetics": {
                  Row: {
                    "animated": boolean,"cleared_at": string | null,"cleared_by": string | null,"cleared_reason": string | null,"created_at": string,"currency": string,"id": string,"kind": string,"poster_url": string | null,"price": number,"url": string,"user_id": string
                  }
                  Insert: {
                    "animated": boolean,"cleared_at"?: string | null,"cleared_by"?: string | null,"cleared_reason"?: string | null,"created_at"?: string,"currency": string,"id"?: string,"kind": string,"poster_url"?: string | null,"price": number,"url": string,"user_id": string
                  }
                  Update: {
                    "animated"?: boolean,"cleared_at"?: string | null,"cleared_by"?: string | null,"cleared_reason"?: string | null,"created_at"?: string,"currency"?: string,"id"?: string,"kind"?: string,"poster_url"?: string | null,"price"?: number,"url"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "custom_cosmetics_cleared_by_fkey"
      columns: ["cleared_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "custom_cosmetics_cleared_by_fkey"
      columns: ["cleared_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "custom_cosmetics_cleared_by_fkey"
      columns: ["cleared_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "custom_cosmetics_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "custom_cosmetics_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "custom_cosmetics_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"demo_workers": {
                  Row: {
                    "active": boolean,"created_at": string,"id": string,"last_seen_at": string | null,"name": string,"token_hash": string
                  }
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"last_seen_at"?: string | null,"name": string,"token_hash": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"last_seen_at"?: string | null,"name"?: string,"token_hash"?: string
                  }
                  Relationships: [
                    
                  ]
                },"elo_adjustments": {
                  Row: {
                    "applied_at": string,"created_at": string,"created_by": string | null,"delta": number,"id": number,"reason": string,"set_elo": number | null,"source": string,"steam_id": string
                  }
                  Insert: {
                    "applied_at"?: string,"created_at"?: string,"created_by"?: string | null,"delta": number,"id"?: never,"reason": string,"set_elo"?: number | null,"source"?: string,"steam_id": string
                  }
                  Update: {
                    "applied_at"?: string,"created_at"?: string,"created_by"?: string | null,"delta"?: number,"id"?: never,"reason"?: string,"set_elo"?: number | null,"source"?: string,"steam_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"elo_config": {
                  Row: {
                    "base": number,"bonus_factor": number,"bonus_max": number,"elo_floor": number,"formula_from": string | null,"full_pct": number,"id": number,"min_delta": number,"min_delta_from": string | null,"min_pct": number,"mult_loss_max": number,"mult_loss_min": number,"mult_win_max": number,"mult_win_min": number,"start_elo": number,"team_cap": number,"updated_at": string,"updated_by": string | null
                  }
                  Insert: {
                    "base"?: number,"bonus_factor"?: number,"bonus_max"?: number,"elo_floor"?: number,"formula_from"?: string | null,"full_pct"?: number,"id"?: number,"min_delta"?: number,"min_delta_from"?: string | null,"min_pct"?: number,"mult_loss_max"?: number,"mult_loss_min"?: number,"mult_win_max"?: number,"mult_win_min"?: number,"start_elo"?: number,"team_cap"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "base"?: number,"bonus_factor"?: number,"bonus_max"?: number,"elo_floor"?: number,"formula_from"?: string | null,"full_pct"?: number,"id"?: number,"min_delta"?: number,"min_delta_from"?: string | null,"min_pct"?: number,"mult_loss_max"?: number,"mult_loss_min"?: number,"mult_win_max"?: number,"mult_win_min"?: number,"start_elo"?: number,"team_cap"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"elo_recompute_requests": {
                  Row: {
                    "attempts": number,"duration_ms": number | null,"error": string | null,"error_at": string | null,"finished_at": string | null,"id": number,"matches": number | null,"reasons": (string)[],"requested_at": string,"requested_by": string | null,"started_at": string | null
                  }
                  Insert: {
                    "attempts"?: number,"duration_ms"?: number | null,"error"?: string | null,"error_at"?: string | null,"finished_at"?: string | null,"id"?: never,"matches"?: number | null,"reasons"?: (string)[],"requested_at"?: string,"requested_by"?: string | null,"started_at"?: string | null
                  }
                  Update: {
                    "attempts"?: number,"duration_ms"?: number | null,"error"?: string | null,"error_at"?: string | null,"finished_at"?: string | null,"id"?: never,"matches"?: number | null,"reasons"?: (string)[],"requested_at"?: string,"requested_by"?: string | null,"started_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"email_domain_blocks": {
                  Row: {
                    "blocked": boolean,"created_at": string,"domain": string,"reason": string | null,"source": string,"updated_at": string,"updated_by": string | null
                  }
                  Insert: {
                    "blocked"?: boolean,"created_at"?: string,"domain": string,"reason"?: string | null,"source": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "blocked"?: boolean,"created_at"?: string,"domain"?: string,"reason"?: string | null,"source"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"event_draft_captains": {
                  Row: {
                    "answered_at": string | null,"event_id": string,"expires_at": string,"invited_at": string,"pick_order": number | null,"player_id": string,"status": string,"team_id": string | null
                  }
                  Insert: {
                    "answered_at"?: string | null,"event_id": string,"expires_at": string,"invited_at"?: string,"pick_order"?: number | null,"player_id": string,"status"?: string,"team_id"?: string | null
                  }
                  Update: {
                    "answered_at"?: string | null,"event_id"?: string,"expires_at"?: string,"invited_at"?: string,"pick_order"?: number | null,"player_id"?: string,"status"?: string,"team_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_draft_captains_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_drafts"
      referencedColumns: ["event_id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_captains_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_captains_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_captains_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_captains_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"event_draft_entries": {
                  Row: {
                    "answered_at": string | null,"event_id": string,"invited_at": string,"player_id": string,"status": string
                  }
                  Insert: {
                    "answered_at"?: string | null,"event_id": string,"invited_at"?: string,"player_id": string,"status"?: string
                  }
                  Update: {
                    "answered_at"?: string | null,"event_id"?: string,"invited_at"?: string,"player_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_draft_entries_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_drafts"
      referencedColumns: ["event_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"event_draft_override_log": {
                  Row: {
                    "changed_at": string,"changed_by": string | null,"event_id": string,"from_category": string | null,"id": number,"player_id": string,"to_category": string | null
                  }
                  Insert: {
                    "changed_at"?: string,"changed_by"?: string | null,"event_id": string,"from_category"?: string | null,"id"?: never,"player_id": string,"to_category"?: string | null
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string | null,"event_id"?: string,"from_category"?: string | null,"id"?: never,"player_id"?: string,"to_category"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_draft_override_log_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_drafts"
      referencedColumns: ["event_id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_override_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"event_draft_overrides": {
                  Row: {
                    "category": string,"changed_at": string,"changed_by": string | null,"event_id": string,"player_id": string
                  }
                  Insert: {
                    "category": string,"changed_at"?: string,"changed_by"?: string | null,"event_id": string,"player_id": string
                  }
                  Update: {
                    "category"?: string,"changed_at"?: string,"changed_by"?: string | null,"event_id"?: string,"player_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_draft_overrides_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_drafts"
      referencedColumns: ["event_id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"event_draft_picks": {
                  Row: {
                    "added_by_organizer": boolean,"auto": boolean,"captain_id": string,"created_at": string,"created_by": string | null,"event_id": string,"id": number,"player_id": string,"pot": string,"round": number | null,"sub": boolean,"team_id": string | null,"turn": number | null
                  }
                  Insert: {
                    "added_by_organizer"?: boolean,"auto"?: boolean,"captain_id": string,"created_at"?: string,"created_by"?: string | null,"event_id": string,"id"?: never,"player_id": string,"pot": string,"round"?: number | null,"sub"?: boolean,"team_id"?: string | null,"turn"?: number | null
                  }
                  Update: {
                    "added_by_organizer"?: boolean,"auto"?: boolean,"captain_id"?: string,"created_at"?: string,"created_by"?: string | null,"event_id"?: string,"id"?: never,"player_id"?: string,"pot"?: string,"round"?: number | null,"sub"?: boolean,"team_id"?: string | null,"turn"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_captain_id_fkey"
      columns: ["captain_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_drafts"
      referencedColumns: ["event_id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_picks_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_picks_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"event_draft_pool": {
                  Row: {
                    "elo": number,"event_id": string,"manual": boolean,"mixes": number,"place": number,"player_id": string,"pot": string | null,"rating": number | null,"rating_adj": number,"score": number
                  }
                  Insert: {
                    "elo": number,"event_id": string,"manual"?: boolean,"mixes": number,"place": number,"player_id": string,"pot"?: string | null,"rating"?: number | null,"rating_adj": number,"score": number
                  }
                  Update: {
                    "elo"?: number,"event_id"?: string,"manual"?: boolean,"mixes"?: number,"place"?: number,"player_id"?: string,"pot"?: string | null,"rating"?: number | null,"rating_adj"?: number,"score"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_draft_pool_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_drafts"
      referencedColumns: ["event_id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_pool_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"event_drafts": {
                  Row: {
                    "captain_hours": number,"created_at": string,"event_id": string,"max_teams": number,"mode": string,"paused_at": string | null,"paused_left": string | null,"pot_size": number,"scheduled_at": string | null,"signup_closes_at": string,"snapshot_at": string | null,"status": string,"subs_ends_at": string | null,"subs_seconds": number,"teams": number | null,"turn": number | null,"turn_ends_at": string | null,"turn_seconds": number,"updated_at": string
                  }
                  Insert: {
                    "captain_hours"?: number,"created_at"?: string,"event_id": string,"max_teams"?: number,"mode"?: string,"paused_at"?: string | null,"paused_left"?: string | null,"pot_size"?: number,"scheduled_at"?: string | null,"signup_closes_at": string,"snapshot_at"?: string | null,"status"?: string,"subs_ends_at"?: string | null,"subs_seconds"?: number,"teams"?: number | null,"turn"?: number | null,"turn_ends_at"?: string | null,"turn_seconds"?: number,"updated_at"?: string
                  }
                  Update: {
                    "captain_hours"?: number,"created_at"?: string,"event_id"?: string,"max_teams"?: number,"mode"?: string,"paused_at"?: string | null,"paused_left"?: string | null,"pot_size"?: number,"scheduled_at"?: string | null,"signup_closes_at"?: string,"snapshot_at"?: string | null,"status"?: string,"subs_ends_at"?: string | null,"subs_seconds"?: number,"teams"?: number | null,"turn"?: number | null,"turn_ends_at"?: string | null,"turn_seconds"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_drafts_event_id_fkey"
      columns: ["event_id"]
isOneToOne: true
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_drafts_event_id_fkey"
      columns: ["event_id"]
isOneToOne: true
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"event_pins_log": {
                  Row: {
                    "after": Json | null,"before": Json | null,"changed_at": string,"changed_by": string | null,"event_id": string,"id": number
                  }
                  Insert: {
                    "after"?: Json | null,"before"?: Json | null,"changed_at"?: string,"changed_by"?: string | null,"event_id": string,"id"?: never
                  }
                  Update: {
                    "after"?: Json | null,"before"?: Json | null,"changed_at"?: string,"changed_by"?: string | null,"event_id"?: string,"id"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_pins_log_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_pins_log_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"event_stage_teams": {
                  Row: {
                    "event_id": string,"grp": number,"manual_rank": number | null,"phase": number,"seed": number,"stage": string,"team_id": string
                  }
                  Insert: {
                    "event_id": string,"grp"?: number,"manual_rank"?: number | null,"phase": number,"seed": number,"stage": string,"team_id": string
                  }
                  Update: {
                    "event_id"?: string,"grp"?: number,"manual_rank"?: number | null,"phase"?: number,"seed"?: number,"stage"?: string,"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_stage_teams_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "admin_review": boolean,"approval": string,"approval_note": string | null,"banner_url": string | null,"champion": string | null,"config": NonNullable<Json>,"drawn_at": string | null,"drawn_by": string | null,"ends_on": string | null,"game": string,"game_mode": string,"historic": boolean,"id": string,"map_pool": (string)[] | null,"max_teams": number | null,"min_teams": number | null,"name": string,"organizer_id": string | null,"pins": Json | null,"prize": string | null,"prize_amount": number | null,"prize_currency": string | null,"prize_currency_other": string | null,"registration_closes_at": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"rules": string | null,"seeds": (string)[],"starts_on": string | null,"status": string,"subs_max": number,"team_source": string,"template": string,"testing": boolean,"tie_pending": Json | null,"veto_turn_seconds": number
                  }
                  Insert: {
                    "admin_review"?: boolean,"approval"?: string,"approval_note"?: string | null,"banner_url"?: string | null,"champion"?: string | null,"config"?: NonNullable<Json>,"drawn_at"?: string | null,"drawn_by"?: string | null,"ends_on"?: string | null,"game"?: string,"game_mode"?: string,"historic"?: boolean,"id"?: string,"map_pool"?: (string)[] | null,"max_teams"?: number | null,"min_teams"?: number | null,"name": string,"organizer_id"?: string | null,"pins"?: Json | null,"prize"?: string | null,"prize_amount"?: number | null,"prize_currency"?: string | null,"prize_currency_other"?: string | null,"registration_closes_at"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"rules"?: string | null,"seeds"?: (string)[],"starts_on"?: string | null,"status"?: string,"subs_max"?: number,"team_source"?: string,"template"?: string,"testing"?: boolean,"tie_pending"?: Json | null,"veto_turn_seconds"?: number
                  }
                  Update: {
                    "admin_review"?: boolean,"approval"?: string,"approval_note"?: string | null,"banner_url"?: string | null,"champion"?: string | null,"config"?: NonNullable<Json>,"drawn_at"?: string | null,"drawn_by"?: string | null,"ends_on"?: string | null,"game"?: string,"game_mode"?: string,"historic"?: boolean,"id"?: string,"map_pool"?: (string)[] | null,"max_teams"?: number | null,"min_teams"?: number | null,"name"?: string,"organizer_id"?: string | null,"pins"?: Json | null,"prize"?: string | null,"prize_amount"?: number | null,"prize_currency"?: string | null,"prize_currency_other"?: string | null,"registration_closes_at"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"rules"?: string | null,"seeds"?: (string)[],"starts_on"?: string | null,"status"?: string,"subs_max"?: number,"team_source"?: string,"template"?: string,"testing"?: boolean,"tie_pending"?: Json | null,"veto_turn_seconds"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_champion_fkey"
      columns: ["champion"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_champion_fkey"
      columns: ["champion"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_champion_fkey"
      columns: ["champion"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "events_game_mode_fkey"
      columns: ["game_mode"]
isOneToOne: false
      referencedRelation: "game_modes"
      referencedColumns: ["code"]
    }
                  ]
                },"game_item_mods": {
                  Row: {
                    "item_id": string,"kills": number,"name_tag": string | null,"stattrak": boolean,"updated_at": string,"user_id": string
                  }
                  Insert: {
                    "item_id": string,"kills"?: number,"name_tag"?: string | null,"stattrak"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "item_id"?: string,"kills"?: number,"name_tag"?: string | null,"stattrak"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_item_mods_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_item_mods_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_item_mods_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_item_mods_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_item_mods_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"game_item_stickers": {
                  Row: {
                    "item_id": string,"pos": number,"sticker_id": string,"user_id": string
                  }
                  Insert: {
                    "item_id": string,"pos": number,"sticker_id": string,"user_id": string
                  }
                  Update: {
                    "item_id"?: string,"pos"?: number,"sticker_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_item_stickers_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_item_stickers_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_item_stickers_sticker_id_fkey"
      columns: ["sticker_id"]
isOneToOne: false
      referencedRelation: "shop_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_item_stickers_sticker_id_fkey"
      columns: ["sticker_id"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_item_stickers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_item_stickers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_item_stickers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"game_loadout_presets": {
                  Row: {
                    "created_at": string,"game": string,"id": string,"items": NonNullable<Json>,"name": string,"source_player": string | null,"updated_at": string,"user_id": string,"csgo_preset_json": Json | null
                  }
                  Insert: {
                    "created_at"?: string,"game": string,"id"?: string,"items": NonNullable<Json>,"name": string,"source_player"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"game"?: string,"id"?: string,"items"?: NonNullable<Json>,"name"?: string,"source_player"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_loadout_presets_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "game_loadout_presets_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_loadout_presets_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_loadout_presets_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_loadout_presets_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_loadout_presets_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_loadout_presets_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "game_loadout_presets_source_player_fkey"
      columns: ["source_player"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "game_loadout_presets_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_loadout_presets_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_loadout_presets_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"game_loadouts": {
                  Row: {
                    "game": string,"item_id": string,"seed": number,"slot": string,"updated_at": string,"user_id": string,"wear": number
                  }
                  Insert: {
                    "game": string,"item_id": string,"seed"?: number,"slot": string,"updated_at"?: string,"user_id": string,"wear"?: number
                  }
                  Update: {
                    "game"?: string,"item_id"?: string,"seed"?: number,"slot"?: string,"updated_at"?: string,"user_id"?: string,"wear"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_loadouts_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "game_loadouts_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_loadouts_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_loadouts_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_loadouts_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_loadouts_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_loadouts_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_loadouts_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_loadouts_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_loadouts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_loadouts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "game_loadouts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"game_modes": {
                  Row: {
                    "active": boolean,"code": string,"game": string,"name": string,"players_per_team": number,"sort": number
                  }
                  Insert: {
                    "active"?: boolean,"code": string,"game"?: string,"name": string,"players_per_team": number,"sort"?: number
                  }
                  Update: {
                    "active"?: boolean,"code"?: string,"game"?: string,"name"?: string,"players_per_team"?: number,"sort"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_modes_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "game_modes_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_modes_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_modes_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_modes_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_modes_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_modes_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"game_servers": {
                  Row: {
                    "active": boolean,"allowed_ip": string | null,"connect_address": string | null,"created_at": string,"game": string,"hud_enabled": boolean,"hud_key": string | null,"hud_port": number | null,"hud_seen_at": string | null,"id": string,"internal_name": string | null,"last_ip": string | null,"last_seen_at": string | null,"license_expires_at": string | null,"listed": boolean,"mm_enabled": boolean,"mode": string | null,"name": string,"official_enabled": boolean,"panel_server_id": string | null,"panel_url": string | null,"pcw_enabled": boolean,"plugin_version": string | null,"region": string | null,"token_hash": string,"tv_port": number | null
                  }
                  Insert: {
                    "active"?: boolean,"allowed_ip"?: string | null,"connect_address"?: string | null,"created_at"?: string,"game"?: string,"hud_enabled"?: boolean,"hud_key"?: string | null,"hud_port"?: number | null,"hud_seen_at"?: string | null,"id"?: string,"internal_name"?: string | null,"last_ip"?: string | null,"last_seen_at"?: string | null,"license_expires_at"?: string | null,"listed"?: boolean,"mm_enabled"?: boolean,"mode"?: string | null,"name": string,"official_enabled"?: boolean,"panel_server_id"?: string | null,"panel_url"?: string | null,"pcw_enabled"?: boolean,"plugin_version"?: string | null,"region"?: string | null,"token_hash": string,"tv_port"?: number | null
                  }
                  Update: {
                    "active"?: boolean,"allowed_ip"?: string | null,"connect_address"?: string | null,"created_at"?: string,"game"?: string,"hud_enabled"?: boolean,"hud_key"?: string | null,"hud_port"?: number | null,"hud_seen_at"?: string | null,"id"?: string,"internal_name"?: string | null,"last_ip"?: string | null,"last_seen_at"?: string | null,"license_expires_at"?: string | null,"listed"?: boolean,"mm_enabled"?: boolean,"mode"?: string | null,"name"?: string,"official_enabled"?: boolean,"panel_server_id"?: string | null,"panel_url"?: string | null,"pcw_enabled"?: boolean,"plugin_version"?: string | null,"region"?: string | null,"token_hash"?: string,"tv_port"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"game_status_notices": {
                  Row: {
                    "at": string,"day": string,"game": string,"kind": string
                  }
                  Insert: {
                    "at"?: string,"day": string,"game": string,"kind": string
                  }
                  Update: {
                    "at"?: string,"day"?: string,"game"?: string,"kind"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "game_status_notices_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "game_status_notices_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_status_notices_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_status_notices_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_status_notices_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_status_notices_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_status_notices_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"games": {
                  Row: {
                    "code": string,"enabled": boolean,"enabled_changed_at": string | null,"enabled_changed_by": string | null,"name": string,"sort": number
                  }
                  Insert: {
                    "code": string,"enabled"?: boolean,"enabled_changed_at"?: string | null,"enabled_changed_by"?: string | null,"name": string,"sort"?: number
                  }
                  Update: {
                    "code"?: string,"enabled"?: boolean,"enabled_changed_at"?: string | null,"enabled_changed_by"?: string | null,"name"?: string,"sort"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "games_enabled_changed_by_fkey"
      columns: ["enabled_changed_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "games_enabled_changed_by_fkey"
      columns: ["enabled_changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "games_enabled_changed_by_fkey"
      columns: ["enabled_changed_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"hud_relays": {
                  Row: {
                    "active": boolean,"created_at": string,"id": string,"last_seen_at": string | null,"name": string,"token_hash": string
                  }
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"last_seen_at"?: string | null,"name": string,"token_hash": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"last_seen_at"?: string | null,"name"?: string,"token_hash"?: string
                  }
                  Relationships: [
                    
                  ]
                },"hud_sessions": {
                  Row: {
                    "seen_at": string,"server_id": string,"user_id": string
                  }
                  Insert: {
                    "seen_at"?: string,"server_id": string,"user_id": string
                  }
                  Update: {
                    "seen_at"?: string,"server_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "hud_sessions_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_sessions_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_sessions_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_sessions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_sessions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_sessions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"hud_streamers": {
                  Row: {
                    "granted_at": string,"granted_by": string | null,"revoked_at": string | null,"revoked_by": string | null,"token_created_at": string | null,"token_hash": string | null,"user_id": string
                  }
                  Insert: {
                    "granted_at"?: string,"granted_by"?: string | null,"revoked_at"?: string | null,"revoked_by"?: string | null,"token_created_at"?: string | null,"token_hash"?: string | null,"user_id": string
                  }
                  Update: {
                    "granted_at"?: string,"granted_by"?: string | null,"revoked_at"?: string | null,"revoked_by"?: string | null,"token_created_at"?: string | null,"token_hash"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "hud_streamers_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_streamers_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_streamers_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_streamers_revoked_by_fkey"
      columns: ["revoked_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_streamers_revoked_by_fkey"
      columns: ["revoked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_streamers_revoked_by_fkey"
      columns: ["revoked_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_streamers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_streamers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_streamers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ingest_chunks": {
                  Row: {
                    "created_at": string,"data": string,"part": number,"server_id": string,"total": number,"uid": string
                  }
                  Insert: {
                    "created_at"?: string,"data": string,"part": number,"server_id": string,"total": number,"uid": string
                  }
                  Update: {
                    "created_at"?: string,"data"?: string,"part"?: number,"server_id"?: string,"total"?: number,"uid"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ingest_chunks_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ingest_chunks_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ingest_chunks_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"live_matches": {
                  Row: {
                    "map": string | null,"max_rounds": number | null,"payload": NonNullable<Json>,"score_a": number,"score_b": number,"seq": number,"server_id": string,"server_name": string | null,"started_at": string | null,"uid": string,"updated_at": string
                  }
                  Insert: {
                    "map"?: string | null,"max_rounds"?: number | null,"payload": NonNullable<Json>,"score_a": number,"score_b": number,"seq": number,"server_id": string,"server_name"?: string | null,"started_at"?: string | null,"uid": string,"updated_at"?: string
                  }
                  Update: {
                    "map"?: string | null,"max_rounds"?: number | null,"payload"?: NonNullable<Json>,"score_a"?: number,"score_b"?: number,"seq"?: number,"server_id"?: string,"server_name"?: string | null,"started_at"?: string | null,"uid"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "live_matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "live_matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "live_matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"map_pool": {
                  Row: {
                    "active": boolean,"game": string,"image_url": string | null,"mixes": boolean,"name": string,"position": number,"versions": (string)[],"veto_default": boolean
                  }
                  Insert: {
                    "active"?: boolean,"game"?: string,"image_url"?: string | null,"mixes"?: boolean,"name": string,"position"?: number,"versions": (string)[],"veto_default"?: boolean
                  }
                  Update: {
                    "active"?: boolean,"game"?: string,"image_url"?: string | null,"mixes"?: boolean,"name"?: string,"position"?: number,"versions"?: (string)[],"veto_default"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "map_pool_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "map_pool_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "map_pool_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "map_pool_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "map_pool_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "map_pool_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "map_pool_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"match_bookings": {
                  Row: {
                    "abandoned_side": number | null,"assigned_at": string | null,"auto_start": boolean,"between_since": string | null,"created_at": string,"created_by": string | null,"end_reason": string | null,"ended_at": string | null,"id": string,"kind": string,"lost_at": string | null,"lost_from": string | null,"map_no": number,"match_id": string,"min_roster1": number | null,"min_roster2": number | null,"password": string | null,"queued_at": string | null,"ready1_at": string | null,"ready1_by": string | null,"ready2_at": string | null,"ready2_by": string | null,"server_id": string | null,"short1_since": string | null,"short2_since": string | null,"side_n1": number | null,"side_n2": number | null,"side_ok1": boolean | null,"side_ok2": boolean | null,"state_at": string | null,"status": string,"taken_at": string | null,"veto_deadline": string | null,"wait_deadline": string | null,"wait_expired_at": string | null,"wait_minutes": number,"wait_started_at": string | null,"warned_at": string | null
                  }
                  Insert: {
                    "abandoned_side"?: number | null,"assigned_at"?: string | null,"auto_start"?: boolean,"between_since"?: string | null,"created_at"?: string,"created_by"?: string | null,"end_reason"?: string | null,"ended_at"?: string | null,"id"?: string,"kind": string,"lost_at"?: string | null,"lost_from"?: string | null,"map_no"?: number,"match_id": string,"min_roster1"?: number | null,"min_roster2"?: number | null,"password"?: string | null,"queued_at"?: string | null,"ready1_at"?: string | null,"ready1_by"?: string | null,"ready2_at"?: string | null,"ready2_by"?: string | null,"server_id"?: string | null,"short1_since"?: string | null,"short2_since"?: string | null,"side_n1"?: number | null,"side_n2"?: number | null,"side_ok1"?: boolean | null,"side_ok2"?: boolean | null,"state_at"?: string | null,"status": string,"taken_at"?: string | null,"veto_deadline"?: string | null,"wait_deadline"?: string | null,"wait_expired_at"?: string | null,"wait_minutes": number,"wait_started_at"?: string | null,"warned_at"?: string | null
                  }
                  Update: {
                    "abandoned_side"?: number | null,"assigned_at"?: string | null,"auto_start"?: boolean,"between_since"?: string | null,"created_at"?: string,"created_by"?: string | null,"end_reason"?: string | null,"ended_at"?: string | null,"id"?: string,"kind"?: string,"lost_at"?: string | null,"lost_from"?: string | null,"map_no"?: number,"match_id"?: string,"min_roster1"?: number | null,"min_roster2"?: number | null,"password"?: string | null,"queued_at"?: string | null,"ready1_at"?: string | null,"ready1_by"?: string | null,"ready2_at"?: string | null,"ready2_by"?: string | null,"server_id"?: string | null,"short1_since"?: string | null,"short2_since"?: string | null,"side_n1"?: number | null,"side_n2"?: number | null,"side_ok1"?: boolean | null,"side_ok2"?: boolean | null,"state_at"?: string | null,"status"?: string,"taken_at"?: string | null,"veto_deadline"?: string | null,"wait_deadline"?: string | null,"wait_expired_at"?: string | null,"wait_minutes"?: number,"wait_started_at"?: string | null,"warned_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_bookings_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_bookings_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "match_bookings_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_bookings_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_bookings_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_bookings_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_bookings_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_bookings_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_bookings_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_bookings_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"match_chat": {
                  Row: {
                    "created_at": string,"id": number,"match_id": string | null,"message": string,"side": number | null,"tag": string | null,"user_email": string | null,"user_id": string | null
                  }
                  Insert: {
                    "created_at"?: string,"id"?: number,"match_id"?: string | null,"message": string,"side"?: number | null,"tag"?: string | null,"user_email"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: number,"match_id"?: string | null,"message"?: string,"side"?: number | null,"tag"?: string | null,"user_email"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    }
                  ]
                },"match_clip_ranks": {
                  Row: {
                    "clip_id": string,"match_id": string,"owner_id": string | null,"position": number,"priority": number | null,"type": string | null,"vip": boolean
                  }
                  Insert: {
                    "clip_id": string,"match_id": string,"owner_id"?: string | null,"position": number,"priority"?: number | null,"type"?: string | null,"vip": boolean
                  }
                  Update: {
                    "clip_id"?: string,"match_id"?: string,"owner_id"?: string | null,"position"?: number,"priority"?: number | null,"type"?: string | null,"vip"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_clip_ranks_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: true
      referencedRelation: "match_clip_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clip_ranks_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: true
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clip_ranks_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: true
      referencedRelation: "match_clips"
      referencedColumns: ["id"]
    }
                  ]
                },"match_clips": {
                  Row: {
                    "clutch_start_tick": number | null,"clutch_vs": number | null,"created_at": string,"discord_message_id": string | null,"discord_posted_at": string | null,"end_tick": number | null,"id": string,"kill_ticks": (number)[],"match_id": string,"player_name": string,"player_steamid": string,"round": number,"round_seconds": number,"round_won": boolean,"video_attempts": number,"video_bytes": number | null,"video_claimed_at": string | null,"video_drive_id": string | null,"video_error": string | null,"video_forced": boolean,"video_forced_at": string | null,"video_forced_by": string | null,"video_key": string | null,"video_r2_deleted_at": string | null,"video_reject_reason": string | null,"video_rejected_at": string | null,"video_rejected_by": string | null,"video_rendered_at": string | null,"video_reprocess_count": number,"video_reprocessed_at": string | null,"video_reprocessed_by": string | null,"video_review": string | null,"video_reviewed_at": string | null,"video_reviewed_by": string | null,"video_seconds": number | null,"video_status": string | null
                  }
                  Insert: {
                    "clutch_start_tick"?: number | null,"clutch_vs"?: number | null,"created_at"?: string,"discord_message_id"?: string | null,"discord_posted_at"?: string | null,"end_tick"?: number | null,"id"?: string,"kill_ticks"?: (number)[],"match_id": string,"player_name"?: string,"player_steamid": string,"round": number,"round_seconds"?: number,"round_won": boolean,"video_attempts"?: number,"video_bytes"?: number | null,"video_claimed_at"?: string | null,"video_drive_id"?: string | null,"video_error"?: string | null,"video_forced"?: boolean,"video_forced_at"?: string | null,"video_forced_by"?: string | null,"video_key"?: string | null,"video_r2_deleted_at"?: string | null,"video_reject_reason"?: string | null,"video_rejected_at"?: string | null,"video_rejected_by"?: string | null,"video_rendered_at"?: string | null,"video_reprocess_count"?: number,"video_reprocessed_at"?: string | null,"video_reprocessed_by"?: string | null,"video_review"?: string | null,"video_reviewed_at"?: string | null,"video_reviewed_by"?: string | null,"video_seconds"?: number | null,"video_status"?: string | null
                  }
                  Update: {
                    "clutch_start_tick"?: number | null,"clutch_vs"?: number | null,"created_at"?: string,"discord_message_id"?: string | null,"discord_posted_at"?: string | null,"end_tick"?: number | null,"id"?: string,"kill_ticks"?: (number)[],"match_id"?: string,"player_name"?: string,"player_steamid"?: string,"round"?: number,"round_seconds"?: number,"round_won"?: boolean,"video_attempts"?: number,"video_bytes"?: number | null,"video_claimed_at"?: string | null,"video_drive_id"?: string | null,"video_error"?: string | null,"video_forced"?: boolean,"video_forced_at"?: string | null,"video_forced_by"?: string | null,"video_key"?: string | null,"video_r2_deleted_at"?: string | null,"video_reject_reason"?: string | null,"video_rejected_at"?: string | null,"video_rejected_by"?: string | null,"video_rendered_at"?: string | null,"video_reprocess_count"?: number,"video_reprocessed_at"?: string | null,"video_reprocessed_by"?: string | null,"video_review"?: string | null,"video_reviewed_at"?: string | null,"video_reviewed_by"?: string | null,"video_seconds"?: number | null,"video_status"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_clips_video_reprocessed_by_fkey"
      columns: ["video_reprocessed_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_video_reprocessed_by_fkey"
      columns: ["video_reprocessed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_video_reprocessed_by_fkey"
      columns: ["video_reprocessed_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"match_crashes": {
                  Row: {
                    "created_at": string,"decision": string | null,"link_code": string | null,"link_side_a": number | null,"match_id": string,"max_rounds": number,"reviewed_at": string | null,"reviewed_by": string | null,"source": string
                  }
                  Insert: {
                    "created_at"?: string,"decision"?: string | null,"link_code"?: string | null,"link_side_a"?: number | null,"match_id": string,"max_rounds": number,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"source": string
                  }
                  Update: {
                    "created_at"?: string,"decision"?: string | null,"link_code"?: string | null,"link_side_a"?: number | null,"match_id"?: string,"max_rounds"?: number,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"source"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_crashes_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_crashes_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "match_crashes_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_crashes_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_crashes_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_crashes_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_crashes_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    }
                  ]
                },"match_favorites": {
                  Row: {
                    "created_at": string,"match_id": string,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string,"match_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"match_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_favorites_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_favorites_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "match_favorites_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_favorites_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_favorites_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_favorites_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_favorites_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    }
                  ]
                },"match_player_extra": {
                  Row: {
                    "bombs_exploded": number | null,"clutch_1v1": number | null,"clutch_1v2": number | null,"clutch_1v3": number | null,"clutch_1v4": number | null,"clutch_1v5": number | null,"clutch_tries": number | null,"eco_won": number | null,"match_id": string,"pistol_won": number | null,"rounds_survived": number | null,"rounds_won_ct": number | null,"rounds_won_t": number | null,"steam_id": string,"weapon_hs": Json | null,"weapon_kills": Json | null
                  }
                  Insert: {
                    "bombs_exploded"?: number | null,"clutch_1v1"?: number | null,"clutch_1v2"?: number | null,"clutch_1v3"?: number | null,"clutch_1v4"?: number | null,"clutch_1v5"?: number | null,"clutch_tries"?: number | null,"eco_won"?: number | null,"match_id": string,"pistol_won"?: number | null,"rounds_survived"?: number | null,"rounds_won_ct"?: number | null,"rounds_won_t"?: number | null,"steam_id": string,"weapon_hs"?: Json | null,"weapon_kills"?: Json | null
                  }
                  Update: {
                    "bombs_exploded"?: number | null,"clutch_1v1"?: number | null,"clutch_1v2"?: number | null,"clutch_1v3"?: number | null,"clutch_1v4"?: number | null,"clutch_1v5"?: number | null,"clutch_tries"?: number | null,"eco_won"?: number | null,"match_id"?: string,"pistol_won"?: number | null,"rounds_survived"?: number | null,"rounds_won_ct"?: number | null,"rounds_won_t"?: number | null,"steam_id"?: string,"weapon_hs"?: Json | null,"weapon_kills"?: Json | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_player_extra_match_id_steam_id_fkey"
      columns: ["match_id","steam_id"]
isOneToOne: true
      referencedRelation: "match_player_stats"
      referencedColumns: ["match_id","steam_id"]
    }
                  ]
                },"match_player_stats": {
                  Row: {
                    "assists": number | null,"created_at": string,"damage": number | null,"deaths": number | null,"defuses": number,"elo_after": number | null,"elo_before": number | null,"elo_delta": number | null,"elo_mult": number | null,"elo_scale": number | null,"first_deaths": number,"first_kills": number,"headshots": number | null,"id": number,"k1": number,"k2": number,"k3": number,"k4": number,"k5": number,"kills": number | null,"match_id": string | null,"nick": string | null,"plants": number,"player_id": string | null,"rating": number | null,"rounds": number,"steam_id": string,"suicides": number,"team": number,"teamkills": number,"win_prob": number | null
                  }
                  Insert: {
                    "assists"?: number | null,"created_at"?: string,"damage"?: number | null,"deaths"?: number | null,"defuses"?: number,"elo_after"?: number | null,"elo_before"?: number | null,"elo_delta"?: number | null,"elo_mult"?: number | null,"elo_scale"?: number | null,"first_deaths"?: number,"first_kills"?: number,"headshots"?: number | null,"id"?: number,"k1"?: number,"k2"?: number,"k3"?: number,"k4"?: number,"k5"?: number,"kills"?: number | null,"match_id"?: string | null,"nick"?: string | null,"plants"?: number,"player_id"?: string | null,"rating"?: number | null,"rounds"?: number,"steam_id": string,"suicides"?: number,"team": number,"teamkills"?: number,"win_prob"?: number | null
                  }
                  Update: {
                    "assists"?: number | null,"created_at"?: string,"damage"?: number | null,"deaths"?: number | null,"defuses"?: number,"elo_after"?: number | null,"elo_before"?: number | null,"elo_delta"?: number | null,"elo_mult"?: number | null,"elo_scale"?: number | null,"first_deaths"?: number,"first_kills"?: number,"headshots"?: number | null,"id"?: number,"k1"?: number,"k2"?: number,"k3"?: number,"k4"?: number,"k5"?: number,"kills"?: number | null,"match_id"?: string | null,"nick"?: string | null,"plants"?: number,"player_id"?: string | null,"rating"?: number | null,"rounds"?: number,"steam_id"?: string,"suicides"?: number,"team"?: number,"teamkills"?: number,"win_prob"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"match_round_log": {
                  Row: {
                    "created_at": string,"match_id": string,"rounds": NonNullable<Json>
                  }
                  Insert: {
                    "created_at"?: string,"match_id": string,"rounds": NonNullable<Json>
                  }
                  Update: {
                    "created_at"?: string,"match_id"?: string,"rounds"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_round_log_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_round_log_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "match_round_log_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_round_log_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_round_log_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_round_log_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_round_log_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    }
                  ]
                },"match_vetos": {
                  Row: {
                    "action": string,"by_user": string | null,"created_at": string,"id": string,"map": string,"match_id": string,"seq": number,"side": number | null,"team_id": string | null,"version": string | null,"vip_votes": number | null
                  }
                  Insert: {
                    "action": string,"by_user"?: string | null,"created_at"?: string,"id"?: string,"map": string,"match_id": string,"seq": number,"side"?: number | null,"team_id"?: string | null,"version"?: string | null,"vip_votes"?: number | null
                  }
                  Update: {
                    "action"?: string,"by_user"?: string | null,"created_at"?: string,"id"?: string,"map"?: string,"match_id"?: string,"seq"?: number,"side"?: number | null,"team_id"?: string | null,"version"?: string | null,"vip_votes"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_vetos_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_vetos_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "match_vetos_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_vetos_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_vetos_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_vetos_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_vetos_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_vetos_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_vetos_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_vetos_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"matches": {
                  Row: {
                    "advantage_side": number | null,"best_of": number,"bye": boolean,"cancel_reason": string | null,"cancelled_by": string | null,"dead1": boolean,"dead2": boolean,"demo_attempts": number,"demo_fallback_reason": string | null,"demo_key": string | null,"demo_size": number | null,"demo_status": string,"demo_uploaded_at": string | null,"demo_via": string | null,"end_reason": string | null,"event_id": string | null,"external_id": string | null,"game": string,"grp": number | null,"id": string,"kind": string,"lineup1": (string)[],"lineup2": (string)[],"link_code": string | null,"map": string | null,"maps": Json | null,"next_lose": string | null,"next_lose_slot": number | null,"next_win": string | null,"next_win_slot": number | null,"parent_approved": boolean | null,"parent_match_id": string | null,"parent_side1": number | null,"phase": number | null,"played_at": string | null,"pos": number | null,"round": number | null,"score1": number | null,"score2": number | null,"server_id": string | null,"server_ip": string | null,"side1_guests": (string)[],"side1_name": string | null,"side2_guests": (string)[],"side2_name": string | null,"stage": string | null,"starts_at": string | null,"status": string,"team1": string | null,"team2": string | null,"tickrate": number | null,"winner": string | null,"winner_side": number | null
                  }
                  Insert: {
                    "advantage_side"?: number | null,"best_of"?: number,"bye"?: boolean,"cancel_reason"?: string | null,"cancelled_by"?: string | null,"dead1"?: boolean,"dead2"?: boolean,"demo_attempts"?: number,"demo_fallback_reason"?: string | null,"demo_key"?: string | null,"demo_size"?: number | null,"demo_status"?: string,"demo_uploaded_at"?: string | null,"demo_via"?: string | null,"end_reason"?: string | null,"event_id"?: string | null,"external_id"?: string | null,"game"?: string,"grp"?: number | null,"id"?: string,"kind"?: string,"lineup1"?: (string)[],"lineup2"?: (string)[],"link_code"?: string | null,"map"?: string | null,"maps"?: Json | null,"next_lose"?: string | null,"next_lose_slot"?: number | null,"next_win"?: string | null,"next_win_slot"?: number | null,"parent_approved"?: boolean | null,"parent_match_id"?: string | null,"parent_side1"?: number | null,"phase"?: number | null,"played_at"?: string | null,"pos"?: number | null,"round"?: number | null,"score1"?: number | null,"score2"?: number | null,"server_id"?: string | null,"server_ip"?: string | null,"side1_guests"?: (string)[],"side1_name"?: string | null,"side2_guests"?: (string)[],"side2_name"?: string | null,"stage"?: string | null,"starts_at"?: string | null,"status"?: string,"team1"?: string | null,"team2"?: string | null,"tickrate"?: number | null,"winner"?: string | null,"winner_side"?: number | null
                  }
                  Update: {
                    "advantage_side"?: number | null,"best_of"?: number,"bye"?: boolean,"cancel_reason"?: string | null,"cancelled_by"?: string | null,"dead1"?: boolean,"dead2"?: boolean,"demo_attempts"?: number,"demo_fallback_reason"?: string | null,"demo_key"?: string | null,"demo_size"?: number | null,"demo_status"?: string,"demo_uploaded_at"?: string | null,"demo_via"?: string | null,"end_reason"?: string | null,"event_id"?: string | null,"external_id"?: string | null,"game"?: string,"grp"?: number | null,"id"?: string,"kind"?: string,"lineup1"?: (string)[],"lineup2"?: (string)[],"link_code"?: string | null,"map"?: string | null,"maps"?: Json | null,"next_lose"?: string | null,"next_lose_slot"?: number | null,"next_win"?: string | null,"next_win_slot"?: number | null,"parent_approved"?: boolean | null,"parent_match_id"?: string | null,"parent_side1"?: number | null,"phase"?: number | null,"played_at"?: string | null,"pos"?: number | null,"round"?: number | null,"score1"?: number | null,"score2"?: number | null,"server_id"?: string | null,"server_ip"?: string | null,"side1_guests"?: (string)[],"side1_name"?: string | null,"side2_guests"?: (string)[],"side2_name"?: string | null,"stage"?: string | null,"starts_at"?: string | null,"status"?: string,"team1"?: string | null,"team2"?: string | null,"tickrate"?: number | null,"winner"?: string | null,"winner_side"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_team1_fkey"
      columns: ["team1"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_team1_fkey"
      columns: ["team1"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_team1_fkey"
      columns: ["team1"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_team2_fkey"
      columns: ["team2"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_team2_fkey"
      columns: ["team2"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_team2_fkey"
      columns: ["team2"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"matches_server_ip_respaldo": {
                  Row: {
                    "match_id": string | null,"server_ip": string | null
                  }
                  Insert: {
                    "match_id"?: string | null,"server_ip"?: string | null
                  }
                  Update: {
                    "match_id"?: string | null,"server_ip"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"medal_definitions": {
                  Row: {
                    "activated_at": string | null,"aggregation": string,"created_at": string,"created_by": string | null,"data_since": string | null,"description": string | null,"design": NonNullable<Json>,"filters": NonNullable<Json>,"game": string | null,"id": string,"key": string,"metric": string,"retroactive": boolean,"scope": string,"series": string | null,"series_order": number | null,"status": string,"target": number,"template": string,"title": string,"updated_at": string,"updated_by": string | null
                  }
                  Insert: {
                    "activated_at"?: string | null,"aggregation": string,"created_at"?: string,"created_by"?: string | null,"data_since"?: string | null,"description"?: string | null,"design"?: NonNullable<Json>,"filters"?: NonNullable<Json>,"game"?: string | null,"id"?: string,"key": string,"metric": string,"retroactive"?: boolean,"scope"?: string,"series"?: string | null,"series_order"?: number | null,"status"?: string,"target": number,"template": string,"title": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "activated_at"?: string | null,"aggregation"?: string,"created_at"?: string,"created_by"?: string | null,"data_since"?: string | null,"description"?: string | null,"design"?: NonNullable<Json>,"filters"?: NonNullable<Json>,"game"?: string | null,"id"?: string,"key"?: string,"metric"?: string,"retroactive"?: boolean,"scope"?: string,"series"?: string | null,"series_order"?: number | null,"status"?: string,"target"?: number,"template"?: string,"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "medal_definitions_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "medal_definitions_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "medal_definitions_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "medal_definitions_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "medal_definitions_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "medal_definitions_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "medal_definitions_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"medal_definitions_127_respaldo": {
                  Row: {
                    "activated_at": string | null,"aggregation": string | null,"created_at": string | null,"created_by": string | null,"data_since": string | null,"description": string | null,"design": Json | null,"filters": Json | null,"id": string | null,"key": string | null,"metric": string | null,"retroactive": boolean | null,"scope": string | null,"series": string | null,"series_order": number | null,"status": string | null,"target": number | null,"template": string | null,"title": string | null,"updated_at": string | null,"updated_by": string | null
                  }
                  Insert: {
                    "activated_at"?: string | null,"aggregation"?: string | null,"created_at"?: string | null,"created_by"?: string | null,"data_since"?: string | null,"description"?: string | null,"design"?: Json | null,"filters"?: Json | null,"id"?: string | null,"key"?: string | null,"metric"?: string | null,"retroactive"?: boolean | null,"scope"?: string | null,"series"?: string | null,"series_order"?: number | null,"status"?: string | null,"target"?: number | null,"template"?: string | null,"title"?: string | null,"updated_at"?: string | null,"updated_by"?: string | null
                  }
                  Update: {
                    "activated_at"?: string | null,"aggregation"?: string | null,"created_at"?: string | null,"created_by"?: string | null,"data_since"?: string | null,"description"?: string | null,"design"?: Json | null,"filters"?: Json | null,"id"?: string | null,"key"?: string | null,"metric"?: string | null,"retroactive"?: boolean | null,"scope"?: string | null,"series"?: string | null,"series_order"?: number | null,"status"?: string | null,"target"?: number | null,"template"?: string | null,"title"?: string | null,"updated_at"?: string | null,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"medal_exclusions": {
                  Row: {
                    "created_at": string,"created_by": string | null,"definition_id": string,"player_id": string,"reason": string
                  }
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"definition_id": string,"player_id": string,"reason": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"definition_id"?: string,"player_id"?: string,"reason"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "medal_exclusions_definition_id_fkey"
      columns: ["definition_id"]
isOneToOne: false
      referencedRelation: "medal_definitions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_exclusions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"medal_queue": {
                  Row: {
                    "player_id": string,"queued_at": string
                  }
                  Insert: {
                    "player_id": string,"queued_at"?: string
                  }
                  Update: {
                    "player_id"?: string,"queued_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "medal_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"mix_deletions": {
                  Row: {
                    "deleted_at": string,"deleted_by": string | null,"deltas": NonNullable<Json>,"elo_mode": string,"id": number,"map": string | null,"match_id": string,"played_at": string | null,"score1": number | null,"score2": number | null,"server_id": string | null
                  }
                  Insert: {
                    "deleted_at"?: string,"deleted_by"?: string | null,"deltas"?: NonNullable<Json>,"elo_mode": string,"id"?: never,"map"?: string | null,"match_id": string,"played_at"?: string | null,"score1"?: number | null,"score2"?: number | null,"server_id"?: string | null
                  }
                  Update: {
                    "deleted_at"?: string,"deleted_by"?: string | null,"deltas"?: NonNullable<Json>,"elo_mode"?: string,"id"?: never,"map"?: string | null,"match_id"?: string,"played_at"?: string | null,"score1"?: number | null,"score2"?: number | null,"server_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"mm_balance_override_log": {
                  Row: {
                    "action": string,"at": string,"db_user": string,"expires_after": string | null,"expires_before": string | null,"game": string,"id": number,"player_id": string,"points_after": number | null,"points_before": number | null,"reason": string | null,"set_by": string | null
                  }
                  Insert: {
                    "action": string,"at"?: string,"db_user"?: string,"expires_after"?: string | null,"expires_before"?: string | null,"game"?: string,"id"?: never,"player_id": string,"points_after"?: number | null,"points_before"?: number | null,"reason"?: string | null,"set_by"?: string | null
                  }
                  Update: {
                    "action"?: string,"at"?: string,"db_user"?: string,"expires_after"?: string | null,"expires_before"?: string | null,"game"?: string,"id"?: never,"player_id"?: string,"points_after"?: number | null,"points_before"?: number | null,"reason"?: string | null,"set_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"mm_balance_overrides": {
                  Row: {
                    "created_at": string,"expires_at": string,"game": string,"player_id": string,"points": number,"reason": string,"set_by": string,"updated_at": string
                  }
                  Insert: {
                    "created_at"?: string,"expires_at": string,"game"?: string,"player_id": string,"points": number,"reason": string,"set_by": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"expires_at"?: string,"game"?: string,"player_id"?: string,"points"?: number,"reason"?: string,"set_by"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_balance_overrides_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "mm_balance_overrides_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_balance_overrides_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_balance_overrides_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_balance_overrides_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_balance_overrides_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_balance_overrides_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"mm_bans": {
                  Row: {
                    "created_at": string,"created_by": string | null,"game": string,"id": string,"reason": string,"report_id": string | null,"until": string,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"game"?: string,"id"?: string,"reason": string,"report_id"?: string | null,"until": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"game"?: string,"id"?: string,"reason"?: string,"report_id"?: string | null,"until"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "mm_bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_bans_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "mm_reports"
      referencedColumns: ["id"]
    }
                  ]
                },"mm_block_log": {
                  Row: {
                    "action": string,"at": string,"id": number,"player_id": string,"user_id": string
                  }
                  Insert: {
                    "action": string,"at"?: string,"id"?: never,"player_id": string,"user_id": string
                  }
                  Update: {
                    "action"?: string,"at"?: string,"id"?: never,"player_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_block_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"mm_blocks": {
                  Row: {
                    "created_at": string,"player_id": string,"super": boolean,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string,"player_id": string,"super"?: boolean,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"player_id"?: string,"super"?: boolean,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_blocks_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"mm_commends": {
                  Row: {
                    "created_at": string,"lobby_id": string,"player_id": string,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string,"lobby_id": string,"player_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"lobby_id"?: string,"player_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_commends_lobby_id_fkey"
      columns: ["lobby_id"]
isOneToOne: false
      referencedRelation: "mm_lobbies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_commends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"mm_config": {
                  Row: {
                    "abandon_adjust_pct": number,"abandon_extra_elo": number,"abandon_gg_pct": number,"abandon_loss_max": number,"abandon_loss_min": number,"abandon_rules_from": string,"abandon_win_max": number,"abandon_win_min": number,"accept_seconds": number,"balance_rating": boolean,"balance_rating_cap": number,"balance_rating_days": number,"balance_rating_prior_maps": number,"balance_rating_weight": number,"block_changes_week": number,"block_margin": number,"blocks_vip_only": boolean,"connect_minutes": number,"elo_unlimited_after_s": number,"elo_window_every_s": number,"elo_window_max": number,"elo_window_start": number,"elo_window_step": number,"id": number,"max_blocks": number,"max_party_size": number,"min_account_days": number,"min_mixes": number,"mvp_image_url": string | null,"open": boolean,"party_max_elo_gap": number,"penalty_ladder": (number)[],"reconnect_minutes": number,"replace_enabled": boolean,"replace_link_minutes": number,"replace_min_away_s": number,"replace_min_rounds_left": number,"replace_vote_cooldown_s": number,"replace_vote_pct": number,"replace_vote_seconds": number,"require_anticheat": boolean,"season_queue_close_minutes": number,"server_wait_minutes": number,"veto_seconds": number,"vip_preveto_max": number
                  }
                  Insert: {
                    "abandon_adjust_pct"?: number,"abandon_extra_elo"?: number,"abandon_gg_pct"?: number,"abandon_loss_max"?: number,"abandon_loss_min"?: number,"abandon_rules_from"?: string,"abandon_win_max"?: number,"abandon_win_min"?: number,"accept_seconds"?: number,"balance_rating"?: boolean,"balance_rating_cap"?: number,"balance_rating_days"?: number,"balance_rating_prior_maps"?: number,"balance_rating_weight"?: number,"block_changes_week"?: number,"block_margin"?: number,"blocks_vip_only"?: boolean,"connect_minutes"?: number,"elo_unlimited_after_s"?: number,"elo_window_every_s"?: number,"elo_window_max"?: number,"elo_window_start"?: number,"elo_window_step"?: number,"id"?: number,"max_blocks"?: number,"max_party_size"?: number,"min_account_days"?: number,"min_mixes"?: number,"mvp_image_url"?: string | null,"open"?: boolean,"party_max_elo_gap"?: number,"penalty_ladder"?: (number)[],"reconnect_minutes"?: number,"replace_enabled"?: boolean,"replace_link_minutes"?: number,"replace_min_away_s"?: number,"replace_min_rounds_left"?: number,"replace_vote_cooldown_s"?: number,"replace_vote_pct"?: number,"replace_vote_seconds"?: number,"require_anticheat"?: boolean,"season_queue_close_minutes"?: number,"server_wait_minutes"?: number,"veto_seconds"?: number,"vip_preveto_max"?: number
                  }
                  Update: {
                    "abandon_adjust_pct"?: number,"abandon_extra_elo"?: number,"abandon_gg_pct"?: number,"abandon_loss_max"?: number,"abandon_loss_min"?: number,"abandon_rules_from"?: string,"abandon_win_max"?: number,"abandon_win_min"?: number,"accept_seconds"?: number,"balance_rating"?: boolean,"balance_rating_cap"?: number,"balance_rating_days"?: number,"balance_rating_prior_maps"?: number,"balance_rating_weight"?: number,"block_changes_week"?: number,"block_margin"?: number,"blocks_vip_only"?: boolean,"connect_minutes"?: number,"elo_unlimited_after_s"?: number,"elo_window_every_s"?: number,"elo_window_max"?: number,"elo_window_start"?: number,"elo_window_step"?: number,"id"?: number,"max_blocks"?: number,"max_party_size"?: number,"min_account_days"?: number,"min_mixes"?: number,"mvp_image_url"?: string | null,"open"?: boolean,"party_max_elo_gap"?: number,"penalty_ladder"?: (number)[],"reconnect_minutes"?: number,"replace_enabled"?: boolean,"replace_link_minutes"?: number,"replace_min_away_s"?: number,"replace_min_rounds_left"?: number,"replace_vote_cooldown_s"?: number,"replace_vote_pct"?: number,"replace_vote_seconds"?: number,"require_anticheat"?: boolean,"season_queue_close_minutes"?: number,"server_wait_minutes"?: number,"veto_seconds"?: number,"vip_preveto_max"?: number
                  }
                  Relationships: [
                    
                  ]
                },"mm_friend_requests": {
                  Row: {
                    "answered_at": string | null,"created_at": string,"from_user": string,"id": string,"status": string,"to_user": string
                  }
                  Insert: {
                    "answered_at"?: string | null,"created_at"?: string,"from_user": string,"id"?: string,"status"?: string,"to_user": string
                  }
                  Update: {
                    "answered_at"?: string | null,"created_at"?: string,"from_user"?: string,"id"?: string,"status"?: string,"to_user"?: string
                  }
                  Relationships: [
                    
                  ]
                },"mm_friends": {
                  Row: {
                    "created_at": string,"player_id": string,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string,"player_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"player_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_friends_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"mm_lobbies": {
                  Row: {
                    "accept_deadline": string | null,"affects_elo": boolean,"assign_deadline": string | null,"connect_deadline": string | null,"created_at": string,"end_reason": string | null,"ended_at": string | null,"forfeit_team": number | null,"id": string,"map": string | null,"match_id": string | null,"mode": string,"password": string | null,"require_anticheat": boolean,"server_id": string | null,"server_wait_deadline": string | null,"status": string,"veto_deadline": string | null,"veto_turn": number | null,"winner_team": number | null
                  }
                  Insert: {
                    "accept_deadline"?: string | null,"affects_elo"?: boolean,"assign_deadline"?: string | null,"connect_deadline"?: string | null,"created_at"?: string,"end_reason"?: string | null,"ended_at"?: string | null,"forfeit_team"?: number | null,"id"?: string,"map"?: string | null,"match_id"?: string | null,"mode": string,"password"?: string | null,"require_anticheat"?: boolean,"server_id"?: string | null,"server_wait_deadline"?: string | null,"status"?: string,"veto_deadline"?: string | null,"veto_turn"?: number | null,"winner_team"?: number | null
                  }
                  Update: {
                    "accept_deadline"?: string | null,"affects_elo"?: boolean,"assign_deadline"?: string | null,"connect_deadline"?: string | null,"created_at"?: string,"end_reason"?: string | null,"ended_at"?: string | null,"forfeit_team"?: number | null,"id"?: string,"map"?: string | null,"match_id"?: string | null,"mode"?: string,"password"?: string | null,"require_anticheat"?: boolean,"server_id"?: string | null,"server_wait_deadline"?: string | null,"status"?: string,"veto_deadline"?: string | null,"veto_turn"?: number | null,"winner_team"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_lobbies_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_lobbies_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "mm_lobbies_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "mm_lobbies_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_lobbies_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_lobbies_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "mm_lobbies_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "mm_lobbies_mode_fkey"
      columns: ["mode"]
isOneToOne: false
      referencedRelation: "game_modes"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "mm_lobbies_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_lobbies_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_lobbies_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"mm_lobby_block_ignored": {
                  Row: {
                    "lobby_id": string,"player_id": string,"user_id": string
                  }
                  Insert: {
                    "lobby_id": string,"player_id": string,"user_id": string
                  }
                  Update: {
                    "lobby_id"?: string,"player_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_lobby_block_ignored_lobby_id_fkey"
      columns: ["lobby_id"]
isOneToOne: false
      referencedRelation: "mm_lobbies"
      referencedColumns: ["id"]
    }
                  ]
                },"mm_lobby_players": {
                  Row: {
                    "abandoned": boolean,"accept_ms": number | null,"accept_too_fast": number,"accepted_at": string | null,"balance_elo": number | null,"connected_at": string | null,"declined_at": string | null,"elo": number,"is_captain": boolean,"joined_at": string,"left_at": string | null,"lobby_id": string,"party_id": string | null,"player_id": string,"region": string | null,"replaced_by": string | null,"replaces_user_id": string | null,"team": number,"user_id": string
                  }
                  Insert: {
                    "abandoned"?: boolean,"accept_ms"?: number | null,"accept_too_fast"?: number,"accepted_at"?: string | null,"balance_elo"?: number | null,"connected_at"?: string | null,"declined_at"?: string | null,"elo": number,"is_captain"?: boolean,"joined_at": string,"left_at"?: string | null,"lobby_id": string,"party_id"?: string | null,"player_id": string,"region"?: string | null,"replaced_by"?: string | null,"replaces_user_id"?: string | null,"team": number,"user_id": string
                  }
                  Update: {
                    "abandoned"?: boolean,"accept_ms"?: number | null,"accept_too_fast"?: number,"accepted_at"?: string | null,"balance_elo"?: number | null,"connected_at"?: string | null,"declined_at"?: string | null,"elo"?: number,"is_captain"?: boolean,"joined_at"?: string,"left_at"?: string | null,"lobby_id"?: string,"party_id"?: string | null,"player_id"?: string,"region"?: string | null,"replaced_by"?: string | null,"replaces_user_id"?: string | null,"team"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_lobby_players_lobby_id_fkey"
      columns: ["lobby_id"]
isOneToOne: false
      referencedRelation: "mm_lobbies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_lobby_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"mm_mode_maps": {
                  Row: {
                    "game": string,"map": string,"mode": string,"position": number
                  }
                  Insert: {
                    "game": string,"map": string,"mode": string,"position"?: number
                  }
                  Update: {
                    "game"?: string,"map"?: string,"mode"?: string,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_mode_maps_map_fkey"
      columns: ["game","map"]
isOneToOne: false
      referencedRelation: "map_pool"
      referencedColumns: ["game","name"]
    },{
      foreignKeyName: "mm_mode_maps_mode_fkey"
      columns: ["mode"]
isOneToOne: false
      referencedRelation: "game_modes"
      referencedColumns: ["code"]
    }
                  ]
                },"mm_mode_settings": {
                  Row: {
                    "affects_elo": boolean,"enabled": boolean,"mode": string,"position": number
                  }
                  Insert: {
                    "affects_elo"?: boolean,"enabled"?: boolean,"mode": string,"position"?: number
                  }
                  Update: {
                    "affects_elo"?: boolean,"enabled"?: boolean,"mode"?: string,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_mode_settings_mode_fkey"
      columns: ["mode"]
isOneToOne: true
      referencedRelation: "game_modes"
      referencedColumns: ["code"]
    }
                  ]
                },"mm_parties": {
                  Row: {
                    "created_at": string,"id": string,"leader_id": string
                  }
                  Insert: {
                    "created_at"?: string,"id"?: string,"leader_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"leader_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"mm_party_chat": {
                  Row: {
                    "created_at": string,"id": number,"message": string,"party_id": string,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string,"id"?: never,"message": string,"party_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"message"?: string,"party_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_party_chat_party_id_fkey"
      columns: ["party_id"]
isOneToOne: false
      referencedRelation: "mm_parties"
      referencedColumns: ["id"]
    }
                  ]
                },"mm_party_invites": {
                  Row: {
                    "created_at": string,"expires_at": string,"from_user": string,"id": string,"party_id": string,"status": string,"to_user": string
                  }
                  Insert: {
                    "created_at"?: string,"expires_at"?: string,"from_user": string,"id"?: string,"party_id": string,"status"?: string,"to_user": string
                  }
                  Update: {
                    "created_at"?: string,"expires_at"?: string,"from_user"?: string,"id"?: string,"party_id"?: string,"status"?: string,"to_user"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_party_invites_party_id_fkey"
      columns: ["party_id"]
isOneToOne: false
      referencedRelation: "mm_parties"
      referencedColumns: ["id"]
    }
                  ]
                },"mm_party_members": {
                  Row: {
                    "joined_at": string,"party_id": string,"user_id": string
                  }
                  Insert: {
                    "joined_at"?: string,"party_id": string,"user_id": string
                  }
                  Update: {
                    "joined_at"?: string,"party_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_party_members_party_id_fkey"
      columns: ["party_id"]
isOneToOne: false
      referencedRelation: "mm_parties"
      referencedColumns: ["id"]
    }
                  ]
                },"mm_penalties": {
                  Row: {
                    "game": string,"last_offense_at": string | null,"level": number,"until": string | null,"user_id": string
                  }
                  Insert: {
                    "game"?: string,"last_offense_at"?: string | null,"level"?: number,"until"?: string | null,"user_id": string
                  }
                  Update: {
                    "game"?: string,"last_offense_at"?: string | null,"level"?: number,"until"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_penalties_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "mm_penalties_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_penalties_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_penalties_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_penalties_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_penalties_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_penalties_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"mm_penalty_log": {
                  Row: {
                    "created_at": string,"game": string,"id": number,"lift_reason": string | null,"lifted_at": string | null,"lifted_by": string | null,"reason": string,"until": string,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string,"game"?: string,"id"?: never,"lift_reason"?: string | null,"lifted_at"?: string | null,"lifted_by"?: string | null,"reason": string,"until": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"game"?: string,"id"?: never,"lift_reason"?: string | null,"lifted_at"?: string | null,"lifted_by"?: string | null,"reason"?: string,"until"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_penalty_log_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "mm_penalty_log_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_penalty_log_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_penalty_log_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_penalty_log_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_penalty_log_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "mm_penalty_log_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"mm_prevetos": {
                  Row: {
                    "game": string,"map": string,"mode": string,"updated_at": string,"user_id": string
                  }
                  Insert: {
                    "game": string,"map": string,"mode": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "game"?: string,"map"?: string,"mode"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_prevetos_map_fkey"
      columns: ["game","map"]
isOneToOne: false
      referencedRelation: "map_pool"
      referencedColumns: ["game","name"]
    },{
      foreignKeyName: "mm_prevetos_mode_fkey"
      columns: ["mode"]
isOneToOne: false
      referencedRelation: "game_modes"
      referencedColumns: ["code"]
    }
                  ]
                },"mm_queue": {
                  Row: {
                    "away_since": string | null,"elo": number,"joined_at": string,"mode": string,"party_id": string | null,"player_id": string,"ready_at": string | null,"region": string | null,"user_id": string
                  }
                  Insert: {
                    "away_since"?: string | null,"elo": number,"joined_at"?: string,"mode": string,"party_id"?: string | null,"player_id": string,"ready_at"?: string | null,"region"?: string | null,"user_id": string
                  }
                  Update: {
                    "away_since"?: string | null,"elo"?: number,"joined_at"?: string,"mode"?: string,"party_id"?: string | null,"player_id"?: string,"ready_at"?: string | null,"region"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_queue_mode_fkey"
      columns: ["mode"]
isOneToOne: false
      referencedRelation: "game_modes"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "mm_queue_party_id_fkey"
      columns: ["party_id"]
isOneToOne: false
      referencedRelation: "mm_parties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_queue_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"mm_queue_log": {
                  Row: {
                    "id": number,"joined_at": string,"left_at": string,"mode": string,"outcome": string,"user_id": string
                  }
                  Insert: {
                    "id"?: never,"joined_at": string,"left_at"?: string,"mode": string,"outcome": string,"user_id": string
                  }
                  Update: {
                    "id"?: never,"joined_at"?: string,"left_at"?: string,"mode"?: string,"outcome"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"mm_queue_pings": {
                  Row: {
                    "by_staff": boolean,"created_at": string,"id": string,"mode": string | null,"user_id": string
                  }
                  Insert: {
                    "by_staff"?: boolean,"created_at"?: string,"id"?: string,"mode"?: string | null,"user_id": string
                  }
                  Update: {
                    "by_staff"?: boolean,"created_at"?: string,"id"?: string,"mode"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"mm_replacements": {
                  Row: {
                    "connect_deadline": string | null,"connected_at": string | null,"created_at": string,"discord_message_id": string | null,"expires_at": string,"id": string,"joined_round": number | null,"left_round": number | null,"lobby_id": string,"post_attempts": number,"posted_status": string | null,"replaced_user_id": string,"source": string,"status": string,"taken_at": string | null,"taken_by": string | null,"team": number,"token": string | null,"token_hash": string
                  }
                  Insert: {
                    "connect_deadline"?: string | null,"connected_at"?: string | null,"created_at"?: string,"discord_message_id"?: string | null,"expires_at": string,"id"?: string,"joined_round"?: number | null,"left_round"?: number | null,"lobby_id": string,"post_attempts"?: number,"posted_status"?: string | null,"replaced_user_id": string,"source": string,"status"?: string,"taken_at"?: string | null,"taken_by"?: string | null,"team": number,"token"?: string | null,"token_hash": string
                  }
                  Update: {
                    "connect_deadline"?: string | null,"connected_at"?: string | null,"created_at"?: string,"discord_message_id"?: string | null,"expires_at"?: string,"id"?: string,"joined_round"?: number | null,"left_round"?: number | null,"lobby_id"?: string,"post_attempts"?: number,"posted_status"?: string | null,"replaced_user_id"?: string,"source"?: string,"status"?: string,"taken_at"?: string | null,"taken_by"?: string | null,"team"?: number,"token"?: string | null,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_replacements_lobby_id_fkey"
      columns: ["lobby_id"]
isOneToOne: false
      referencedRelation: "mm_lobbies"
      referencedColumns: ["id"]
    }
                  ]
                },"mm_reports": {
                  Row: {
                    "created_at": string,"id": string,"lobby_id": string | null,"match_id": string | null,"message": string | null,"note": string | null,"reason": string,"reported_id": string,"reporter_id": string,"resolved_at": string | null,"resolved_by": string | null,"status": string
                  }
                  Insert: {
                    "created_at"?: string,"id"?: string,"lobby_id"?: string | null,"match_id"?: string | null,"message"?: string | null,"note"?: string | null,"reason": string,"reported_id": string,"reporter_id": string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"lobby_id"?: string | null,"match_id"?: string | null,"message"?: string | null,"note"?: string | null,"reason"?: string,"reported_id"?: string,"reporter_id"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_reports_lobby_id_fkey"
      columns: ["lobby_id"]
isOneToOne: false
      referencedRelation: "mm_lobbies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_reports_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_reports_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "mm_reports_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "mm_reports_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_reports_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_reports_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "mm_reports_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    }
                  ]
                },"mm_server_passwords": {
                  Row: {
                    "applied_at": string | null,"created_at": string,"id": string,"kind": string,"lobby_id": string | null,"password": string,"server_id": string,"set_by": string,"uid": string | null
                  }
                  Insert: {
                    "applied_at"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"lobby_id"?: string | null,"password": string,"server_id": string,"set_by": string,"uid"?: string | null
                  }
                  Update: {
                    "applied_at"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"lobby_id"?: string | null,"password"?: string,"server_id"?: string,"set_by"?: string,"uid"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_server_passwords_lobby_id_fkey"
      columns: ["lobby_id"]
isOneToOne: false
      referencedRelation: "mm_lobbies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_server_passwords_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_server_passwords_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_server_passwords_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"mm_server_state": {
                  Row: {
                    "last_poll_at": string | null,"plugin_version": string | null,"server_id": string,"unavailable_until": string | null
                  }
                  Insert: {
                    "last_poll_at"?: string | null,"plugin_version"?: string | null,"server_id": string,"unavailable_until"?: string | null
                  }
                  Update: {
                    "last_poll_at"?: string | null,"plugin_version"?: string | null,"server_id"?: string,"unavailable_until"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_server_state_server_id_fkey"
      columns: ["server_id"]
isOneToOne: true
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_server_state_server_id_fkey"
      columns: ["server_id"]
isOneToOne: true
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_server_state_server_id_fkey"
      columns: ["server_id"]
isOneToOne: true
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"mm_sound_choice": {
                  Row: {
                    "sound_id": string | null,"user_id": string
                  }
                  Insert: {
                    "sound_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "sound_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_sound_choice_sound_id_fkey"
      columns: ["sound_id"]
isOneToOne: false
      referencedRelation: "mm_sounds"
      referencedColumns: ["id"]
    }
                  ]
                },"mm_sounds": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"owner_id": string | null,"url": string
                  }
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"owner_id"?: string | null,"url": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string | null,"url"?: string
                  }
                  Relationships: [
                    
                  ]
                },"mm_summary_last": {
                  Row: {
                    "id": number,"summary": NonNullable<Json>
                  }
                  Insert: {
                    "id"?: number,"summary"?: NonNullable<Json>
                  }
                  Update: {
                    "id"?: number,"summary"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"notification_sent": {
                  Row: {
                    "kind": string,"ref": string,"sent_at": string
                  }
                  Insert: {
                    "kind": string,"ref": string,"sent_at"?: string
                  }
                  Update: {
                    "kind"?: string,"ref"?: string,"sent_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notifications": {
                  Row: {
                    "actionable": boolean,"actor_id": string | null,"category": string,"created_at": string,"data": NonNullable<Json>,"id": number,"read_at": string | null,"ref": string | null,"resolution": string | null,"type": string,"user_id": string
                  }
                  Insert: {
                    "actionable"?: boolean,"actor_id"?: string | null,"category": string,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: never,"read_at"?: string | null,"ref"?: string | null,"resolution"?: string | null,"type": string,"user_id": string
                  }
                  Update: {
                    "actionable"?: boolean,"actor_id"?: string | null,"category"?: string,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: never,"read_at"?: string | null,"ref"?: string | null,"resolution"?: string | null,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notifications_127_respaldo": {
                  Row: {
                    "actionable": boolean | null,"actor_id": string | null,"category": string | null,"created_at": string | null,"data": Json | null,"id": number | null,"read_at": string | null,"ref": string | null,"resolution": string | null,"type": string | null,"user_id": string | null
                  }
                  Insert: {
                    "actionable"?: boolean | null,"actor_id"?: string | null,"category"?: string | null,"created_at"?: string | null,"data"?: Json | null,"id"?: number | null,"read_at"?: string | null,"ref"?: string | null,"resolution"?: string | null,"type"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "actionable"?: boolean | null,"actor_id"?: string | null,"category"?: string | null,"created_at"?: string | null,"data"?: Json | null,"id"?: number | null,"read_at"?: string | null,"ref"?: string | null,"resolution"?: string | null,"type"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"pcw_bans": {
                  Row: {
                    "created_at": string,"id": string,"lifted_at": string | null,"lifted_by": string | null,"match_id": string | null,"player_id": string | null,"reason": string,"team_id": string | null,"until": string
                  }
                  Insert: {
                    "created_at"?: string,"id"?: string,"lifted_at"?: string | null,"lifted_by"?: string | null,"match_id"?: string | null,"player_id"?: string | null,"reason": string,"team_id"?: string | null,"until": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"lifted_at"?: string | null,"lifted_by"?: string | null,"match_id"?: string | null,"player_id"?: string | null,"reason"?: string,"team_id"?: string | null,"until"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pcw_bans_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_bans_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "pcw_bans_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "pcw_bans_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_bans_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_bans_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "pcw_bans_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "pcw_bans_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "pcw_bans_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_bans_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_bans_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"pcw_config": {
                  Row: {
                    "best_of": (number)[],"id": number,"updated_at": string,"updated_by": string | null
                  }
                  Insert: {
                    "best_of"?: (number)[],"id"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "best_of"?: (number)[],"id"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"pcw_offers": {
                  Row: {
                    "by_user": string,"closed_at": string | null,"created_at": string,"id": string,"post_id": string,"starts_at": string | null,"status": string,"team_id": string
                  }
                  Insert: {
                    "by_user": string,"closed_at"?: string | null,"created_at"?: string,"id"?: string,"post_id": string,"starts_at"?: string | null,"status"?: string,"team_id": string
                  }
                  Update: {
                    "by_user"?: string,"closed_at"?: string | null,"created_at"?: string,"id"?: string,"post_id"?: string,"starts_at"?: string | null,"status"?: string,"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pcw_offers_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "pcw_post_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_offers_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "pcw_posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_offers_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_offers_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_offers_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"pcw_posts": {
                  Row: {
                    "best_of": number,"by_user": string,"created_at": string,"id": string,"map_pool": (string)[] | null,"maps": string | null,"match_id": string | null,"note": string | null,"starts_at": string | null,"status": string,"team_id": string
                  }
                  Insert: {
                    "best_of"?: number,"by_user": string,"created_at"?: string,"id"?: string,"map_pool"?: (string)[] | null,"maps"?: string | null,"match_id"?: string | null,"note"?: string | null,"starts_at"?: string | null,"status"?: string,"team_id": string
                  }
                  Update: {
                    "best_of"?: number,"by_user"?: string,"created_at"?: string,"id"?: string,"map_pool"?: (string)[] | null,"maps"?: string | null,"match_id"?: string | null,"note"?: string | null,"starts_at"?: string | null,"status"?: string,"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "pcw_posts_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_posts_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_posts_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"player_awards": {
                  Row: {
                    "award": string,"awarded_at": string,"clip_id": string | null,"event_id": string,"id": string,"manual": boolean,"notified": boolean,"picked_by": string | null,"player_id": string,"team_id": string | null,"value": number | null
                  }
                  Insert: {
                    "award": string,"awarded_at"?: string,"clip_id"?: string | null,"event_id": string,"id"?: string,"manual"?: boolean,"notified"?: boolean,"picked_by"?: string | null,"player_id": string,"team_id"?: string | null,"value"?: number | null
                  }
                  Update: {
                    "award"?: string,"awarded_at"?: string,"clip_id"?: string | null,"event_id"?: string,"id"?: string,"manual"?: boolean,"notified"?: boolean,"picked_by"?: string | null,"player_id"?: string,"team_id"?: string | null,"value"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_awards_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "match_clips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"player_clip_prefs": {
                  Row: {
                    "featured_mode": string,"updated_at": string,"user_id": string
                  }
                  Insert: {
                    "featured_mode"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "featured_mode"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"player_connections": {
                  Row: {
                    "at": string,"id": number,"ip": unknown,"nick": string | null,"server_id": string | null,"steam_id": string
                  }
                  Insert: {
                    "at"?: string,"id"?: never,"ip": unknown,"nick"?: string | null,"server_id"?: string | null,"steam_id": string
                  }
                  Update: {
                    "at"?: string,"id"?: never,"ip"?: unknown,"nick"?: string | null,"server_id"?: string | null,"steam_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_connections_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_connections_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_connections_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"player_elo": {
                  Row: {
                    "elo": number,"matches": number,"mu": number,"peak_elo": number,"sigma": number,"steam_id": string,"updated_at": string
                  }
                  Insert: {
                    "elo"?: number,"matches"?: number,"mu"?: number,"peak_elo"?: number,"sigma"?: number,"steam_id": string,"updated_at"?: string
                  }
                  Update: {
                    "elo"?: number,"matches"?: number,"mu"?: number,"peak_elo"?: number,"sigma"?: number,"steam_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"player_extra_steam_ids": {
                  Row: {
                    "added_at": string | null,"added_by": string | null,"player_id": string,"steam_id": string
                  }
                  Insert: {
                    "added_at"?: string | null,"added_by"?: string | null,"player_id": string,"steam_id": string
                  }
                  Update: {
                    "added_at"?: string | null,"added_by"?: string | null,"player_id"?: string,"steam_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_extra_steam_ids_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"player_featured_clips": {
                  Row: {
                    "clip_id": string,"created_at": string,"position": number,"user_id": string
                  }
                  Insert: {
                    "clip_id": string,"created_at"?: string,"position": number,"user_id": string
                  }
                  Update: {
                    "clip_id"?: string,"created_at"?: string,"position"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_featured_clips_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_featured_clips_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_featured_clips_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "match_clips"
      referencedColumns: ["id"]
    }
                  ]
                },"player_ips": {
                  Row: {
                    "first_seen_at": string,"ip": unknown,"last_nick": string | null,"last_seen_at": string,"last_server_id": string | null,"steam_id": string,"times": number
                  }
                  Insert: {
                    "first_seen_at"?: string,"ip": unknown,"last_nick"?: string | null,"last_seen_at"?: string,"last_server_id"?: string | null,"steam_id": string,"times"?: number
                  }
                  Update: {
                    "first_seen_at"?: string,"ip"?: unknown,"last_nick"?: string | null,"last_seen_at"?: string,"last_server_id"?: string | null,"steam_id"?: string,"times"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_ips_last_server_id_fkey"
      columns: ["last_server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_ips_last_server_id_fkey"
      columns: ["last_server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_ips_last_server_id_fkey"
      columns: ["last_server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"player_medal_featured": {
                  Row: {
                    "definition_id": string,"player_id": string,"position": number,"rank": number | null,"title": string
                  }
                  Insert: {
                    "definition_id": string,"player_id": string,"position": number,"rank"?: number | null,"title": string
                  }
                  Update: {
                    "definition_id"?: string,"player_id"?: string,"position"?: number,"rank"?: number | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_medal_featured_definition_id_fkey"
      columns: ["definition_id"]
isOneToOne: false
      referencedRelation: "medal_definitions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medal_featured_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"player_medal_featured_127_respaldo": {
                  Row: {
                    "definition_id": string | null,"player_id": string | null,"position": number | null,"rank": number | null,"title": string | null
                  }
                  Insert: {
                    "definition_id"?: string | null,"player_id"?: string | null,"position"?: number | null,"rank"?: number | null,"title"?: string | null
                  }
                  Update: {
                    "definition_id"?: string | null,"player_id"?: string | null,"position"?: number | null,"rank"?: number | null,"title"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"player_medals": {
                  Row: {
                    "admin_title": string | null,"created_at": string,"definition_id": string | null,"event_id": string | null,"game": string,"icon": string | null,"id": string,"player_id": string | null,"rank": number | null,"season_id": string | null,"source": string,"tier": string | null,"title": string
                  }
                  Insert: {
                    "admin_title"?: string | null,"created_at"?: string,"definition_id"?: string | null,"event_id"?: string | null,"game"?: string,"icon"?: string | null,"id"?: string,"player_id"?: string | null,"rank"?: number | null,"season_id"?: string | null,"source"?: string,"tier"?: string | null,"title": string
                  }
                  Update: {
                    "admin_title"?: string | null,"created_at"?: string,"definition_id"?: string | null,"event_id"?: string | null,"game"?: string,"icon"?: string | null,"id"?: string,"player_id"?: string | null,"rank"?: number | null,"season_id"?: string | null,"source"?: string,"tier"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_medals_definition_id_fkey"
      columns: ["definition_id"]
isOneToOne: false
      referencedRelation: "medal_definitions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medals_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medals_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medals_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "player_medals_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "player_medals_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "player_medals_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "player_medals_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "player_medals_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "player_medals_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medals_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_medals_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "player_season_list"
      referencedColumns: ["season_id"]
    },{
      foreignKeyName: "player_medals_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "season_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medals_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_medals_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "season_live_standings"
      referencedColumns: ["season_id"]
    },{
      foreignKeyName: "player_medals_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "seasons"
      referencedColumns: ["id"]
    }
                  ]
                },"player_medals_123_respaldo": {
                  Row: {
                    "admin_title": string | null,"created_at": string | null,"definition_id": string | null,"event_id": string | null,"icon": string | null,"id": string | null,"player_id": string | null,"rank": number | null,"season_id": string | null,"source": string | null,"tier": string | null,"title": string | null
                  }
                  Insert: {
                    "admin_title"?: string | null,"created_at"?: string | null,"definition_id"?: string | null,"event_id"?: string | null,"icon"?: string | null,"id"?: string | null,"player_id"?: string | null,"rank"?: number | null,"season_id"?: string | null,"source"?: string | null,"tier"?: string | null,"title"?: string | null
                  }
                  Update: {
                    "admin_title"?: string | null,"created_at"?: string | null,"definition_id"?: string | null,"event_id"?: string | null,"icon"?: string | null,"id"?: string | null,"player_id"?: string | null,"rank"?: number | null,"season_id"?: string | null,"source"?: string | null,"tier"?: string | null,"title"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"player_medals_127_respaldo": {
                  Row: {
                    "admin_title": string | null,"created_at": string | null,"definition_id": string | null,"event_id": string | null,"icon": string | null,"id": string | null,"player_id": string | null,"rank": number | null,"season_id": string | null,"source": string | null,"tier": string | null,"title": string | null
                  }
                  Insert: {
                    "admin_title"?: string | null,"created_at"?: string | null,"definition_id"?: string | null,"event_id"?: string | null,"icon"?: string | null,"id"?: string | null,"player_id"?: string | null,"rank"?: number | null,"season_id"?: string | null,"source"?: string | null,"tier"?: string | null,"title"?: string | null
                  }
                  Update: {
                    "admin_title"?: string | null,"created_at"?: string | null,"definition_id"?: string | null,"event_id"?: string | null,"icon"?: string | null,"id"?: string | null,"player_id"?: string | null,"rank"?: number | null,"season_id"?: string | null,"source"?: string | null,"tier"?: string | null,"title"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"player_pins": {
                  Row: {
                    "created_at": string,"id": string,"notified": boolean,"player_id": string,"team_pin_id": string
                  }
                  Insert: {
                    "created_at"?: string,"id"?: string,"notified"?: boolean,"player_id": string,"team_pin_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"notified"?: boolean,"player_id"?: string,"team_pin_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_team_pin_id_fkey"
      columns: ["team_pin_id"]
isOneToOne: false
      referencedRelation: "player_pin_list"
      referencedColumns: ["team_pin_id"]
    },{
      foreignKeyName: "player_pins_team_pin_id_fkey"
      columns: ["team_pin_id"]
isOneToOne: false
      referencedRelation: "team_pin_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_team_pin_id_fkey"
      columns: ["team_pin_id"]
isOneToOne: false
      referencedRelation: "team_pins"
      referencedColumns: ["id"]
    }
                  ]
                },"player_primary_teams": {
                  Row: {
                    "game": string,"player_id": string,"team_id": string
                  }
                  Insert: {
                    "game": string,"player_id": string,"team_id": string
                  }
                  Update: {
                    "game"?: string,"player_id"?: string,"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_primary_teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "player_primary_teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "player_primary_teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "player_primary_teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "player_primary_teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "player_primary_teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "player_primary_teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_primary_teams_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_primary_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_primary_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_primary_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"player_showcase": {
                  Row: {
                    "kind": string,"player_id": string,"position": number,"ref_id": string
                  }
                  Insert: {
                    "kind": string,"player_id": string,"position": number,"ref_id": string
                  }
                  Update: {
                    "kind"?: string,"player_id"?: string,"position"?: number,"ref_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"player_showcase_prefs": {
                  Row: {
                    "medals_mode": string,"mode": string,"player_id": string,"updated_at": string
                  }
                  Insert: {
                    "medals_mode"?: string,"mode"?: string,"player_id": string,"updated_at"?: string
                  }
                  Update: {
                    "medals_mode"?: string,"mode"?: string,"player_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_showcase_prefs_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"player_steam_accounts": {
                  Row: {
                    "linked_at": string,"linked_by": string | null,"player_id": string,"source": string,"steam_id": string
                  }
                  Insert: {
                    "linked_at"?: string,"linked_by"?: string | null,"player_id": string,"source": string,"steam_id": string
                  }
                  Update: {
                    "linked_at"?: string,"linked_by"?: string | null,"player_id"?: string,"source"?: string,"steam_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_steam_accounts_linked_by_fkey"
      columns: ["linked_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_steam_accounts_linked_by_fkey"
      columns: ["linked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_steam_accounts_linked_by_fkey"
      columns: ["linked_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_steam_accounts_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"players": {
                  Row: {
                    "achievements": string | null,"bio": string | null,"id": string,"nick": string,"photo_url": string | null,"primary_steam_changed_at": string | null,"primary_team_id": string | null,"privacy": string,"steam_added_at": string | null,"steam_id": string | null,"team_history": string | null,"user_id": string | null,"verified": string | null,"verified_at": string | null,"verified_by": string | null,"verified_note": string | null
                  }
                  Insert: {
                    "achievements"?: string | null,"bio"?: string | null,"id"?: string,"nick": string,"photo_url"?: string | null,"primary_steam_changed_at"?: string | null,"primary_team_id"?: string | null,"privacy"?: string,"steam_added_at"?: string | null,"steam_id"?: string | null,"team_history"?: string | null,"user_id"?: string | null,"verified"?: string | null,"verified_at"?: string | null,"verified_by"?: string | null,"verified_note"?: string | null
                  }
                  Update: {
                    "achievements"?: string | null,"bio"?: string | null,"id"?: string,"nick"?: string,"photo_url"?: string | null,"primary_steam_changed_at"?: string | null,"primary_team_id"?: string | null,"privacy"?: string,"steam_added_at"?: string | null,"steam_id"?: string | null,"team_history"?: string | null,"user_id"?: string | null,"verified"?: string | null,"verified_at"?: string | null,"verified_by"?: string | null,"verified_note"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "players_primary_team_id_fkey"
      columns: ["primary_team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "players_primary_team_id_fkey"
      columns: ["primary_team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "players_primary_team_id_fkey"
      columns: ["primary_team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"point_grants": {
                  Row: {
                    "amount": number,"created_at": string,"currency": string,"granted_by": string | null,"id": string,"reason": string,"redemption_id": string | null,"user_id": string
                  }
                  Insert: {
                    "amount": number,"created_at"?: string,"currency"?: string,"granted_by"?: string | null,"id"?: string,"reason": string,"redemption_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"currency"?: string,"granted_by"?: string | null,"id"?: string,"reason"?: string,"redemption_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "point_grants_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "point_grants_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "point_grants_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "point_grants_redemption_id_fkey"
      columns: ["redemption_id"]
isOneToOne: false
      referencedRelation: "code_redemptions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "point_grants_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "point_grants_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "point_grants_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"points_config": {
                  Row: {
                    "code_vip_free": boolean,"custom_avatar_price": number,"custom_bg_animated_price": number,"custom_bg_static_price": number,"custom_max_avatar": number,"custom_max_background": number,"id": number,"per_mix": number,"per_win": number,"updated_at": string,"updated_by": string | null,"vip_multiplier": number,"vip_per_mix": number,"vip_per_win": number,"weekly_count": number,"weekly_discount": number
                  }
                  Insert: {
                    "code_vip_free"?: boolean,"custom_avatar_price"?: number,"custom_bg_animated_price"?: number,"custom_bg_static_price"?: number,"custom_max_avatar"?: number,"custom_max_background"?: number,"id"?: number,"per_mix"?: number,"per_win"?: number,"updated_at"?: string,"updated_by"?: string | null,"vip_multiplier"?: number,"vip_per_mix"?: number,"vip_per_win"?: number,"weekly_count"?: number,"weekly_discount"?: number
                  }
                  Update: {
                    "code_vip_free"?: boolean,"custom_avatar_price"?: number,"custom_bg_animated_price"?: number,"custom_bg_static_price"?: number,"custom_max_avatar"?: number,"custom_max_background"?: number,"id"?: number,"per_mix"?: number,"per_win"?: number,"updated_at"?: string,"updated_by"?: string | null,"vip_multiplier"?: number,"vip_per_mix"?: number,"vip_per_win"?: number,"weekly_count"?: number,"weekly_discount"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "points_config_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "points_config_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "points_config_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_comment_reports": {
                  Row: {
                    "comment_id": string,"created_at": string,"id": string,"note": string | null,"reason": string,"reporter": string,"resolved_at": string | null,"resolved_by": string | null,"status": string
                  }
                  Insert: {
                    "comment_id": string,"created_at"?: string,"id"?: string,"note"?: string | null,"reason": string,"reporter": string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string
                  }
                  Update: {
                    "comment_id"?: string,"created_at"?: string,"id"?: string,"note"?: string | null,"reason"?: string,"reporter"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_comment_reports_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "profile_comments"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_comments": {
                  Row: {
                    "author": string,"body": string,"created_at": string,"deleted_at": string | null,"deleted_by": string | null,"id": string,"player_id": string
                  }
                  Insert: {
                    "author": string,"body": string,"created_at"?: string,"deleted_at"?: string | null,"deleted_by"?: string | null,"id"?: string,"player_id": string
                  }
                  Update: {
                    "author"?: string,"body"?: string,"created_at"?: string,"deleted_at"?: string | null,"deleted_by"?: string | null,"id"?: string,"player_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_comments_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"profile_details": {
                  Row: {
                    "avatar_url": string | null,"country": string | null,"cover_url": string | null,"discord": string | null,"faceit": string | null,"game_role": string | null,"joined_at": string | null,"last_seen": string | null,"real_name": string | null,"steam": string | null,"updated_at": string,"user_id": string
                  }
                  Insert: {
                    "avatar_url"?: string | null,"country"?: string | null,"cover_url"?: string | null,"discord"?: string | null,"faceit"?: string | null,"game_role"?: string | null,"joined_at"?: string | null,"last_seen"?: string | null,"real_name"?: string | null,"steam"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "avatar_url"?: string | null,"country"?: string | null,"cover_url"?: string | null,"discord"?: string | null,"faceit"?: string | null,"game_role"?: string | null,"joined_at"?: string | null,"last_seen"?: string | null,"real_name"?: string | null,"steam"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profile_media_reports": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"note": string | null,"poster_url": string | null,"reason": string,"reporter": string,"resolved_at": string | null,"resolved_by": string | null,"status": string,"target": string,"url": string
                  }
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"note"?: string | null,"poster_url"?: string | null,"reason": string,"reporter": string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string,"target": string,"url": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"note"?: string | null,"poster_url"?: string | null,"reason"?: string,"reporter"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string,"target"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_media_reports_target_fkey"
      columns: ["target"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_media_reports_target_fkey"
      columns: ["target"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_media_reports_target_fkey"
      columns: ["target"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_visits": {
                  Row: {
                    "day": string,"hidden": boolean,"player_id": string,"visited_at": string,"visitor": string
                  }
                  Insert: {
                    "day": string,"hidden"?: boolean,"player_id": string,"visited_at"?: string,"visitor": string
                  }
                  Update: {
                    "day"?: string,"hidden"?: boolean,"player_id"?: string,"visited_at"?: string,"visitor"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_visits_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"profile_votes": {
                  Row: {
                    "player_id": string,"value": number,"voted_at": string,"voter": string
                  }
                  Insert: {
                    "player_id": string,"value": number,"voted_at"?: string,"voter": string
                  }
                  Update: {
                    "player_id"?: string,"value"?: number,"voted_at"?: string,"voter"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "profile_votes_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "id": string,"password_changed_at": string | null,"role": string,"tag": string | null,"tag_changed_at": string | null,"updated_at": string | null
                  }
                  Insert: {
                    "id": string,"password_changed_at"?: string | null,"role"?: string,"tag"?: string | null,"tag_changed_at"?: string | null,"updated_at"?: string | null
                  }
                  Update: {
                    "id"?: string,"password_changed_at"?: string | null,"role"?: string,"tag"?: string | null,"tag_changed_at"?: string | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"ranking_config": {
                  Row: {
                    "id": number,"updated_at": string,"updated_by": string | null,"win_official": number,"win_pcw": number
                  }
                  Insert: {
                    "id"?: number,"updated_at"?: string,"updated_by"?: string | null,"win_official"?: number,"win_pcw"?: number
                  }
                  Update: {
                    "id"?: number,"updated_at"?: string,"updated_by"?: string | null,"win_official"?: number,"win_pcw"?: number
                  }
                  Relationships: [
                    
                  ]
                },"redeem_attempts": {
                  Row: {
                    "at": string,"id": number,"ip": unknown,"typed": string | null,"user_id": string
                  }
                  Insert: {
                    "at"?: string,"id"?: never,"ip"?: unknown,"typed"?: string | null,"user_id": string
                  }
                  Update: {
                    "at"?: string,"id"?: never,"ip"?: unknown,"typed"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "redeem_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redeem_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redeem_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"redeem_codes": {
                  Row: {
                    "amount": number | null,"batch_id": string,"code": string,"created_at": string,"created_by": string | null,"custom": boolean,"display": string,"duration_days": number | null,"expires_at": string | null,"for_user": string | null,"id": string,"item_id": string | null,"label": string | null,"max_uses": number,"note": string | null,"revoke_reason": string | null,"revoked_at": string | null,"revoked_by": string | null,"reward": string,"starts_at": string,"uses": number,"code_state": string | null
                  }
                  Insert: {
                    "amount"?: number | null,"batch_id": string,"code": string,"created_at"?: string,"created_by"?: string | null,"custom"?: boolean,"display": string,"duration_days"?: number | null,"expires_at"?: string | null,"for_user"?: string | null,"id"?: string,"item_id"?: string | null,"label"?: string | null,"max_uses": number,"note"?: string | null,"revoke_reason"?: string | null,"revoked_at"?: string | null,"revoked_by"?: string | null,"reward": string,"starts_at"?: string,"uses"?: number
                  }
                  Update: {
                    "amount"?: number | null,"batch_id"?: string,"code"?: string,"created_at"?: string,"created_by"?: string | null,"custom"?: boolean,"display"?: string,"duration_days"?: number | null,"expires_at"?: string | null,"for_user"?: string | null,"id"?: string,"item_id"?: string | null,"label"?: string | null,"max_uses"?: number,"note"?: string | null,"revoke_reason"?: string | null,"revoked_at"?: string | null,"revoked_by"?: string | null,"reward"?: string,"starts_at"?: string,"uses"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "redeem_codes_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redeem_codes_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redeem_codes_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redeem_codes_for_user_fkey"
      columns: ["for_user"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redeem_codes_for_user_fkey"
      columns: ["for_user"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redeem_codes_for_user_fkey"
      columns: ["for_user"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redeem_codes_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redeem_codes_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redeem_codes_revoked_by_fkey"
      columns: ["revoked_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redeem_codes_revoked_by_fkey"
      columns: ["revoked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redeem_codes_revoked_by_fkey"
      columns: ["revoked_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"render_workers": {
                  Row: {
                    "active": boolean,"created_at": string,"id": string,"last_seen_at": string | null,"name": string,"token_hash": string
                  }
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"last_seen_at"?: string | null,"name": string,"token_hash": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"last_seen_at"?: string | null,"name"?: string,"token_hash"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo100_funciones": {
                  Row: {
                    "def": string,"extra": Json | null,"nombre": string
                  }
                  Insert: {
                    "def": string,"extra"?: Json | null,"nombre": string
                  }
                  Update: {
                    "def"?: string,"extra"?: Json | null,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo104_funciones": {
                  Row: {
                    "def": string,"nombre": string
                  }
                  Insert: {
                    "def": string,"nombre": string
                  }
                  Update: {
                    "def"?: string,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo119_funciones": {
                  Row: {
                    "def": string,"nombre": string
                  }
                  Insert: {
                    "def": string,"nombre": string
                  }
                  Update: {
                    "def"?: string,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo178_funciones": {
                  Row: {
                    "acl": (unknown)[] | null,"def": string,"nombre": string
                  }
                  Insert: {
                    "acl"?: (unknown)[] | null,"def": string,"nombre": string
                  }
                  Update: {
                    "acl"?: (unknown)[] | null,"def"?: string,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo179_funciones": {
                  Row: {
                    "acl": (unknown)[] | null,"def": string,"nombre": string
                  }
                  Insert: {
                    "acl"?: (unknown)[] | null,"def": string,"nombre": string
                  }
                  Update: {
                    "acl"?: (unknown)[] | null,"def"?: string,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo180_funciones": {
                  Row: {
                    "acl": (unknown)[] | null,"comentario": string | null,"def": string,"nombre": string,"opciones": (string)[] | null,"orden": number | null
                  }
                  Insert: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def": string,"nombre": string,"opciones"?: (string)[] | null,"orden"?: number | null
                  }
                  Update: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def"?: string,"nombre"?: string,"opciones"?: (string)[] | null,"orden"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"replanteo181_funciones": {
                  Row: {
                    "acl": (unknown)[] | null,"def": string,"nombre": string
                  }
                  Insert: {
                    "acl"?: (unknown)[] | null,"def": string,"nombre": string
                  }
                  Update: {
                    "acl"?: (unknown)[] | null,"def"?: string,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo182_funciones": {
                  Row: {
                    "acl": (unknown)[] | null,"def": string,"nombre": string
                  }
                  Insert: {
                    "acl"?: (unknown)[] | null,"def": string,"nombre": string
                  }
                  Update: {
                    "acl"?: (unknown)[] | null,"def"?: string,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo183_respaldo": {
                  Row: {
                    "acl": (unknown)[] | null,"comentario": string | null,"def": string,"firma": string,"nueva": string | null,"opciones": (string)[] | null,"orden": number,"tipo": string
                  }
                  Insert: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def": string,"firma": string,"nueva"?: string | null,"opciones"?: (string)[] | null,"orden"?: never,"tipo": string
                  }
                  Update: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def"?: string,"firma"?: string,"nueva"?: string | null,"opciones"?: (string)[] | null,"orden"?: never,"tipo"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo184_respaldo": {
                  Row: {
                    "acl": (unknown)[] | null,"comentario": string | null,"def": string,"firma": string,"nueva": string | null,"opciones": (string)[] | null,"orden": number,"tipo": string
                  }
                  Insert: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def": string,"firma": string,"nueva"?: string | null,"opciones"?: (string)[] | null,"orden"?: never,"tipo": string
                  }
                  Update: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def"?: string,"firma"?: string,"nueva"?: string | null,"opciones"?: (string)[] | null,"orden"?: never,"tipo"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo185_mapas": {
                  Row: {
                    "active": boolean | null,"image_url": string | null,"mixes": boolean | null,"name": string | null,"position": number | null,"versions": (string)[] | null,"veto_default": boolean | null
                  }
                  Insert: {
                    "active"?: boolean | null,"image_url"?: string | null,"mixes"?: boolean | null,"name"?: string | null,"position"?: number | null,"versions"?: (string)[] | null,"veto_default"?: boolean | null
                  }
                  Update: {
                    "active"?: boolean | null,"image_url"?: string | null,"mixes"?: boolean | null,"name"?: string | null,"position"?: number | null,"versions"?: (string)[] | null,"veto_default"?: boolean | null
                  }
                  Relationships: [
                    
                  ]
                },"replanteo185_respaldo": {
                  Row: {
                    "acl": (unknown)[] | null,"comentario": string | null,"def": string,"firma": string,"nueva": string | null,"opciones": (string)[] | null,"orden": number,"tipo": string
                  }
                  Insert: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def": string,"firma": string,"nueva"?: string | null,"opciones"?: (string)[] | null,"orden"?: never,"tipo": string
                  }
                  Update: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def"?: string,"firma"?: string,"nueva"?: string | null,"opciones"?: (string)[] | null,"orden"?: never,"tipo"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo186_respaldo": {
                  Row: {
                    "acl": (unknown)[] | null,"comentario": string | null,"def": string,"firma": string,"nueva": string | null,"opciones": (string)[] | null,"orden": number,"tipo": string
                  }
                  Insert: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def": string,"firma": string,"nueva"?: string | null,"opciones"?: (string)[] | null,"orden"?: never,"tipo": string
                  }
                  Update: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def"?: string,"firma"?: string,"nueva"?: string | null,"opciones"?: (string)[] | null,"orden"?: never,"tipo"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo189_respaldo": {
                  Row: {
                    "acl": (unknown)[] | null,"comentario": string | null,"def": string,"firma": string,"orden": number
                  }
                  Insert: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def": string,"firma": string,"orden"?: never
                  }
                  Update: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def"?: string,"firma"?: string,"orden"?: never
                  }
                  Relationships: [
                    
                  ]
                },"replanteo190_respaldo": {
                  Row: {
                    "acl": (unknown)[] | null,"comentario": string | null,"def": string,"firma": string,"orden": number,"tipo": string
                  }
                  Insert: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def": string,"firma": string,"orden"?: never,"tipo"?: string
                  }
                  Update: {
                    "acl"?: (unknown)[] | null,"comentario"?: string | null,"def"?: string,"firma"?: string,"orden"?: never,"tipo"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo191_respaldo": {
                  Row: {
                    "def": string,"firma": string,"orden": number
                  }
                  Insert: {
                    "def": string,"firma": string,"orden"?: never
                  }
                  Update: {
                    "def"?: string,"firma"?: string,"orden"?: never
                  }
                  Relationships: [
                    
                  ]
                },"replanteo192_respaldo": {
                  Row: {
                    "def": string,"firma": string,"orden": number
                  }
                  Insert: {
                    "def": string,"firma": string,"orden"?: never
                  }
                  Update: {
                    "def"?: string,"firma"?: string,"orden"?: never
                  }
                  Relationships: [
                    
                  ]
                },"replanteo193_respaldo": {
                  Row: {
                    "def": string,"firma": string,"orden": number
                  }
                  Insert: {
                    "def": string,"firma": string,"orden"?: never
                  }
                  Update: {
                    "def"?: string,"firma"?: string,"orden"?: never
                  }
                  Relationships: [
                    
                  ]
                },"replanteo71_fotos_ficha": {
                  Row: {
                    "photo_url": string,"player_id": string,"saved_at": string
                  }
                  Insert: {
                    "photo_url": string,"player_id": string,"saved_at"?: string
                  }
                  Update: {
                    "photo_url"?: string,"player_id"?: string,"saved_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo85_marcas": {
                  Row: {
                    "created_at": string,"player_id": string,"user_id": string
                  }
                  Insert: {
                    "created_at": string,"player_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"player_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replanteo92_funciones": {
                  Row: {
                    "def": string | null,"exec_roles": (unknown)[] | null,"fn": string | null
                  }
                  Insert: {
                    "def"?: string | null,"exec_roles"?: (unknown)[] | null,"fn"?: string | null
                  }
                  Update: {
                    "def"?: string | null,"exec_roles"?: (unknown)[] | null,"fn"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"replanteo94_funciones": {
                  Row: {
                    "def": string | null,"fn": string | null
                  }
                  Insert: {
                    "def"?: string | null,"fn"?: string | null
                  }
                  Update: {
                    "def"?: string | null,"fn"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"saved_searches": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"name": string,"query": NonNullable<Json>,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"name": string,"query": NonNullable<Json>,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"name"?: string,"query"?: NonNullable<Json>,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"season_config": {
                  Row: {
                    "duration_days": number,"id": number,"min_matches": number,"reset_all": boolean,"reset_floor": number,"reset_pct": number,"tiers": NonNullable<Json>,"top_n": number,"updated_at": string,"updated_by": string | null
                  }
                  Insert: {
                    "duration_days"?: number,"id"?: number,"min_matches"?: number,"reset_all"?: boolean,"reset_floor"?: number,"reset_pct"?: number,"tiers"?: NonNullable<Json>,"top_n"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "duration_days"?: number,"id"?: number,"min_matches"?: number,"reset_all"?: boolean,"reset_floor"?: number,"reset_pct"?: number,"tiers"?: NonNullable<Json>,"top_n"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"season_recaps": {
                  Row: {
                    "created_at": string,"data": NonNullable<Json>,"game": string,"player_id": string,"season_id": string
                  }
                  Insert: {
                    "created_at"?: string,"data": NonNullable<Json>,"game"?: string,"player_id": string,"season_id": string
                  }
                  Update: {
                    "created_at"?: string,"data"?: NonNullable<Json>,"game"?: string,"player_id"?: string,"season_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "season_recaps_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "season_recaps_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_recaps_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_recaps_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_recaps_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_recaps_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_recaps_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_recaps_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_recaps_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "player_season_list"
      referencedColumns: ["season_id"]
    },{
      foreignKeyName: "season_recaps_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "season_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_recaps_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_recaps_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "season_live_standings"
      referencedColumns: ["season_id"]
    },{
      foreignKeyName: "season_recaps_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "seasons"
      referencedColumns: ["id"]
    }
                  ]
                },"season_standings": {
                  Row: {
                    "eligible": boolean,"elo": number,"elo_after": number,"game": string,"icon": string | null,"kd": number | null,"losses": number,"matches": number,"peak_elo": number,"player_id": string,"rank": number | null,"rating": number | null,"season_id": string,"tier": string | null,"wins": number
                  }
                  Insert: {
                    "eligible": boolean,"elo": number,"elo_after": number,"game"?: string,"icon"?: string | null,"kd"?: number | null,"losses": number,"matches": number,"peak_elo": number,"player_id": string,"rank"?: number | null,"rating"?: number | null,"season_id": string,"tier"?: string | null,"wins": number
                  }
                  Update: {
                    "eligible"?: boolean,"elo"?: number,"elo_after"?: number,"game"?: string,"icon"?: string | null,"kd"?: number | null,"losses"?: number,"matches"?: number,"peak_elo"?: number,"player_id"?: string,"rank"?: number | null,"rating"?: number | null,"season_id"?: string,"tier"?: string | null,"wins"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "player_season_list"
      referencedColumns: ["season_id"]
    },{
      foreignKeyName: "season_standings_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "season_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "season_live_standings"
      referencedColumns: ["season_id"]
    },{
      foreignKeyName: "season_standings_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "seasons"
      referencedColumns: ["id"]
    }
                  ]
                },"season_summaries": {
                  Row: {
                    "created_at": string,"data": NonNullable<Json>,"game": string,"season_id": string
                  }
                  Insert: {
                    "created_at"?: string,"data": NonNullable<Json>,"game"?: string,"season_id": string
                  }
                  Update: {
                    "created_at"?: string,"data"?: NonNullable<Json>,"game"?: string,"season_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "season_summaries_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "season_summaries_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_summaries_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_summaries_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_summaries_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_summaries_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_summaries_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_summaries_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "player_season_list"
      referencedColumns: ["season_id"]
    },{
      foreignKeyName: "season_summaries_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "season_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_summaries_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_summaries_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "season_live_standings"
      referencedColumns: ["season_id"]
    },{
      foreignKeyName: "season_summaries_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "seasons"
      referencedColumns: ["id"]
    }
                  ]
                },"seasons": {
                  Row: {
                    "closed_at": string | null,"closed_by": string | null,"created_at": string,"created_by": string | null,"ends_at": string,"id": string,"min_matches": number,"name": string,"number": number,"reset_all": boolean,"reset_floor": number,"reset_pct": number,"starts_at": string,"status": string,"tiers": NonNullable<Json>,"top_n": number
                  }
                  Insert: {
                    "closed_at"?: string | null,"closed_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"ends_at": string,"id"?: string,"min_matches": number,"name": string,"number": number,"reset_all"?: boolean,"reset_floor": number,"reset_pct": number,"starts_at"?: string,"status"?: string,"tiers": NonNullable<Json>,"top_n": number
                  }
                  Update: {
                    "closed_at"?: string | null,"closed_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string,"id"?: string,"min_matches"?: number,"name"?: string,"number"?: number,"reset_all"?: boolean,"reset_floor"?: number,"reset_pct"?: number,"starts_at"?: string,"status"?: string,"tiers"?: NonNullable<Json>,"top_n"?: number
                  }
                  Relationships: [
                    
                  ]
                },"shop_deals": {
                  Row: {
                    "ends_at": string,"item_id": string,"pct": number,"starts_at": string
                  }
                  Insert: {
                    "ends_at": string,"item_id": string,"pct": number,"starts_at": string
                  }
                  Update: {
                    "ends_at"?: string,"item_id"?: string,"pct"?: number,"starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shop_deals_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shop_deals_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    }
                  ]
                },"shop_items": {
                  Row: {
                    "active": boolean,"animated": boolean,"collection": string,"created_at": string,"css_class": string | null,"def_index": number | null,"description": string | null,"file": string | null,"game": string | null,"id": string,"kind": string,"name": string,"paint_kit": number | null,"price": number | null,"rarity": string | null,"rarity_rank": number | null,"sort": number,"sticker_kit": number | null,"vip_only": boolean,"vip_points_price": number | null,"vip_price": number | null,"vip_reward": boolean,"weapon": string | null
                  }
                  Insert: {
                    "active"?: boolean,"animated"?: boolean,"collection"?: string,"created_at"?: string,"css_class"?: string | null,"def_index"?: number | null,"description"?: string | null,"file"?: string | null,"game"?: string | null,"id": string,"kind": string,"name": string,"paint_kit"?: number | null,"price"?: number | null,"rarity"?: string | null,"rarity_rank"?: never,"sort"?: number,"sticker_kit"?: number | null,"vip_only"?: boolean,"vip_points_price"?: number | null,"vip_price"?: number | null,"vip_reward"?: boolean,"weapon"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"animated"?: boolean,"collection"?: string,"created_at"?: string,"css_class"?: string | null,"def_index"?: number | null,"description"?: string | null,"file"?: string | null,"game"?: string | null,"id"?: string,"kind"?: string,"name"?: string,"paint_kit"?: number | null,"price"?: number | null,"rarity"?: string | null,"rarity_rank"?: never,"sort"?: number,"sticker_kit"?: number | null,"vip_only"?: boolean,"vip_points_price"?: number | null,"vip_price"?: number | null,"vip_reward"?: boolean,"weapon"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"site_config": {
                  Row: {
                    "auth_image_url": string | null,"ban_limits_updated_at": string | null,"ban_limits_updated_by": string | null,"id": number,"support_ban_max_count": number,"support_ban_max_minutes": number,"support_ban_window_days": number
                  }
                  Insert: {
                    "auth_image_url"?: string | null,"ban_limits_updated_at"?: string | null,"ban_limits_updated_by"?: string | null,"id"?: number,"support_ban_max_count"?: number,"support_ban_max_minutes"?: number,"support_ban_window_days"?: number
                  }
                  Update: {
                    "auth_image_url"?: string | null,"ban_limits_updated_at"?: string | null,"ban_limits_updated_by"?: string | null,"id"?: number,"support_ban_max_count"?: number,"support_ban_max_minutes"?: number,"support_ban_window_days"?: number
                  }
                  Relationships: [
                    
                  ]
                },"steam_account_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"at": string,"id": number,"new_steam_id": string | null,"old_steam_id": string | null,"player_id": string | null,"reason": string | null,"source": string
                  }
                  Insert: {
                    "action": string,"actor_id"?: string | null,"at"?: string,"id"?: never,"new_steam_id"?: string | null,"old_steam_id"?: string | null,"player_id"?: string | null,"reason"?: string | null,"source": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"at"?: string,"id"?: never,"new_steam_id"?: string | null,"old_steam_id"?: string | null,"player_id"?: string | null,"reason"?: string | null,"source"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "steam_account_log_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_account_log_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_account_log_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_account_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"steam_link_states": {
                  Row: {
                    "expires_at": string,"state_hash": string,"user_id": string
                  }
                  Insert: {
                    "expires_at"?: string,"state_hash": string,"user_id": string
                  }
                  Update: {
                    "expires_at"?: string,"state_hash"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "steam_link_states_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_link_states_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_link_states_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"steam_requests": {
                  Row: {
                    "created_at": string,"id": number,"kind": string,"nick": string | null,"note": string | null,"player_id": string,"reason": string | null,"resolved_at": string | null,"resolved_by": string | null,"server_id": string | null,"status": string,"steam_id": string,"user_id": string | null
                  }
                  Insert: {
                    "created_at"?: string,"id"?: never,"kind"?: string,"nick"?: string | null,"note"?: string | null,"player_id": string,"reason"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"server_id"?: string | null,"status"?: string,"steam_id": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"kind"?: string,"nick"?: string | null,"note"?: string | null,"player_id"?: string,"reason"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"server_id"?: string | null,"status"?: string,"steam_id"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"support_actions": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"id": number,"reason": string | null,"target": NonNullable<Json>
                  }
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"id"?: never,"reason"?: string | null,"target"?: NonNullable<Json>
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"id"?: never,"reason"?: string | null,"target"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "support_actions_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_actions_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_actions_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"team_audit": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_role": string,"at": string,"data": NonNullable<Json>,"id": number,"reason": string | null,"team_id": string
                  }
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_role": string,"at"?: string,"data"?: NonNullable<Json>,"id"?: never,"reason"?: string | null,"team_id": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_role"?: string,"at"?: string,"data"?: NonNullable<Json>,"id"?: never,"reason"?: string | null,"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_audit_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_audit_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_audit_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"team_config": {
                  Row: {
                    "id": number,"max_led": number,"max_members": number,"rename_days": number,"updated_at": string
                  }
                  Insert: {
                    "id"?: number,"max_led"?: number,"max_members"?: number,"rename_days"?: number,"updated_at"?: string
                  }
                  Update: {
                    "id"?: number,"max_led"?: number,"max_members"?: number,"rename_days"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"team_invites": {
                  Row: {
                    "created_at": string,"created_by": string | null,"expires_at": string,"id": string,"kind": string,"message": string | null,"player_id": string,"resolved_at": string | null,"resolved_by": string | null,"role": string,"status": string,"team_id": string
                  }
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string,"id"?: string,"kind": string,"message"?: string | null,"player_id": string,"resolved_at"?: string | null,"resolved_by"?: string | null,"role"?: string,"status"?: string,"team_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string,"id"?: string,"kind"?: string,"message"?: string | null,"player_id"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"role"?: string,"status"?: string,"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_invites_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_invites_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invites_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_invites_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"team_members": {
                  Row: {
                    "created_at": string,"id": string,"joined_at": string | null,"left_at": string | null,"player_id": string,"role": string,"team_id": string
                  }
                  Insert: {
                    "created_at"?: string,"id"?: string,"joined_at"?: string | null,"left_at"?: string | null,"player_id": string,"role"?: string,"team_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"joined_at"?: string | null,"left_at"?: string | null,"player_id"?: string,"role"?: string,"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_members_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_members_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_members_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_members_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"team_name_reports": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"note": string | null,"reason": string,"reporter": string,"resolved_at": string | null,"resolved_by": string | null,"status": string,"team_id": string
                  }
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"note"?: string | null,"reason": string,"reporter": string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string,"team_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"note"?: string | null,"reason"?: string,"reporter"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string,"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_name_reports_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_name_reports_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_name_reports_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"team_pins": {
                  Row: {
                    "awarded_at": string,"event_id": string,"id": string,"place": number,"team_id": string,"tier": string,"year": number
                  }
                  Insert: {
                    "awarded_at"?: string,"event_id": string,"id"?: string,"place": number,"team_id": string,"tier": string,"year": number
                  }
                  Update: {
                    "awarded_at"?: string,"event_id"?: string,"id"?: string,"place"?: number,"team_id"?: string,"tier"?: string,"year"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_pins_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_pins_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_pins_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_pins_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_pins_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"team_requests": {
                  Row: {
                    "created_at": string | null,"logo_url": string | null,"name": string,"reject_reason": string | null,"status": string,"tag": string | null,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string | null,"logo_url"?: string | null,"name": string,"reject_reason"?: string | null,"status"?: string,"tag"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string | null,"logo_url"?: string | null,"name"?: string,"reject_reason"?: string | null,"status"?: string,"tag"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"teams": {
                  Row: {
                    "captain_id": string | null,"dissolved_at": string | null,"dissolved_by": string | null,"draft_event_id": string | null,"founded_at": string | null,"game": string,"guests": (string)[],"id": string,"kind": string,"logo_url": string | null,"looking_for": (string)[],"name": string,"name_changed_at": string | null,"owner_id": string | null,"parent_team_id": string | null,"tag": string | null
                  }
                  Insert: {
                    "captain_id"?: string | null,"dissolved_at"?: string | null,"dissolved_by"?: string | null,"draft_event_id"?: string | null,"founded_at"?: string | null,"game"?: string,"guests"?: (string)[],"id"?: string,"kind"?: string,"logo_url"?: string | null,"looking_for"?: (string)[],"name": string,"name_changed_at"?: string | null,"owner_id"?: string | null,"parent_team_id"?: string | null,"tag"?: string | null
                  }
                  Update: {
                    "captain_id"?: string | null,"dissolved_at"?: string | null,"dissolved_by"?: string | null,"draft_event_id"?: string | null,"founded_at"?: string | null,"game"?: string,"guests"?: (string)[],"id"?: string,"kind"?: string,"logo_url"?: string | null,"looking_for"?: (string)[],"name"?: string,"name_changed_at"?: string | null,"owner_id"?: string | null,"parent_team_id"?: string | null,"tag"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "teams_draft_event_id_fkey"
      columns: ["draft_event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_draft_event_id_fkey"
      columns: ["draft_event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_parent_team_id_fkey"
      columns: ["parent_team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_parent_team_id_fkey"
      columns: ["parent_team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_parent_team_id_fkey"
      columns: ["parent_team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"tierlist_comments": {
                  Row: {
                    "author": string,"body": string,"created_at": string,"deleted_at": string | null,"deleted_by": string | null,"id": string,"parent_id": string | null,"tierlist_id": string
                  }
                  Insert: {
                    "author": string,"body": string,"created_at"?: string,"deleted_at"?: string | null,"deleted_by"?: string | null,"id"?: string,"parent_id"?: string | null,"tierlist_id": string
                  }
                  Update: {
                    "author"?: string,"body"?: string,"created_at"?: string,"deleted_at"?: string | null,"deleted_by"?: string | null,"id"?: string,"parent_id"?: string | null,"tierlist_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tierlist_comments_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "tierlist_comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_comments_tierlist_id_fkey"
      columns: ["tierlist_id"]
isOneToOne: false
      referencedRelation: "tierlists"
      referencedColumns: ["id"]
    }
                  ]
                },"tierlist_items": {
                  Row: {
                    "external_name": string | null,"id": string,"position": number,"ref_player": string | null,"ref_team": string | null,"tier_id": string | null,"tierlist_id": string,"tierlist_item_json": Json | null
                  }
                  Insert: {
                    "external_name"?: string | null,"id"?: string,"position": number,"ref_player"?: string | null,"ref_team"?: string | null,"tier_id"?: string | null,"tierlist_id": string
                  }
                  Update: {
                    "external_name"?: string | null,"id"?: string,"position"?: number,"ref_player"?: string | null,"ref_team"?: string | null,"tier_id"?: string | null,"tierlist_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_items_ref_player_fkey"
      columns: ["ref_player"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_items_ref_team_fkey"
      columns: ["ref_team"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_items_ref_team_fkey"
      columns: ["ref_team"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_items_ref_team_fkey"
      columns: ["ref_team"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_items_tier_id_fkey"
      columns: ["tier_id"]
isOneToOne: false
      referencedRelation: "tierlist_tiers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_items_tierlist_id_fkey"
      columns: ["tierlist_id"]
isOneToOne: false
      referencedRelation: "tierlists"
      referencedColumns: ["id"]
    }
                  ]
                },"tierlist_likes": {
                  Row: {
                    "created_at": string,"tierlist_id": string,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string,"tierlist_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"tierlist_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tierlist_likes_tierlist_id_fkey"
      columns: ["tierlist_id"]
isOneToOne: false
      referencedRelation: "tierlists"
      referencedColumns: ["id"]
    }
                  ]
                },"tierlist_reports": {
                  Row: {
                    "author": string | null,"comment_id": string | null,"created_at": string,"id": string,"note": string | null,"reason": string,"reporter": string,"resolved_at": string | null,"resolved_by": string | null,"snapshot": string,"status": string,"target": string,"tierlist_id": string | null
                  }
                  Insert: {
                    "author"?: string | null,"comment_id"?: string | null,"created_at"?: string,"id"?: string,"note"?: string | null,"reason": string,"reporter": string,"resolved_at"?: string | null,"resolved_by"?: string | null,"snapshot": string,"status"?: string,"target": string,"tierlist_id"?: string | null
                  }
                  Update: {
                    "author"?: string | null,"comment_id"?: string | null,"created_at"?: string,"id"?: string,"note"?: string | null,"reason"?: string,"reporter"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"snapshot"?: string,"status"?: string,"target"?: string,"tierlist_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_reports_author_fkey"
      columns: ["author"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlist_reports_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "tierlist_comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlist_reports_tierlist_id_fkey"
      columns: ["tierlist_id"]
isOneToOne: false
      referencedRelation: "tierlists"
      referencedColumns: ["id"]
    }
                  ]
                },"tierlist_tiers": {
                  Row: {
                    "id": string,"label": string,"position": number,"tierlist_id": string
                  }
                  Insert: {
                    "id"?: string,"label": string,"position": number,"tierlist_id": string
                  }
                  Update: {
                    "id"?: string,"label"?: string,"position"?: number,"tierlist_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tierlist_tiers_tierlist_id_fkey"
      columns: ["tierlist_id"]
isOneToOne: false
      referencedRelation: "tierlists"
      referencedColumns: ["id"]
    }
                  ]
                },"tierlists": {
                  Row: {
                    "comments_open": boolean,"copied_from": string | null,"created_at": string,"featured": boolean,"game": string,"id": string,"kind": string,"name": string,"owner": string,"player_id": string,"updated_at": string
                  }
                  Insert: {
                    "comments_open"?: boolean,"copied_from"?: string | null,"created_at"?: string,"featured"?: boolean,"game"?: string,"id"?: string,"kind": string,"name": string,"owner": string,"player_id": string,"updated_at"?: string
                  }
                  Update: {
                    "comments_open"?: boolean,"copied_from"?: string | null,"created_at"?: string,"featured"?: boolean,"game"?: string,"id"?: string,"kind"?: string,"name"?: string,"owner"?: string,"player_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tierlists_copied_from_fkey"
      columns: ["copied_from"]
isOneToOne: false
      referencedRelation: "tierlists"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlists_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "tierlists_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "tierlists_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "tierlists_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "tierlists_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "tierlists_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "tierlists_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tierlists_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"tournament_registration_players": {
                  Row: {
                    "event_id": string,"player_id": string,"role": string,"team_id": string
                  }
                  Insert: {
                    "event_id": string,"player_id": string,"role"?: string,"team_id": string
                  }
                  Update: {
                    "event_id"?: string,"player_id"?: string,"role"?: string,"team_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tournament_registration_players_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"tournament_registrations": {
                  Row: {
                    "created_at": string,"event_id": string | null,"guest_names": (string)[],"id": string,"start_stage": number,"team_id": string | null
                  }
                  Insert: {
                    "created_at"?: string,"event_id"?: string | null,"guest_names"?: (string)[],"id"?: string,"start_stage"?: number,"team_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"event_id"?: string | null,"guest_names"?: (string)[],"id"?: string,"start_stage"?: number,"team_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tournament_registrations_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registrations_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registrations_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registrations_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registrations_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"user_cosmetics": {
                  Row: {
                    "avatar": string | null,"avatar_custom": string | null,"background": string | null,"background_custom": string | null,"frame": string | null,"name": string | null,"stickers": (string)[],"theme": string | null,"updated_at": string,"user_id": string
                  }
                  Insert: {
                    "avatar"?: string | null,"avatar_custom"?: string | null,"background"?: string | null,"background_custom"?: string | null,"frame"?: string | null,"name"?: string | null,"stickers"?: (string)[],"theme"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "avatar"?: string | null,"avatar_custom"?: string | null,"background"?: string | null,"background_custom"?: string | null,"frame"?: string | null,"name"?: string | null,"stickers"?: (string)[],"theme"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_cosmetics_avatar_custom_fkey"
      columns: ["avatar_custom"]
isOneToOne: false
      referencedRelation: "custom_cosmetics"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_avatar_fkey"
      columns: ["avatar"]
isOneToOne: false
      referencedRelation: "shop_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_avatar_fkey"
      columns: ["avatar"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_background_custom_fkey"
      columns: ["background_custom"]
isOneToOne: false
      referencedRelation: "custom_cosmetics"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_background_fkey"
      columns: ["background"]
isOneToOne: false
      referencedRelation: "shop_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_background_fkey"
      columns: ["background"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_frame_fkey"
      columns: ["frame"]
isOneToOne: false
      referencedRelation: "shop_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_frame_fkey"
      columns: ["frame"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_name_fkey"
      columns: ["name"]
isOneToOne: false
      referencedRelation: "shop_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_name_fkey"
      columns: ["name"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_theme_fkey"
      columns: ["theme"]
isOneToOne: false
      referencedRelation: "shop_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_theme_fkey"
      columns: ["theme"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_items": {
                  Row: {
                    "acquired_at": string,"currency": string,"expires_at": string | null,"granted_by": string | null,"item_id": string,"note": string | null,"price_paid": number | null,"source": string,"user_id": string
                  }
                  Insert: {
                    "acquired_at"?: string,"currency"?: string,"expires_at"?: string | null,"granted_by"?: string | null,"item_id": string,"note"?: string | null,"price_paid"?: number | null,"source": string,"user_id": string
                  }
                  Update: {
                    "acquired_at"?: string,"currency"?: string,"expires_at"?: string | null,"granted_by"?: string | null,"item_id"?: string,"note"?: string | null,"price_paid"?: number | null,"source"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_items_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_items_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_items_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_items_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_catalog"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_items_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "shop_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_items_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_items_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_items_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_preferences": {
                  Row: {
                    "preferences": NonNullable<Json>,"updated_at": string,"user_id": string
                  }
                  Insert: {
                    "preferences"?: NonNullable<Json>,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "preferences"?: NonNullable<Json>,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"vip_memberships": {
                  Row: {
                    "created_at": string,"ends_at": string | null,"granted_by": string | null,"id": string,"note": string | null,"revoke_reason": string | null,"revoked_at": string | null,"revoked_by": string | null,"source": string,"starts_at": string,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string,"ends_at"?: string | null,"granted_by"?: string | null,"id"?: string,"note"?: string | null,"revoke_reason"?: string | null,"revoked_at"?: string | null,"revoked_by"?: string | null,"source": string,"starts_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"ends_at"?: string | null,"granted_by"?: string | null,"id"?: string,"note"?: string | null,"revoke_reason"?: string | null,"revoked_at"?: string | null,"revoked_by"?: string | null,"source"?: string,"starts_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vip_memberships_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vip_memberships_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vip_memberships_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vip_memberships_revoked_by_fkey"
      columns: ["revoked_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vip_memberships_revoked_by_fkey"
      columns: ["revoked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vip_memberships_revoked_by_fkey"
      columns: ["revoked_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vip_memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vip_memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vip_memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"vpn_block_log": {
                  Row: {
                    "action": string,"category": string,"created_at": string,"id": number,"ip": unknown,"source": string,"user_id": string | null
                  }
                  Insert: {
                    "action": string,"category": string,"created_at"?: string,"id"?: never,"ip": unknown,"source": string,"user_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"category"?: string,"created_at"?: string,"id"?: never,"ip"?: unknown,"source"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"vpn_config": {
                  Row: {
                    "block_relays": boolean,"id": number,"mode": string,"updated_at": string,"updated_by": string | null
                  }
                  Insert: {
                    "block_relays"?: boolean,"id"?: number,"mode"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "block_relays"?: boolean,"id"?: number,"mode"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"vpn_exceptions": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"note": string | null,"player_id": string | null,"user_id": string | null
                  }
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"note"?: string | null,"player_id"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"note"?: string | null,"player_id"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "vpn_exceptions_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"vpn_ranges": {
                  Row: {
                    "category": string,"cidr": unknown,"source": string,"updated_at": string
                  }
                  Insert: {
                    "category": string,"cidr": unknown,"source": string,"updated_at"?: string
                  }
                  Update: {
                    "category"?: string,"cidr"?: unknown,"source"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"vpn_sources": {
                  Row: {
                    "category": string,"checked_at": string,"ranges": number,"source": string,"status": string,"updated_at": string | null
                  }
                  Insert: {
                    "category": string,"checked_at"?: string,"ranges"?: number,"source": string,"status": string,"updated_at"?: string | null
                  }
                  Update: {
                    "category"?: string,"checked_at"?: string,"ranges"?: number,"source"?: string,"status"?: string,"updated_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"widget_settings": {
                  Row: {
                    "player_id": string,"query": string,"updated_at": string
                  }
                  Insert: {
                    "player_id": string,"query": string,"updated_at"?: string
                  }
                  Update: {
                    "player_id"?: string,"query"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "widget_settings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: true
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                }
          }
          Views: {
            "admin_claim_log": {
                  Row: {
                    "alias": string | null,"code": string | null,"created_at": string | null,"id": number | null,"nick": string | null,"ok": boolean | null,"player_id": string | null,"player_nick": string | null,"result": string | null,"search": string | null,"server_id": string | null,"server_name": string | null,"steam_id": string | null,"user_id": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "claim_log_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "claim_log_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_demo_list": {
                  Row: {
                    "demo_attempts": number | null,"demo_size": number | null,"demo_status": string | null,"demo_uploaded_at": string | null,"expires_at": string | null,"external_id": string | null,"game": string | null,"id": string | null,"kind": string | null,"map": string | null,"parent_match_id": string | null,"played_at": string | null,"score1": number | null,"score2": number | null,"search": string | null,"server_has_panel": boolean | null,"server_id": string | null,"server_name": string | null,"side1_name": string | null,"side2_name": string | null,"status": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_demo_summary": {
                  Row: {
                    "expired": number | null,"missing": number | null,"oldest_pending_at": string | null,"pending": number | null,"uploaded": number | null,"uploaded_bytes": number | null,"worker_last_seen_at": string | null,"worker_online": boolean | null
                  }
                  Relationships: [
                    
                  ]
                },"admin_demo_summary_by_game": {
                  Row: {
                    "expired": number | null,"game": string | null,"missing": number | null,"oldest_pending_at": string | null,"pending": number | null,"uploaded": number | null,"uploaded_bytes": number | null,"worker_last_seen_at": string | null,"worker_online": boolean | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"admin_demo_worker_list": {
                  Row: {
                    "active": boolean | null,"created_at": string | null,"id": string | null,"last_seen_at": string | null,"name": string | null,"online": boolean | null,"search": string | null
                  }
                  Insert: {
                           "active"?: boolean | null,"created_at"?: string | null,"id"?: string | null,"last_seen_at"?: string | null,"name"?: string | null,"online"?: never,"search"?: never
                         }
                        Update: {
                           "active"?: boolean | null,"created_at"?: string | null,"id"?: string | null,"last_seen_at"?: string | null,"name"?: string | null,"online"?: never,"search"?: never
                         }
                        Relationships: [
                    
                  ]
                },"admin_elo_adjustment_list": {
                  Row: {
                    "applied_at": string | null,"created_by": string | null,"created_by_alias": string | null,"delta": number | null,"game": string | null,"id": number | null,"nick": string | null,"player_id": string | null,"reason": string | null,"search": string | null,"set_elo": number | null,"source": string | null,"steam_id": string | null
                  }
                  Relationships: [
                    
                  ]
                },"admin_server_list": {
                  Row: {
                    "active": boolean | null,"allowed_ip": string | null,"connect_address": string | null,"created_at": string | null,"game": string | null,"has_panel": boolean | null,"hud_enabled": boolean | null,"hud_key": string | null,"hud_port": number | null,"hud_seen_at": string | null,"hud_streaming": Json | null,"id": string | null,"internal_name": string | null,"last_ip": string | null,"last_match_at": string | null,"last_seen_at": string | null,"license_expires_at": string | null,"license_state": string | null,"listed": boolean | null,"matches": number | null,"mode": string | null,"name": string | null,"online": boolean | null,"panel_server_id": string | null,"plugin_version": string | null,"region": string | null,"search": string | null,"tv_port": number | null
                  }
                  Insert: {
                           "active"?: boolean | null,"allowed_ip"?: string | null,"connect_address"?: string | null,"created_at"?: string | null,"game"?: string | null,"has_panel"?: never,"hud_enabled"?: boolean | null,"hud_key"?: string | null,"hud_port"?: number | null,"hud_seen_at"?: string | null,"hud_streaming"?: never,"id"?: string | null,"internal_name"?: string | null,"last_ip"?: string | null,"last_match_at"?: never,"last_seen_at"?: string | null,"license_expires_at"?: string | null,"license_state"?: never,"listed"?: boolean | null,"matches"?: never,"mode"?: string | null,"name"?: string | null,"online"?: never,"panel_server_id"?: string | null,"plugin_version"?: string | null,"region"?: string | null,"search"?: never,"tv_port"?: number | null
                         }
                        Update: {
                           "active"?: boolean | null,"allowed_ip"?: string | null,"connect_address"?: string | null,"created_at"?: string | null,"game"?: string | null,"has_panel"?: never,"hud_enabled"?: boolean | null,"hud_key"?: string | null,"hud_port"?: number | null,"hud_seen_at"?: string | null,"hud_streaming"?: never,"id"?: string | null,"internal_name"?: string | null,"last_ip"?: string | null,"last_match_at"?: never,"last_seen_at"?: string | null,"license_expires_at"?: string | null,"license_state"?: never,"listed"?: boolean | null,"matches"?: never,"mode"?: string | null,"name"?: string | null,"online"?: never,"panel_server_id"?: string | null,"plugin_version"?: string | null,"region"?: string | null,"search"?: never,"tv_port"?: number | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"admin_steam_requests": {
                  Row: {
                    "alias": string | null,"created_at": string | null,"id": number | null,"kind": string | null,"matches": number | null,"nick": string | null,"note": string | null,"player_id": string | null,"player_nick": string | null,"player_steam_count": number | null,"reason": string | null,"resolved_at": string | null,"search": string | null,"server_id": string | null,"server_name": string | null,"shares_match": boolean | null,"status": string | null,"status_order": number | null,"steam_id": string | null,"user_id": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "steam_requests_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "steam_requests_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_team_list": {
                  Row: {
                    "blocked": boolean | null,"captain_alias": string | null,"captain_player_id": string | null,"draft_event_id": string | null,"events_active": number | null,"founded_at": string | null,"game": string | null,"id": string | null,"kind": string | null,"last_change_at": string | null,"logo_url": string | null,"members": number | null,"name": string | null,"name_reports_open": number | null,"players": number | null,"search": string | null,"tag": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "teams_draft_event_id_fkey"
      columns: ["draft_event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_draft_event_id_fkey"
      columns: ["draft_event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"admin_team_requests": {
                  Row: {
                    "alias": string | null,"has_steam": boolean | null,"name": string | null,"search": string | null,"status": string | null,"status_order": number | null,"tag": string | null,"user_id": string | null
                  }
                  Relationships: [
                    
                  ]
                },"admin_user_list": {
                  Row: {
                    "alias": string | null,"alias_changed_at": string | null,"has_player": boolean | null,"has_steam": boolean | null,"id": string | null,"is_streamer": boolean | null,"player_id": string | null,"role": string | null,"search": string | null,"steam_id": string | null
                  }
                  Relationships: [
                    
                  ]
                },"ban_list": {
                  Row: {
                    "created_at": string | null,"created_by": string | null,"created_by_alias": string | null,"created_by_name": string | null,"description": string | null,"expires_at": string | null,"game": string | null,"id": string | null,"lift_reason": string | null,"lifted_at": string | null,"lifted_by": string | null,"lifted_by_alias": string | null,"lifted_by_name": string | null,"nick": string | null,"permanent": boolean | null,"player_id": string | null,"reason": string | null,"reason_code": string | null,"replaced_by": string | null,"search": string | null,"search_all": string | null,"server_id": string | null,"server_name": string | null,"source": string | null,"status": string | null,"steam_id": string | null,"updated_at": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "bans_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "bans_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "bans_lifted_by_fkey"
      columns: ["lifted_by"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_lifted_by_fkey"
      columns: ["lifted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_lifted_by_fkey"
      columns: ["lifted_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "ban_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "bans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bans_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"event_draft_entry_list": {
                  Row: {
                    "answered_at": string | null,"event_id": string | null,"invited_at": string | null,"nick": string | null,"photo_url": string | null,"player_id": string | null,"search": string | null,"status": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_draft_entries_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_drafts"
      referencedColumns: ["event_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "event_draft_entries_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"event_group_double_standings": {
                  Row: {
                    "event_id": string | null,"grp": number | null,"lost": number | null,"place": number | null,"rounds_against": number | null,"rounds_diff": number | null,"rounds_for": number | null,"seed": number | null,"state": string | null,"team_id": string | null,"won": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_stage_teams_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"event_group_standings": {
                  Row: {
                    "event_id": string | null,"grp": number | null,"lost": number | null,"manual_rank": number | null,"played": number | null,"points": number | null,"rounds_against": number | null,"rounds_diff": number | null,"rounds_for": number | null,"seed": number | null,"team_id": string | null,"won": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_stage_teams_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"event_list": {
                  Row: {
                    "admin_review": boolean | null,"approval": string | null,"approval_note": string | null,"banner_url": string | null,"bo": number | null,"bo_final": number | null,"champion_id": string | null,"champion_logo_url": string | null,"champion_name": string | null,"champion_tag": string | null,"current_match_id": string | null,"draft_max_teams": number | null,"draft_signed_up": number | null,"draft_status": string | null,"draft_teams": number | null,"ends_on": string | null,"finished_at": string | null,"game": string | null,"game_mode": string | null,"historic": boolean | null,"id": string | null,"max_teams": number | null,"name": string | null,"organizer_alias": string | null,"organizer_id": string | null,"pending_games": number | null,"players_per_team": number | null,"prize": string | null,"prize_amount": number | null,"prize_currency": string | null,"prize_currency_other": string | null,"progress_played": number | null,"progress_total": number | null,"registration_closes_at": string | null,"search": string | null,"sort_date": string | null,"starts_on": string | null,"status": string | null,"subs_max": number | null,"team_source": string | null,"teams": number | null,"template": string | null,"testing": boolean | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_champion_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_champion_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_champion_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "events_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "events_game_mode_fkey"
      columns: ["game_mode"]
isOneToOne: false
      referencedRelation: "game_modes"
      referencedColumns: ["code"]
    }
                  ]
                },"event_registrations_view": {
                  Row: {
                    "created_at": string | null,"event_id": string | null,"logo_url": string | null,"name": string | null,"players": number | null,"search": string | null,"seed": number | null,"start_stage": number | null,"tag": string | null,"team_id": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tournament_registrations_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registrations_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registrations_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registrations_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registrations_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"event_standings": {
                  Row: {
                    "buchholz": number | null,"event_id": string | null,"grp": number | null,"losses": number | null,"lost": number | null,"name": string | null,"phase": number | null,"place": number | null,"played": number | null,"points": number | null,"rounds_against": number | null,"rounds_diff": number | null,"rounds_for": number | null,"stage": string | null,"state": string | null,"tag": string | null,"team_id": string | null,"tied": boolean | null,"wins": number | null,"won": number | null
                  }
                  Relationships: [
                    
                  ]
                },"event_swiss_standings": {
                  Row: {
                    "buchholz": number | null,"event_id": string | null,"losses": number | null,"phase": number | null,"rounds_diff": number | null,"seed": number | null,"state": string | null,"team_id": string | null,"wins": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_stage_teams_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_stage_teams_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"featured_clips_shown": {
                  Row: {
                    "clip_id": string | null,"player_id": string | null,"position": number | null
                  }
                  Relationships: [
                    
                  ]
                },"game_servers_public": {
                  Row: {
                    "connect_address": string | null,"game": string | null,"id": string | null,"listed": boolean | null,"mode": string | null,"name": string | null,"region": string | null,"tv_port": number | null
                  }
                  Insert: {
                           "connect_address"?: never,"game"?: string | null,"id"?: string | null,"listed"?: boolean | null,"mode"?: string | null,"name"?: string | null,"region"?: string | null,"tv_port"?: never
                         }
                        Update: {
                           "connect_address"?: never,"game"?: string | null,"id"?: string | null,"listed"?: boolean | null,"mode"?: string | null,"name"?: string | null,"region"?: string | null,"tv_port"?: never
                         }
                        Relationships: [
                    {
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "game_servers_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"hud_streamer_list": {
                  Row: {
                    "active": boolean | null,"alias": string | null,"granted_at": string | null,"granted_by_alias": string | null,"has_link": boolean | null,"revoked_at": string | null,"token_created_at": string | null,"user_id": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "hud_streamers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_streamers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hud_streamers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"live_match_list": {
                  Row: {
                    "game": string | null,"map": string | null,"max_rounds": number | null,"parent_match_id": string | null,"parent_side1": number | null,"player_ids": (string)[] | null,"rounds_played": number | null,"score1": number | null,"score2": number | null,"search": string | null,"seq": number | null,"server_id": string | null,"server_name": string | null,"side1_name": string | null,"side2_name": string | null,"stale": boolean | null,"started_at": string | null,"uid": string | null,"updated_at": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "live_matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "live_matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "live_matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    }
                  ]
                },"live_match_players": {
                  Row: {
                    "assists": number | null,"damage": number | null,"deaths": number | null,"defuses": number | null,"first_deaths": number | null,"first_kills": number | null,"game_nick": string | null,"headshots": number | null,"k2": number | null,"k3": number | null,"k4": number | null,"k5": number | null,"kills": number | null,"plants": number | null,"player_id": string | null,"rating": number | null,"rounds": number | null,"side": number | null,"steam_id": string | null,"uid": string | null
                  }
                  Relationships: [
                    
                  ]
                },"match_chat_public": {
                  Row: {
                    "alias": string | null,"created_at": string | null,"id": number | null,"match_id": string | null,"message": string | null,"side": number | null,"user_id": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_chat_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    }
                  ]
                },"match_clip_list": {
                  Row: {
                    "clutch_start_tick": number | null,"clutch_vs": number | null,"created_at": string | null,"demo_status": string | null,"end_tick": number | null,"forced": boolean | null,"game": string | null,"id": string | null,"kill_ticks": (number)[] | null,"kills": number | null,"match_id": string | null,"match_status": string | null,"player_id": string | null,"player_name": string | null,"player_steamid": string | null,"position": number | null,"priority": number | null,"review": string | null,"round": number | null,"round_seconds": number | null,"round_won": boolean | null,"tickrate": number | null,"type": string | null,"video_drive_id": string | null,"video_in_r2": boolean | null,"video_key": string | null,"video_seconds": number | null,"video_status": string | null,"vip": boolean | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"match_clip_ranked": {
                  Row: {
                    "clutch_start_tick": number | null,"clutch_vs": number | null,"created_at": string | null,"demo_status": string | null,"end_tick": number | null,"forced": boolean | null,"game": string | null,"id": string | null,"kill_ticks": (number)[] | null,"kills": number | null,"match_id": string | null,"match_status": string | null,"player_id": string | null,"player_name": string | null,"player_steamid": string | null,"position": number | null,"priority": number | null,"review": string | null,"round": number | null,"round_seconds": number | null,"round_won": boolean | null,"tickrate": number | null,"type": string | null,"video_drive_id": string | null,"video_in_r2": boolean | null,"video_key": string | null,"video_seconds": number | null,"video_status": string | null,"vip": boolean | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"match_clutch_data": {
                  Row: {
                    "clutch_data": boolean | null,"match_id": string | null
                  }
                  Insert: {
                           "clutch_data"?: never,"match_id"?: string | null
                         }
                        Update: {
                           "clutch_data"?: never,"match_id"?: string | null
                         }
                        Relationships: [
                    
                  ]
                },"match_clutches": {
                  Row: {
                    "match_id": string | null,"steam_id": string | null,"vs": number | null,"won": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_clips_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    }
                  ]
                },"match_list": {
                  Row: {
                    "at": string | null,"best_of": number | null,"bye": boolean | null,"cancel_reason": string | null,"demo_status": string | null,"end_reason": string | null,"event_id": string | null,"event_name": string | null,"game": string | null,"grp": number | null,"id": string | null,"kind": string | null,"last_round": number | null,"map": string | null,"parent_match_id": string | null,"phase": number | null,"played_at": string | null,"player_ids": (string)[] | null,"player_search": string | null,"pos": number | null,"review": string | null,"review_max_rounds": number | null,"round": number | null,"score1": number | null,"score2": number | null,"search": string | null,"server_id": string | null,"side1_name": string | null,"side2_name": string | null,"stage": string | null,"stage_order": number | null,"starts_at": string | null,"status": string | null,"team1_id": string | null,"team1_logo_url": string | null,"team1_name": string | null,"team1_tag": string | null,"team2_id": string | null,"team2_logo_url": string | null,"team2_name": string | null,"team2_tag": string | null,"winner_side": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "admin_server_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_server_id_fkey"
      columns: ["server_id"]
isOneToOne: false
      referencedRelation: "game_servers_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_team1_fkey"
      columns: ["team1_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_team1_fkey"
      columns: ["team1_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_team1_fkey"
      columns: ["team1_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_team2_fkey"
      columns: ["team2_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_team2_fkey"
      columns: ["team2_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_team2_fkey"
      columns: ["team2_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"medal_holders": {
                  Row: {
                    "definition_id": string | null,"holders": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_medals_definition_id_fkey"
      columns: ["definition_id"]
isOneToOne: false
      referencedRelation: "medal_definitions"
      referencedColumns: ["id"]
    }
                  ]
                },"mix_list": {
                  Row: {
                    "at": string | null,"cancel_reason": string | null,"current_round": number | null,"demo_status": string | null,"ended_at": string | null,"game": string | null,"live_rank": number | null,"live_uid": string | null,"map": string | null,"match_id": string | null,"max_rounds": number | null,"mvp_alias": string | null,"mvp_elo": number | null,"mvp_game_nick": string | null,"mvp_player_id": string | null,"mvp_rating": number | null,"player_ids": (string)[] | null,"rounds_played": number | null,"score1": number | null,"score2": number | null,"search": string | null,"server_id": string | null,"server_name": string | null,"side1_name": string | null,"side2_name": string | null,"stale": boolean | null,"started_at": string | null,"status": string | null,"tv_host": string | null,"tv_port": number | null,"winner_side": number | null
                  }
                  Relationships: [
                    
                  ]
                },"mix_stats": {
                  Row: {
                    "avg_rounds": number | null,"live_now": number | null,"players_recent": number | null,"top_map": string | null,"window_days": number | null
                  }
                  Relationships: [
                    
                  ]
                },"mix_stats_by_game": {
                  Row: {
                    "avg_rounds": number | null,"game": string | null,"live_now": number | null,"players_recent": number | null,"top_map": string | null,"window_days": number | null
                  }
                  Insert: {
                           "avg_rounds"?: never,"game"?: string | null,"live_now"?: never,"players_recent"?: never,"top_map"?: never,"window_days"?: never
                         }
                        Update: {
                           "avg_rounds"?: never,"game"?: string | null,"live_now"?: never,"players_recent"?: never,"top_map"?: never,"window_days"?: never
                         }
                        Relationships: [
                    
                  ]
                },"mm_balance_overrides_active": {
                  Row: {
                    "created_at": string | null,"elo": number | null,"expires_at": string | null,"nick": string | null,"player_id": string | null,"points": number | null,"reason": string | null,"set_by": string | null,"steam_id": string | null,"updated_at": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "mm_balance_overrides_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"notification_list": {
                  Row: {
                    "actionable": boolean | null,"actor_alias": string | null,"actor_id": string | null,"category": string | null,"created_at": string | null,"data": Json | null,"id": number | null,"read_at": string | null,"ref": string | null,"resolution": string | null,"type": string | null,"user_id": string | null
                  }
                  Relationships: [
                    
                  ]
                },"pcw_post_list": {
                  Row: {
                    "best_of": number | null,"by_alias": string | null,"by_user": string | null,"created_at": string | null,"game": string | null,"id": string | null,"map_pool": (string)[] | null,"maps": string | null,"match_id": string | null,"note": string | null,"parent_name": string | null,"parent_tag": string | null,"parent_team_id": string | null,"search": string | null,"side_name": string | null,"starts_at": string | null,"status": string | null,"team_id": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "pcw_posts_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "pcw_posts_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_posts_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pcw_posts_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_parent_team_id_fkey"
      columns: ["parent_team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_parent_team_id_fkey"
      columns: ["parent_team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_parent_team_id_fkey"
      columns: ["parent_team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"player_award_list": {
                  Row: {
                    "award": string | null,"awarded_at": string | null,"clip_id": string | null,"event_id": string | null,"event_name": string | null,"id": string | null,"manual": boolean | null,"nick": string | null,"player_id": string | null,"style": string | null,"team_id": string | null,"team_logo_url": string | null,"team_name": string | null,"team_tag": string | null,"value": number | null,"year": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_awards_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_clip_id_fkey"
      columns: ["clip_id"]
isOneToOne: false
      referencedRelation: "match_clips"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_awards_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_awards_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"player_clutches": {
                  Row: {
                    "player_id": string | null,"vs": number | null,"won": number | null
                  }
                  Relationships: [
                    
                  ]
                },"player_clutches_by_game": {
                  Row: {
                    "game": string | null,"player_id": string | null,"vs": number | null,"won": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"player_cosmetics_public": {
                  Row: {
                    "avatar": Json | null,"background": Json | null,"frame": Json | null,"name": Json | null,"player_id": string | null,"stickers": Json | null,"theme": Json | null,"user_id": string | null,"vip": boolean | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_cosmetics_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_cosmetics_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"player_elo_adjustment_list": {
                  Row: {
                    "applied_at": string | null,"delta": number | null,"game": string | null,"id": number | null,"player_id": string | null,"reason": string | null,"set_elo": number | null
                  }
                  Relationships: [
                    
                  ]
                },"player_elo_history": {
                  Row: {
                    "at": string | null,"elo_after": number | null,"elo_before": number | null,"elo_delta": number | null,"game": string | null,"map": string | null,"match_id": string | null,"n": number | null,"player_id": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_player_stats_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"player_filters": {
                  Row: {
                    "country": string | null,"fav_map": string | null,"hs": number | null,"last_played_at": string | null,"player_id": string | null,"vip": boolean | null
                  }
                  Relationships: [
                    
                  ]
                },"player_filters_by_game": {
                  Row: {
                    "country": string | null,"fav_map": string | null,"game": string | null,"hs": number | null,"last_played_at": string | null,"player_id": string | null,"vip": boolean | null
                  }
                  Relationships: [
                    
                  ]
                },"player_map_stats": {
                  Row: {
                    "adr": number | null,"kd": number | null,"losses": number | null,"map_name": string | null,"maps": number | null,"player_id": string | null,"rating": number | null,"wins": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"player_map_stats_by_game": {
                  Row: {
                    "adr": number | null,"game": string | null,"kd": number | null,"losses": number | null,"map_name": string | null,"maps": number | null,"player_id": string | null,"rating": number | null,"wins": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"player_matches": {
                  Row: {
                    "assists": number | null,"damage": number | null,"deaths": number | null,"demo_status": string | null,"elo_after": number | null,"elo_before": number | null,"elo_delta": number | null,"event_id": string | null,"event_name": string | null,"game": string | null,"game_nick": string | null,"grp": number | null,"headshots": number | null,"kills": number | null,"kind": string | null,"last_round": number | null,"map": string | null,"match_id": string | null,"parent_match_id": string | null,"phase": number | null,"played_at": string | null,"player_id": string | null,"rating": number | null,"round": number | null,"rounds": number | null,"score1": number | null,"score2": number | null,"side": number | null,"side1_name": string | null,"side2_name": string | null,"stage": string | null,"status": string | null,"team1_name": string | null,"team2_name": string | null,"winner_side": number | null,"won": boolean | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    }
                  ]
                },"player_overview": {
                  Row: {
                    "elo": number | null,"elo_matches": number | null,"has_account": boolean | null,"has_steam": boolean | null,"id": string | null,"kd": number | null,"losses": number | null,"maps": number | null,"nick": string | null,"peak_elo": number | null,"photo_url": string | null,"privacy": string | null,"rating": number | null,"search": string | null,"teams": Json | null,"wins": number | null
                  }
                  Relationships: [
                    
                  ]
                },"player_overview_by_game": {
                  Row: {
                    "elo": number | null,"elo_matches": number | null,"game": string | null,"has_account": boolean | null,"has_steam": boolean | null,"id": string | null,"kd": number | null,"losses": number | null,"maps": number | null,"nick": string | null,"peak_elo": number | null,"photo_url": string | null,"privacy": string | null,"rating": number | null,"search": string | null,"teams": Json | null,"wins": number | null
                  }
                  Relationships: [
                    
                  ]
                },"player_pin_list": {
                  Row: {
                    "awarded_at": string | null,"event_id": string | null,"event_name": string | null,"id": string | null,"metal": string | null,"place": number | null,"player_id": string | null,"style": string | null,"team_id": string | null,"team_logo_url": string | null,"team_name": string | null,"team_pin_id": string | null,"team_tag": string | null,"tier": string | null,"year": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "player_pins_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "team_pins_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_pins_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_pins_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_pins_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_pins_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"player_ranking": {
                  Row: {
                    "country": string | null,"elo": number | null,"elo_matches": number | null,"game_role": string | null,"id": string | null,"kd": number | null,"losses": number | null,"maps": number | null,"nick": string | null,"peak_elo": number | null,"photo_url": string | null,"position": number | null,"rating": number | null,"search": string | null,"teams": Json | null,"wins": number | null
                  }
                  Relationships: [
                    
                  ]
                },"player_ranking_by_game": {
                  Row: {
                    "country": string | null,"elo": number | null,"elo_matches": number | null,"game": string | null,"game_role": string | null,"id": string | null,"kd": number | null,"losses": number | null,"maps": number | null,"nick": string | null,"peak_elo": number | null,"photo_url": string | null,"position": number | null,"rating": number | null,"search": string | null,"teams": Json | null,"wins": number | null
                  }
                  Relationships: [
                    
                  ]
                },"player_ranking_search": {
                  Row: {
                    "country": string | null,"elo": number | null,"elo_matches": number | null,"fav_map": string | null,"game_role": string | null,"has_team": boolean | null,"hs": number | null,"id": string | null,"kd": number | null,"last_played_at": string | null,"maps": number | null,"nick": string | null,"photo_url": string | null,"position": number | null,"rating": number | null,"search": string | null,"teams": Json | null,"vip": boolean | null
                  }
                  Relationships: [
                    
                  ]
                },"player_ranking_search_by_game": {
                  Row: {
                    "country": string | null,"elo": number | null,"elo_matches": number | null,"fav_map": string | null,"game": string | null,"game_role": string | null,"has_team": boolean | null,"hs": number | null,"id": string | null,"kd": number | null,"last_played_at": string | null,"maps": number | null,"nick": string | null,"photo_url": string | null,"position": number | null,"rating": number | null,"search": string | null,"teams": Json | null,"vip": boolean | null
                  }
                  Relationships: [
                    
                  ]
                },"player_season_list": {
                  Row: {
                    "eligible": boolean | null,"elo": number | null,"elo_after": number | null,"ended_at": string | null,"game": string | null,"icon": string | null,"losses": number | null,"matches": number | null,"name": string | null,"number": number | null,"peak_elo": number | null,"player_id": string | null,"players": number | null,"rank": number | null,"season_id": string | null,"tier": string | null,"wins": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_standings_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"player_showcase_shown": {
                  Row: {
                    "kind": string | null,"player_id": string | null,"pos": number | null,"ref_id": string | null
                  }
                  Relationships: [
                    
                  ]
                },"player_stats": {
                  Row: {
                    "adr": number | null,"assists": number | null,"damage": number | null,"deaths": number | null,"defuses": number | null,"first_deaths": number | null,"first_kills": number | null,"hs": number | null,"k2": number | null,"k3": number | null,"k4": number | null,"k5": number | null,"kd": number | null,"kills": number | null,"losses": number | null,"maps": number | null,"plants": number | null,"player_id": string | null,"rating": number | null,"rounds": number | null,"wins": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"player_stats_by_game": {
                  Row: {
                    "adr": number | null,"assists": number | null,"damage": number | null,"deaths": number | null,"defuses": number | null,"first_deaths": number | null,"first_kills": number | null,"game": string | null,"hs": number | null,"k2": number | null,"k3": number | null,"k4": number | null,"k5": number | null,"kd": number | null,"kills": number | null,"losses": number | null,"maps": number | null,"plants": number | null,"player_id": string | null,"rating": number | null,"rounds": number | null,"wins": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "match_player_stats_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "matches_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"player_steam_all": {
                  Row: {
                    "added_at": string | null,"is_primary": boolean | null,"player_id": string | null,"steam_id": string | null
                  }
                  Relationships: [
                    
                  ]
                },"player_titles": {
                  Row: {
                    "at": string | null,"event_id": string | null,"event_name": string | null,"player_id": string | null,"result": string | null,"team_id": string | null,"team_name": string | null,"team_tag": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "tournament_registration_players_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"public_profiles": {
                  Row: {
                    "id": string | null,"tag": string | null
                  }
                  Insert: {
                           "id"?: string | null,"tag"?: string | null
                         }
                        Update: {
                           "id"?: string | null,"tag"?: string | null
                         }
                        Relationships: [
                    
                  ]
                },"season_list": {
                  Row: {
                    "champion_id": string | null,"champion_nick": string | null,"closed_at": string | null,"ends_at": string | null,"id": string | null,"medals": number | null,"min_matches": number | null,"name": string | null,"number": number | null,"reset_all": boolean | null,"reset_floor": number | null,"reset_pct": number | null,"starts_at": string | null,"status": string | null,"tiers": Json | null,"top_n": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"season_list_by_game": {
                  Row: {
                    "champion_id": string | null,"champion_nick": string | null,"closed_at": string | null,"ends_at": string | null,"game": string | null,"id": string | null,"medals": number | null,"min_matches": number | null,"name": string | null,"number": number | null,"reset_all": boolean | null,"reset_floor": number | null,"reset_pct": number | null,"starts_at": string | null,"status": string | null,"tiers": Json | null,"top_n": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["captain_player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "match_clip_list"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "match_clip_ranked"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_cosmetics_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_filters"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_ranking"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "vip_public"
      referencedColumns: ["player_id"]
    },{
      foreignKeyName: "season_standings_player_id_fkey"
      columns: ["champion_id"]
isOneToOne: false
      referencedRelation: "vip_status"
      referencedColumns: ["player_id"]
    }
                  ]
                },"season_live_standings": {
                  Row: {
                    "eligible": boolean | null,"elo": number | null,"elo_after": number | null,"game": string | null,"icon": string | null,"kd": number | null,"losses": number | null,"matches": number | null,"nick": string | null,"peak_elo": number | null,"photo_url": string | null,"player_id": string | null,"rank": number | null,"rating": number | null,"search": string | null,"season_id": string | null,"tier": string | null,"wins": number | null
                  }
                  Relationships: [
                    
                  ]
                },"season_standings_list": {
                  Row: {
                    "eligible": boolean | null,"elo": number | null,"elo_after": number | null,"game": string | null,"icon": string | null,"kd": number | null,"losses": number | null,"matches": number | null,"nick": string | null,"peak_elo": number | null,"photo_url": string | null,"player_id": string | null,"rank": number | null,"rating": number | null,"search": string | null,"season_id": string | null,"teams": Json | null,"tier": string | null,"wins": number | null
                  }
                  Relationships: [
                    
                  ]
                },"season_standings_search": {
                  Row: {
                    "country": string | null,"eligible": boolean | null,"elo": number | null,"elo_after": number | null,"fav_map": string | null,"game": string | null,"has_team": boolean | null,"hs": number | null,"icon": string | null,"kd": number | null,"last_played_at": string | null,"losses": number | null,"matches": number | null,"nick": string | null,"peak_elo": number | null,"photo_url": string | null,"player_id": string | null,"rank": number | null,"rating": number | null,"search": string | null,"season_id": string | null,"teams": Json | null,"tier": string | null,"vip": boolean | null,"wins": number | null
                  }
                  Relationships: [
                    
                  ]
                },"shop_catalog": {
                  Row: {
                    "animated": boolean | null,"base_price": number | null,"base_vip_points_price": number | null,"base_vip_price": number | null,"collection": string | null,"css_class": string | null,"deal_ends": string | null,"deal_pct": number | null,"def_index": number | null,"description": string | null,"file": string | null,"game": string | null,"id": string | null,"is_new": boolean | null,"kind": string | null,"name": string | null,"paint_kit": number | null,"price": number | null,"rarity": string | null,"rarity_rank": number | null,"sort": number | null,"sticker_kit": number | null,"vip_only": boolean | null,"vip_points_price": number | null,"vip_price": number | null,"vip_reward": boolean | null,"weapon": string | null,"weekly": boolean | null,"weekly_ends": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "shop_items_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"steam_profile_list": {
                  Row: {
                    "elo": number | null,"elo_matches": number | null,"first_played": string | null,"last_nick": string | null,"last_played": string | null,"matches": number | null,"nicks": (string)[] | null,"peak_elo": number | null,"search": string | null,"steam_id": string | null
                  }
                  Relationships: [
                    
                  ]
                },"steam_profile_map_stats": {
                  Row: {
                    "adr": number | null,"kd": number | null,"losses": number | null,"map_name": string | null,"maps": number | null,"rating": number | null,"steam_id": string | null,"wins": number | null
                  }
                  Relationships: [
                    
                  ]
                },"steam_profile_matches": {
                  Row: {
                    "assists": number | null,"damage": number | null,"deaths": number | null,"demo_status": string | null,"elo_after": number | null,"elo_before": number | null,"elo_delta": number | null,"game_nick": string | null,"headshots": number | null,"kills": number | null,"kind": string | null,"map": string | null,"match_id": string | null,"parent_match_id": string | null,"played_at": string | null,"rating": number | null,"rounds": number | null,"score1": number | null,"score2": number | null,"side": number | null,"side1_name": string | null,"side2_name": string | null,"status": string | null,"steam_id": string | null,"team1_name": string | null,"team2_name": string | null,"winner_side": number | null,"won": boolean | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "admin_demo_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "live_match_list"
      referencedColumns: ["parent_match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "match_clutch_data"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "match_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "player_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "matches_parent_match_id_fkey"
      columns: ["parent_match_id"]
isOneToOne: false
      referencedRelation: "steam_profile_matches"
      referencedColumns: ["match_id"]
    }
                  ]
                },"steam_profile_stats": {
                  Row: {
                    "adr": number | null,"assists": number | null,"damage": number | null,"deaths": number | null,"hs": number | null,"kd": number | null,"kills": number | null,"losses": number | null,"maps": number | null,"rating": number | null,"rounds": number | null,"steam_id": string | null,"wins": number | null
                  }
                  Relationships: [
                    
                  ]
                },"steam_unlinked": {
                  Row: {
                    "last_nick": string | null,"last_played": string | null,"matches": number | null,"steam_id": string | null
                  }
                  Relationships: [
                    
                  ]
                },"team_members_view": {
                  Row: {
                    "active": boolean | null,"alias": string | null,"elo": number | null,"game_role": string | null,"has_steam": boolean | null,"is_captain": boolean | null,"joined_at": string | null,"left_at": string | null,"photo_url": string | null,"player_id": string | null,"role": string | null,"team_game": string | null,"team_id": string | null,"team_kind": string | null,"team_logo_url": string | null,"team_name": string | null,"team_tag": string | null
                  }
                  Relationships: [
                    
                  ]
                },"team_overview": {
                  Row: {
                    "captain_id": string | null,"captain_nick": string | null,"captain_player_id": string | null,"dissolved_at": string | null,"events_played": number | null,"founded_at": string | null,"game": string | null,"has_space": boolean | null,"id": string | null,"kind": string | null,"logo_url": string | null,"looking_for": (string)[] | null,"max_members": number | null,"members": number | null,"name": string | null,"name_changed_at": string | null,"owner_id": string | null,"parent_team_id": string | null,"search": string | null,"tag": string | null
                  }
                  Insert: {
                           "captain_id"?: string | null,"captain_nick"?: never,"captain_player_id"?: never,"dissolved_at"?: string | null,"events_played"?: never,"founded_at"?: string | null,"game"?: string | null,"has_space"?: never,"id"?: string | null,"kind"?: string | null,"logo_url"?: string | null,"looking_for"?: never,"max_members"?: never,"members"?: never,"name"?: string | null,"name_changed_at"?: string | null,"owner_id"?: string | null,"parent_team_id"?: string | null,"search"?: never,"tag"?: string | null
                         }
                        Update: {
                           "captain_id"?: string | null,"captain_nick"?: never,"captain_player_id"?: never,"dissolved_at"?: string | null,"events_played"?: never,"founded_at"?: string | null,"game"?: string | null,"has_space"?: never,"id"?: string | null,"kind"?: string | null,"logo_url"?: string | null,"looking_for"?: never,"max_members"?: never,"members"?: never,"name"?: string | null,"name_changed_at"?: string | null,"owner_id"?: string | null,"parent_team_id"?: string | null,"search"?: never,"tag"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_parent_team_id_fkey"
      columns: ["parent_team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_parent_team_id_fkey"
      columns: ["parent_team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_parent_team_id_fkey"
      columns: ["parent_team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"team_pin_list": {
                  Row: {
                    "awarded_at": string | null,"event_id": string | null,"event_name": string | null,"id": string | null,"metal": string | null,"place": number | null,"style": string | null,"team_id": string | null,"team_logo_url": string | null,"team_name": string | null,"team_tag": string | null,"tier": string | null,"year": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_pins_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_pins_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_pins_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "admin_team_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_pins_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "team_overview"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_pins_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    }
                  ]
                },"team_ranking": {
                  Row: {
                    "form_official": (string)[] | null,"form_total": (string)[] | null,"game": string | null,"logo_url": string | null,"name": string | null,"official_lost": number | null,"official_played": number | null,"official_points": number | null,"official_position": number | null,"official_position_prev": number | null,"official_won": number | null,"search": string | null,"tag": string | null,"team_id": string | null,"total_lost": number | null,"total_played": number | null,"total_points": number | null,"total_position": number | null,"total_position_prev": number | null,"total_won": number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "games"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "mix_stats_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_filters_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_overview_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "player_ranking_search_by_game"
      referencedColumns: ["game"]
    },{
      foreignKeyName: "teams_game_fkey"
      columns: ["game"]
isOneToOne: false
      referencedRelation: "season_list_by_game"
      referencedColumns: ["game"]
    }
                  ]
                },"team_results": {
                  Row: {
                    "at": string | null,"gano": boolean | null,"match_id": string | null,"team_id": string | null,"tipo": string | null
                  }
                  Relationships: [
                    
                  ]
                },"team_standings": {
                  Row: {
                    "name": string | null,"official_lost": number | null,"official_played": number | null,"official_points": number | null,"official_won": number | null,"pcw_lost": number | null,"pcw_played": number | null,"pcw_points": number | null,"pcw_won": number | null,"tag": string | null,"team_id": string | null
                  }
                  Relationships: [
                    
                  ]
                },"vip_public": {
                  Row: {
                    "player_id": string | null,"user_id": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "vip_memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vip_memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vip_memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"vip_status": {
                  Row: {
                    "active": boolean | null,"active_since": string | null,"alias": string | null,"days_active": number | null,"last_change": string | null,"lifetime": boolean | null,"photo_url": string | null,"player_id": string | null,"since": string | null,"status": string | null,"until": string | null,"user_id": string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "vip_memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "admin_user_list"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vip_memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vip_memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "ac_active_accounts":
{ Args: { "p_days": number }; Returns: {
              "last_active": string,"user_id": string
            }[]
                           },
"ac_admin_agent_config":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"ac_admin_ban_machine":
{ Args: { "p_reason": string,"p_session": string }; Returns: Json
                           },
"ac_admin_chain":
{ Args: { "p_session": string }; Returns: Json
                           },
"ac_admin_flag_review":
{ Args: { "p_flag": number,"p_note"?: string }; Returns: undefined
                           },
"ac_admin_flags":
{ Args: { "p_limit"?: number,"p_min_severity"?: number,"p_offset"?: number,"p_open"?: boolean }; Returns: Json
                           },
"ac_admin_hash_search":
{ Args: { "p_sha256": string }; Returns: Json
                           },
"ac_admin_hold":
{ Args: { "p_held": boolean,"p_session": string }; Returns: undefined
                           },
"ac_admin_lift_machine":
{ Args: { "p_ban": string,"p_reason"?: string }; Returns: undefined
                           },
"ac_admin_machine_accounts":
{ Args: { "p_session": string }; Returns: Json
                           },
"ac_admin_machine_exception":
{ Args: { "p_note"?: string,"p_session": string,"p_user": string }; Returns: undefined
                           },
"ac_admin_record_integrity":
{ Args: { "p_detail": Json,"p_result": string,"p_session": string }; Returns: undefined
                           },
"ac_admin_request_capture":
{ Args: { "p_reason": string,"p_session": string }; Returns: string
                           },
"ac_admin_required_accounts":
{ Args: { "p_active_days"?: number,"p_limit"?: number,"p_linked"?: boolean,"p_list"?: string,"p_offset"?: number,"p_order"?: string,"p_q"?: string,"p_reason"?: string,"p_sort"?: string }; Returns: Json
                           },
"ac_admin_required_get":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"ac_admin_required_player":
{ Args: { "p_player": string }; Returns: Json
                           },
"ac_admin_required_preview":
{ Args: { "p_days": number,"p_ip": boolean,"p_min": number,"p_who": string }; Returns: Json
                           },
"ac_admin_required_remove":
{ Args: { "p_user": string }; Returns: boolean
                           },
"ac_admin_required_search":
{ Args: { "p_q": string }; Returns: Json
                           },
"ac_admin_required_set":
{ Args: { "p_expires"?: string,"p_kind": string,"p_note"?: string,"p_user": string }; Returns: Json
                           },
"ac_admin_server_policies":
{ Args: { "p_limit"?: number,"p_mode"?: string,"p_offset"?: number,"p_order"?: string,"p_q"?: string,"p_sort"?: string }; Returns: Json
                           },
"ac_admin_session_evidence":
{ Args: { "p_session": string }; Returns: Json
                           },
"ac_admin_sessions":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_q"?: string,"p_status"?: string }; Returns: Json
                           },
"ac_admin_set_agent_config":
{ Args: { "p": Json }; Returns: Json
                           },
"ac_admin_set_required":
{ Args: { "p_days": number,"p_ip": boolean,"p_min": number,"p_who": string }; Returns: Json
                           },
"ac_admin_set_server_policy":
{ Args: { "p_mode": string,"p_server": string }; Returns: Json
                           },
"ac_admin_signature_add":
{ Args: { "p_kinds": (string)[],"p_label": string,"p_name": string,"p_sha256": string,"p_verdict": string }; Returns: string
                           },
"ac_admin_signature_remove":
{ Args: { "p_id": string }; Returns: undefined
                           },
"ac_admin_signatures":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"ac_agent_unlink":
{ Args: { "p_access": string,"p_secret": string }; Returns: boolean
                           },
"ac_aim_report":
{ Args: { "p_map"?: string,"p_match_uid"?: string,"p_rows": Json,"p_token": string }; Returns: Json
                           },
"ac_bridge_end":
{ Args: { "p_reason"?: string,"p_steam": string,"p_token": string }; Returns: boolean
                           },
"ac_bridge_player":
{ Args: { "p_in_mix"?: boolean,"p_ip": string,"p_match_uid"?: string,"p_port"?: number,"p_steam": string,"p_token": string }; Returns: Json
                           },
"ac_can_review":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"ac_capture_result":
{ Args: { "p_access": string,"p_request": string,"p_result": string,"p_secret": string }; Returns: boolean
                           },
"ac_device_key":
{ Args: { "p_access": string,"p_secret": string }; Returns: string
                           },
"ac_device_machine_banned":
{ Args: { "p_device": string }; Returns: boolean
                           },
"ac_device_of":
{ Args: { "p_access": string,"p_secret": string }; Returns: string
                           },
"ac_device_revoke":
{ Args: { "p_device": string }; Returns: undefined
                           },
"ac_device_set_key":
{ Args: { "p_access": string,"p_key": string,"p_secret": string }; Returns: boolean
                           },
"ac_evasion_ban":
{ Args: { "p_machine": string,"p_user": string }; Returns: string
                           },
"ac_evidence_append":
{ Args: { "p_access": string,"p_entry": string,"p_entry_hash": string,"p_item_sha": string,"p_kind": string,"p_prev": string,"p_raw"?: string,"p_ref"?: string,"p_secret": string,"p_seq": number,"p_session": string,"p_signature": string }; Returns: boolean
                           },
"ac_flag":
{ Args: { "p_dedupe": string,"p_detail": Json,"p_event"?: number,"p_rule": string,"p_session": string,"p_severity": number }; Returns: undefined
                           },
"ac_hash":
{ Args: { "p": string }; Returns: string
                           },
"ac_heartbeat":
{ Args: { "p_access": string,"p_agent_sha"?: string,"p_game"?: Json,"p_hw"?: Json,"p_ip": string,"p_secret": string,"p_ts"?: number,"p_version": string }; Returns: Json
                           },
"ac_heartbeat_machine":
{ Args: { "p_device": string,"p_hw": Json }; Returns: boolean
                           },
"ac_hw_list":
{ Args: { "p_hw": Json }; Returns: {
              "hash": string,"kind": string
            }[]
                           },
"ac_hw_weight":
{ Args: { "p_kind": string }; Returns: number
                           },
"ac_ingest_processes":
{ Args: { "p_access": string,"p_events": Json,"p_secret": string,"p_session": string }; Returns: Json
                           },
"ac_integrity_reject":
{ Args: { "p_access": string,"p_problem": string,"p_secret": string,"p_session": string }; Returns: undefined
                           },
"ac_link_approve":
{ Args: { "p_user_code": string }; Returns: Json
                           },
"ac_link_claim":
{ Args: { "p_device_code": string,"p_secret": string }; Returns: Json
                           },
"ac_link_start":
{ Args: { "p_device_name": string,"p_hw"?: Json,"p_ip"?: string,"p_secret": string,"p_version": string }; Returns: Json
                           },
"ac_machine_banned":
{ Args: { "p_machine": string,"p_user"?: string }; Returns: boolean
                           },
"ac_machine_resolve":
{ Args: { "p_hw": Json }; Returns: Json
                           },
"ac_public_status":
{ Args: { "p_player": string }; Returns: Json
                           },
"ac_require_api":
{ Args: { "p_secret": string }; Returns: undefined
                           },
"ac_required_core":
{ Args: { "p_user": string }; Returns: Json
                           },
"ac_required_eval":
{ Args: { "p_days": number,"p_ip": boolean,"p_min": number,"p_scope": string,"p_user": string }; Returns: Json
                           },
"ac_required_summary":
{ Args: { "p_active_days"?: number,"p_days": number,"p_ip": boolean,"p_min": number,"p_who": string }; Returns: Json
                           },
"ac_retention_delete":
{ Args: { "p_session": string }; Returns: boolean
                           },
"ac_retention_due":
{ Args: { "p_limit"?: number }; Returns: Json
                           },
"ac_retention_paths":
{ Args: { "p_session": string }; Returns: Json
                           },
"ac_same_ip_family":
{ Args: { "a": string,"b": string }; Returns: boolean
                           },
"ac_screenshot_purged":
{ Args: { "p_ids": (string)[] }; Returns: number
                           },
"ac_screenshot_register":
{ Args: { "p_access": string,"p_client_id": string,"p_height": number,"p_kind": string,"p_method": string,"p_request"?: string,"p_secret": string,"p_session": string,"p_sha256": string,"p_size": number,"p_taken": string,"p_width": number }; Returns: Json
                           },
"ac_screenshot_retention_due":
{ Args: { "p_limit"?: number }; Returns: Json
                           },
"ac_screenshot_stored":
{ Args: { "p_access": string,"p_id": string,"p_secret": string }; Returns: boolean
                           },
"ac_server_mode":
{ Args: { "p_server": string }; Returns: string
                           },
"ac_server_rule":
{ Args: { "p_server": string }; Returns: Record<string, unknown>
                           },
"ac_session_accepts":
{ Args: { "p_at": string,"p_device": string,"p_session": string }; Returns: boolean
                           },
"ac_session_machine":
{ Args: { "p_session": string }; Returns: string
                           },
"ac_set_open":
{ Args: { "p_minutes": number }; Returns: string
                           },
"ac_token":
{ Args: { "p_prefix": string }; Returns: string
                           },
"ac_token_refresh":
{ Args: { "p_refresh": string,"p_secret": string }; Returns: Json
                           },
"ac_try_inet":
{ Args: { "p": string }; Returns: unknown
                           },
"ac_user_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"ac_user_ip_exception":
{ Args: { "p_user": string }; Returns: boolean
                           },
"ac_user_matches":
{ Args: { "p_user": string }; Returns: number
                           },
"ac_user_recent_ips":
{ Args: { "p_days": number,"p_user": string }; Returns: unknown[]
                           },
"ac_user_shares_banned_ip":
{ Args: { "p_days": number,"p_user": string }; Returns: boolean
                           },
"ac_version_lt":
{ Args: { "a": string,"b": string }; Returns: boolean
                           },
"account_ip_seen":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"admin_account_action":
{ Args: { "p_action": string,"p_user": string }; Returns: Json
                           },
"admin_account_close_sessions":
{ Args: { "p_user": string }; Returns: undefined
                           },
"admin_account_status":
{ Args: { "p_user": string }; Returns: Json
                           },
"admin_ban_ip_add":
{ Args: { "p_ban": string,"p_except_players"?: (string)[],"p_except_users"?: (string)[],"p_full"?: boolean,"p_ip": string }; Returns: string
                           },
"admin_ban_ip_add_loose":
{ Args: { "p_except_players"?: (string)[],"p_except_users"?: (string)[],"p_game"?: string | null,"p_ip": string,"p_minutes": number,"p_reason": string }; Returns: string
                           },
"admin_ban_ip_candidates":
{ Args: { "p_player"?: string,"p_user"?: string }; Returns: {
              "banned": boolean,"first_seen_at": string,"ip": string,"last_seen_at": string,"others": Json,"sources": (string)[],"vpn": string
            }[]
                           },
"admin_ban_ip_exception_add":
{ Args: { "p_ban_ip": string,"p_player"?: string,"p_user"?: string }; Returns: string
                           },
"admin_ban_ip_exception_remove":
{ Args: { "p_id": string }; Returns: undefined
                           },
"admin_ban_ip_lift":
{ Args: { "p_id": string }; Returns: undefined
                           },
"admin_ban_ips":
{ Args: { "p_ban": string }; Returns: {
              "active": boolean,"created_at": string,"created_by_alias": string,"exceptions": Json,"expires_at": string,"id": string,"ip": string
            }[]
                           },
"admin_ban_ips_loose":
{ Args: { "p_game"?: string | null }; Returns: {
              "active": boolean,"created_at": string,"created_by_name": string,"exceptions": Json,"expires_at": string,"game": string,"id": string,"ip": string,"reason": string,"server_name": string
            }[]
                           },
"admin_ban_ips_set":
{ Args: { "p_ban": string,"p_ips": (string)[] }; Returns: number
                           },
"admin_code_create":
{ Args: { "p_amount"?: number,"p_count"?: number,"p_custom"?: string,"p_days"?: number,"p_expires_at"?: string,"p_for_user"?: string,"p_item"?: string,"p_label"?: string,"p_max_uses"?: number,"p_note"?: string,"p_reward": string,"p_starts_at"?: string }; Returns: Json
                           },
"admin_code_redemptions":
{ Args: { "p_code": string }; Returns: {
              "account": Json,"id": string,"redeemed_at": string,"revert_reason": string,"reverted_at": string,"reverted_by": Json,"until": string
            }[]
                           },
"admin_code_revoke":
{ Args: { "p_code": string,"p_reason": string }; Returns: undefined
                           },
"admin_codes":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_q"?: string,"p_state"?: string }; Returns: {
              "batch_id": string,"code": string,"created_at": string,"created_by": Json,"custom": boolean,"expires_at": string,"for_user": Json,"id": string,"label": string,"max_uses": number,"note": string,"revoke_reason": string,"revoked_at": string,"reward": Json,"starts_at": string,"state": string,"total": number,"uses": number
            }[]
                           },
"admin_conn_blocks":
{ Args: Record<PropertyKey, never>; Returns: {
              "blocked_at": string,"expires_at": string,"game": string,"id": string,"ip": string,"lifted_at": string,"lifted_by_name": string,"lifted_via": string,"nick": string,"search": string,"server_id": string,"server_name": string,"status": string,"steam_id": string
            }[]
                           },
"admin_cover_clear":
{ Args: { "p_reason": string,"p_user": string }; Returns: string
                           },
"admin_create_demo_worker":
{ Args: { "p_name": string }; Returns: {
              "id": string,"token": string
            }[]
                           },
"admin_create_server":
{ Args: { "p_allowed_ip"?: string,"p_connect_address"?: string,"p_license_expires_at"?: string,"p_mode"?: string,"p_name": string,"p_panel_server_id"?: string,"p_region"?: string,"p_tv_port"?: number }; Returns: {
              "id": string,"token": string
            }[]
                           },
"admin_custom_clear":
{ Args: { "p_id": string,"p_reason": string,"p_user": string }; Returns: Json
                           },
"admin_delete_mix":
{ Args: { "p_elo": string,"p_match": string }; Returns: Json
                           },
"admin_demo_retry":
{ Args: { "p_match": string }; Returns: undefined
                           },
"admin_email_domain_accounts":
{ Args: Record<PropertyKey, never>; Returns: {
              "alias": string,"banned": boolean,"confirmed": boolean,"created_at": string,"domain": string,"email": string,"player_id": string,"user_id": string
            }[]
                           },
"admin_email_domain_block":
{ Args: { "p_domain": string,"p_reason"?: string }; Returns: {
              "blocked": boolean,
"created_at": string,
"domain": string,
"reason": string | null,
"source": string,
"updated_at": string,
"updated_by": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "email_domain_blocks"
        isOneToOne: true
        isSetofReturn: false
      } },
"admin_email_domain_unblock":
{ Args: { "p_domain": string }; Returns: Json
                           },
"admin_grant_streamer":
{ Args: { "p_user": string }; Returns: undefined
                           },
"admin_ip_range_accounts":
{ Args: { "p_range": string }; Returns: {
              "alias": string,"banned": boolean,"ips": number,"last_seen_at": string,"player_id": string,"sources": (string)[],"user_id": string
            }[]
                           },
"admin_item_grant":
{ Args: { "p_item": string,"p_note"?: string,"p_user": string }; Returns: undefined
                           },
"admin_item_revoke":
{ Args: { "p_item": string,"p_reason": string,"p_user": string }; Returns: undefined
                           },
"admin_name_blocked":
{ Args: { "p": string }; Returns: string
                           },
"admin_pcw_bans":
{ Args: { "p_active"?: boolean,"p_order"?: string,"p_page"?: number,"p_per"?: number,"p_q"?: string,"p_sort"?: string }; Returns: Json
                           },
"admin_player_ips":
{ Args: { "p_player": string }; Returns: {
              "first_seen_at": string,"ip": string,"last_nick": string,"last_seen_at": string,"others": Json,"others_unlinked": number,"steam_id": string,"times": number
            }[]
                           },
"admin_player_verify":
{ Args: { "p_kind": string,"p_note"?: string,"p_player": string }; Returns: undefined
                           },
"admin_points_accounts":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_q"?: string,"p_sort"?: string,"p_vip"?: boolean }; Returns: {
              "alias": string,"balance": number,"cover_url": string,"earned": number,"granted": number,"items": number,"mixes": number,"nick": string,"player_id": string,"spent": number,"total": number,"user_id": string,"vip": boolean,"vip_balance": number,"vip_earned": number,"vip_granted": number,"vip_spent": number
            }[]
                           },
"admin_points_grant":
{ Args: { "p_amount": number,"p_currency"?: string,"p_reason": string,"p_user": string }; Returns: string
                           },
"admin_redeem_attempts":
{ Args: { "p_limit"?: number }; Returns: Json
                           },
"admin_redemption_revert":
{ Args: { "p_reason": string,"p_redemption": string }; Returns: undefined
                           },
"admin_regenerate_hud_key":
{ Args: { "p_server": string }; Returns: string
                           },
"admin_remove_steam":
{ Args: { "p_steam": string }; Returns: undefined
                           },
"admin_remove_steam_account":
{ Args: { "p_player": string,"p_reason": string }; Returns: undefined
                           },
"admin_revoke_streamer":
{ Args: { "p_user": string }; Returns: undefined
                           },
"admin_set_game_enabled":
{ Args: { "p_enabled": boolean,"p_game": string }; Returns: Json
                           },
"admin_set_primary_steam":
{ Args: { "p_steam": string }; Returns: undefined
                           },
"admin_set_server_hud":
{ Args: { "p_enabled": boolean,"p_port": number,"p_server": string }; Returns: undefined
                           },
"admin_set_steam_account":
{ Args: { "p_player": string,"p_reason": string,"p_steam": string }; Returns: undefined
                           },
"admin_shop_item_update":
{ Args: { "p_changes": Json,"p_item": string }; Returns: Json
                           },
"admin_users":
{ Args: { "p_q"?: string }; Returns: {
              "id": string,"player_id": string,"player_steam_id": string,"role": string,"tag": string,"tag_changed_at": string
            }[]
                           },
"admin_vip_grant":
{ Args: { "p_lifetime"?: boolean,"p_months"?: number,"p_note"?: string,"p_until"?: string,"p_user": string }; Returns: string
                           },
"admin_vip_revoke":
{ Args: { "p_reason": string,"p_user": string }; Returns: number
                           },
"admin_vpn_accounts":
{ Args: Record<PropertyKey, never>; Returns: {
              "alias": string,"category": string,"excepted": boolean,"first_seen_at": string,"ip": string,"last_seen_at": string,"player_id": string,"source": string,"times": number,"user_id": string
            }[]
                           },
"admin_vpn_block_log":
{ Args: Record<PropertyKey, never>; Returns: {
              "action": string,"alias": string,"category": string,"created_at": string,"id": number,"ip": string,"player_id": string,"source": string,"user_id": string
            }[]
                           },
"admin_vpn_config_set":
{ Args: { "p_block_relays": boolean,"p_mode": string }; Returns: Json
                           },
"admin_vpn_exception_add":
{ Args: { "p_note"?: string,"p_player"?: string,"p_user"?: string }; Returns: string
                           },
"admin_vpn_exception_remove":
{ Args: { "p_id": string }; Returns: undefined
                           },
"admin_vpn_exceptions":
{ Args: Record<PropertyKey, never>; Returns: {
              "alias": string,"created_at": string,"created_by_alias": string,"id": string,"note": string,"player_id": string,"user_id": string
            }[]
                           },
"admin_vpn_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_vpn_status":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"alias_check":
{ Args: { "p_tag": string }; Returns: string
                           },
"approve_steam_request":
{ Args: { "p_id": number }; Returns: undefined
                           },
"ban_active_for":
{ Args: { "p_game"?: string,"p_steam": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"created_by_name": string | null,
"created_by_role": string | null,
"created_by_steam": string | null,
"description": string | null,
"evades": string | null,
"expires_at": string | null,
"game": string | null,
"id": string,
"lift_reason": string | null,
"lifted_at": string | null,
"lifted_by": string | null,
"lifted_by_name": string | null,
"lifted_by_steam": string | null,
"nick": string | null,
"player_id": string | null,
"reason": string,
"reason_code": string | null,
"replaced_by": string | null,
"server_id": string | null,
"source": string,
"steam_id": string | null,
"updated_at": string,
"updated_by": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "bans"
        isOneToOne: false
        isSetofReturn: true
      } },
"ban_active_target":
{ Args: { "p_game"?: string,"p_player": string,"p_steam": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"created_by_name": string | null,
"created_by_role": string | null,
"created_by_steam": string | null,
"description": string | null,
"evades": string | null,
"expires_at": string | null,
"game": string | null,
"id": string,
"lift_reason": string | null,
"lifted_at": string | null,
"lifted_by": string | null,
"lifted_by_name": string | null,
"lifted_by_steam": string | null,
"nick": string | null,
"player_id": string | null,
"reason": string,
"reason_code": string | null,
"replaced_by": string | null,
"server_id": string | null,
"source": string,
"steam_id": string | null,
"updated_at": string,
"updated_by": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "bans"
        isOneToOne: false
        isSetofReturn: true
      } },
"ban_compose_reason":
{ Args: { "p_code": string,"p_description": string }; Returns: string
                           },
"ban_create":
{ Args: { "p_description": string,"p_expires": string,"p_game"?: string | null,"p_player": string,"p_reason_code": string,"p_steam": string }; Returns: string
                           },
"ban_in_game":
{ Args: { "p_ban_game": string,"p_game": string }; Returns: boolean
                           },
"ban_insert":
{ Args: { "p_by": string,"p_by_name": string,"p_by_steam": string,"p_description"?: string,"p_expires": string,"p_game"?: string,"p_nick": string,"p_player": string,"p_reason": string,"p_reason_code"?: string,"p_server": string,"p_source": string,"p_steam": string }; Returns: string
                           },
"ban_ip_parse":
{ Args: { "p": string }; Returns: unknown
                           },
"ban_lift":
{ Args: { "p_id": string,"p_reason": string }; Returns: undefined
                           },
"ban_owner":
{ Args: { "p_player": string,"p_steam": string }; Returns: string
                           },
"ban_reason_label":
{ Args: { "p_code": string }; Returns: string
                           },
"ban_steams":
{ Args: { "p_player": string,"p_steam": string }; Returns: (string)[]
                           },
"ban_support_count":
{ Args: { "p_player": string,"p_steam": string }; Returns: number
                           } |
{ Args: { "p_steam": string }; Returns: number
                           },
"ban_support_quota":
{ Args: { "p_game"?: string | null,"p_player": string,"p_steam": string }; Returns: Json
                           },
"ban_target_steam":
{ Args: { "p_player": string,"p_steam": string }; Returns: string
                           },
"ban_unix":
{ Args: { "p_expires": string }; Returns: number
                           },
"ban_update":
{ Args: { "p_description": string,"p_expires": string,"p_id": string,"p_permanent"?: boolean,"p_reason_code": string }; Returns: undefined
                           },
"blocked_names_hits":
{ Args: Record<PropertyKey, never>; Returns: {
              "id": string,"kind": string,"name": string,"word": string
            }[]
                           },
"bogota_today":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"bogota_week_start":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"booking_abandon":
{ Args: { "p_booking": string,"p_reason": string,"p_side": number }; Returns: undefined
                           },
"booking_after_veto":
{ Args: { "p_match": string }; Returns: undefined
                           },
"booking_assign":
{ Args: { "p_booking": string }; Returns: boolean
                           },
"booking_close":
{ Args: { "p_booking": string,"p_reason": string,"p_status": string }; Returns: undefined
                           },
"booking_emit":
{ Args: { "p_booking": string }; Returns: undefined
                           },
"booking_enqueue":
{ Args: { "p_booking": string,"p_first"?: boolean }; Returns: undefined
                           },
"booking_map":
{ Args: { "p_booking": string }; Returns: string
                           },
"booking_poll_text":
{ Args: { "p_booking": string }; Returns: string
                           },
"booking_report":
{ Args: { "p_booking": string,"p_data": string,"p_event": string,"p_server": string }; Returns: boolean
                           },
"booking_start_wait":
{ Args: { "p_booking": string,"p_delay"?: string }; Returns: undefined
                           },
"booking_tick":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"booking_title":
{ Args: { "p_match": string }; Returns: string
                           },
"booking_users":
{ Args: { "p_booking": string }; Returns: (string)[]
                           },
"can_manage_event":
{ Args: { "p_event": string }; Returns: boolean
                           },
"can_own_event":
{ Args: { "p_event": string }; Returns: boolean
                           },
"can_see_match_server":
{ Args: { "p_match": string }; Returns: boolean
                           },
"can_use_item":
{ Args: { "p_item": string,"p_user": string }; Returns: boolean
                           },
"can_watch_tv":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"cancel_pcw_match":
{ Args: { "p_match": string }; Returns: undefined
                           },
"cancel_pcw_post":
{ Args: { "p_post": string }; Returns: undefined
                           },
"cancel_steam_unlink":
{ Args: { "p_steam": string }; Returns: undefined
                           },
"claim_with_code":
{ Args: { "p_code": string,"p_nick"?: string,"p_steam": string,"p_token": string }; Returns: Json
                           },
"clip_archive_due":
{ Args: { "p_days"?: number,"p_limit"?: number,"p_token": string }; Returns: {
              "clip_id": string,"video_key": string
            }[]
                           },
"clip_archive_mark":
{ Args: { "p_clip": string,"p_token": string }; Returns: boolean
                           },
"clip_discord_mark":
{ Args: { "p_clip": string,"p_message_id": string,"p_token": string }; Returns: boolean
                           },
"clip_discord_pending":
{ Args: { "p_limit"?: number,"p_token": string,"p_top"?: number }; Returns: Json
                           },
"clip_featured_set":
{ Args: { "p_clips": (string)[],"p_mode": string }; Returns: Json
                           },
"clip_force":
{ Args: { "p_clip": string }; Returns: string
                           },
"clip_my_featured":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"clip_r2_evict_due":
{ Args: { "p_limit"?: number,"p_token": string }; Returns: {
              "clip_id": string,"video_key": string
            }[]
                           },
"clip_r2_evicted":
{ Args: { "p_clips": (string)[],"p_token": string }; Returns: number
                           },
"clip_rank_player_steams":
{ Args: { "p_player": string }; Returns: (string)[]
                           },
"clip_rank_refresh":
{ Args: { "p_matches": (string)[] }; Returns: undefined
                           },
"clip_rank_refresh_steams":
{ Args: { "p_steams": (string)[] }; Returns: undefined
                           },
"clip_reject":
{ Args: { "p_clip": string,"p_reason"?: string }; Returns: string
                           },
"clip_render_claim":
{ Args: { "p_token": string }; Returns: Json
                           },
"clip_render_done":
{ Args: { "p_bytes": number,"p_clip": string,"p_drive_id"?: string,"p_key": string,"p_seconds": number,"p_token": string }; Returns: boolean
                           },
"clip_render_fail":
{ Args: { "p_clip": string,"p_error": string,"p_final"?: boolean,"p_token": string }; Returns: string
                           },
"clip_reprocess":
{ Args: { "p_clip": string }; Returns: string
                           },
"clip_review_ok":
{ Args: { "p_clip": string }; Returns: boolean
                           },
"clip_set_config":
{ Args: { "p_per_match": number,"p_per_player": number,"p_post_seconds": number,"p_pre_seconds": number,"p_priorities": Json,"p_split_gap_seconds": number,"p_vip_per_match"?: number }; Returns: undefined
                           },
"clip_set_featured":
{ Args: { "p_max": number,"p_max_vip": number }; Returns: undefined
                           },
"clip_trash_done":
{ Args: { "p_id": number,"p_token": string }; Returns: boolean
                           },
"clip_trash_list":
{ Args: { "p_limit"?: number,"p_token": string }; Returns: {
              "created_at": string,"id": number,"video_drive_id": string,"video_key": string
            }[]
                           },
"clip_type":
{ Args: { "p_clutch_vs": number,"p_kills": number,"p_priorities": Json,"p_won": boolean }; Returns: string
                           },
"clip_unforce":
{ Args: { "p_clip": string }; Returns: boolean
                           },
"clip_unreject":
{ Args: { "p_clip": string }; Returns: string
                           },
"clips_notify_detected":
{ Args: { "p_match": string }; Returns: undefined
                           },
"code_account":
{ Args: { "p_user": string }; Returns: Json
                           },
"code_normalize":
{ Args: { "p_code": string }; Returns: string
                           },
"code_random12":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"code_redeem":
{ Args: { "p_code": string,"p_ip"?: unknown }; Returns: Json
                           },
"code_reward_json":
{ Args: { "p_amount": number,"p_days": number,"p_item": string,"p_reward": string }; Returns: Json
                           },
"code_state":
{ Args: { "c": Database["public"]['Tables']["redeem_codes"]['Row'] }; Returns: string
                           },
"comment_blocked_word":
{ Args: { "p": string }; Returns: string
                           },
"conn_block_lift":
{ Args: { "p_id": string }; Returns: undefined
                           },
"conn_block_staff":
{ Args: { "p_steam": string }; Returns: {
              "name": string,"user_id": string
            }[]
                           },
"cosmetic_json":
{ Args: { "p_item": string }; Returns: Json
                           },
"crash_min_rounds":
{ Args: { "p_max_rounds": number }; Returns: number
                           },
"create_claim_code":
{ Args: Record<PropertyKey, never>; Returns: {
              "code": string,"expires_at": string
            }[]
                           },
"create_demo_worker_token":
{ Args: { "p_name": string }; Returns: string
                           },
"create_pcw_post":
{ Args: { "p_best_of": number,"p_game"?: string,"p_guests": (string)[],"p_map_pool"?: (string)[],"p_maps": string,"p_name": string,"p_note": string,"p_players": (string)[],"p_starts_at": string,"p_team"?: string }; Returns: string
                           },
"create_render_worker_token":
{ Args: { "p_name": string }; Returns: string
                           },
"create_server_token":
{ Args: { "p_name": string }; Returns: string
                           },
"csgo_inventory_public":
{ Args: { "p_user": string }; Returns: boolean
                           },
"csgo_item_cost":
{ Args: { "p_item": string,"p_user": string }; Returns: number
                           },
"csgo_item_stickers":
{ Args: { "p_item": string,"p_user": string }; Returns: Json
                           },
"csgo_loadout_snapshot":
{ Args: { "p_user": string }; Returns: Json
                           },
"csgo_preset_apply":
{ Args: { "p_id": string }; Returns: Json
                           },
"csgo_preset_delete":
{ Args: { "p_id": string }; Returns: undefined
                           },
"csgo_preset_item":
{ Args: { "p_item": string,"p_user": string }; Returns: Json
                           },
"csgo_preset_json":
{ Args: { "p": Database["public"]['Tables']["game_loadout_presets"]['Row'] }; Returns: Json
                           },
"csgo_preset_name":
{ Args: { "p_name": string }; Returns: string
                           },
"csgo_preset_rename":
{ Args: { "p_id": string,"p_name": string }; Returns: Json
                           },
"csgo_preset_save":
{ Args: { "p_player": string | null,"p_name": string }; Returns: Json
                           },
"csgo_presets":
{ Args: { "p_page"?: number,"p_per"?: number,"p_sort"?: string }; Returns: Json
                           },
"csgo_visible_loadout":
{ Args: { "p_user": string }; Returns: Json
                           },
"csstv_after_ingest":
{ Args: { "p": Json,"p_match": string,"p_source": string }; Returns: undefined
                           },
"csstv_auth":
{ Args: { "p_token": string }; Returns: string
                           },
"csstv_ban_add":
{ Args: { "p_admin_name": string,"p_admin_steam": string,"p_minutes": number,"p_nick": string,"p_reason": string,"p_steam": string,"p_token": string }; Returns: Json
                           },
"csstv_ban_check":
{ Args: { "p_steam": string,"p_token": string }; Returns: Json
                           },
"csstv_ban_check_ip":
{ Args: { "p_ip": string,"p_steam": string,"p_token": string }; Returns: Json
                           },
"csstv_ban_ip_add":
{ Args: { "p_admin_name": string,"p_admin_steam": string,"p_ban_id"?: string,"p_ip": string,"p_minutes": number,"p_reason": string,"p_token": string }; Returns: Json
                           },
"csstv_ban_ip_lift":
{ Args: { "p_admin_name": string,"p_admin_steam": string,"p_ip": string,"p_token": string }; Returns: Json
                           },
"csstv_ban_ips_active":
{ Args: { "p_token": string }; Returns: Json
                           },
"csstv_ban_ips_compact":
{ Args: { "p_token": string }; Returns: string
                           },
"csstv_ban_lift":
{ Args: { "p_admin_name": string,"p_admin_steam": string,"p_steam": string,"p_token": string }; Returns: Json
                           },
"csstv_ban_list":
{ Args: { "p_token": string }; Returns: string
                           },
"csstv_ban_list_clean":
{ Args: { "p": string,"p_len": number }; Returns: string
                           },
"csstv_bans_compact":
{ Args: { "p_token": string }; Returns: string
                           },
"csstv_bans_since":
{ Args: { "p_cursor"?: string,"p_token": string }; Returns: Json
                           },
"csstv_check_token":
{ Args: { "p_token": string }; Returns: Record<string, unknown>
                           },
"csstv_clips_save":
{ Args: { "p": Json,"p_match": string }; Returns: undefined
                           },
"csstv_conn_block_add":
{ Args: { "p_ip": string,"p_minutes": number,"p_nick": string,"p_steam": string,"p_token": string }; Returns: string
                           },
"csstv_conn_block_lift":
{ Args: { "p_id": string,"p_steam": string,"p_token": string }; Returns: string
                           },
"csstv_conn_block_list":
{ Args: { "p_steam": string,"p_token": string }; Returns: string
                           },
"csstv_conn_block_poll":
{ Args: { "p_token": string }; Returns: string
                           },
"csstv_connections":
{ Args: { "p_attempts"?: Json,"p_seen"?: Json,"p_token": string }; Returns: Json
                           },
"csstv_ingest":
{ Args: { "p": Json,"p_server": string }; Returns: string
                           },
"csstv_ingest_base":
{ Args: { "p": Json,"p_server": string }; Returns: string
                           },
"csstv_ip":
{ Args: { "p": string }; Returns: unknown
                           },
"csstv_jcounts":
{ Args: { "p": Json }; Returns: Json
                           },
"csstv_jint":
{ Args: { "j": Json,"k": string,"p_max"?: number }; Returns: number
                           },
"csstv_jint_null":
{ Args: { "k": string,"p": Json,"p_max": number }; Returns: number
                           },
"csstv_license":
{ Args: { "p_token": string,"p_version"?: string }; Returns: Json
                           },
"csstv_link_game":
{ Args: { "p_code": string,"p_game": string,"p_side_a": number }; Returns: boolean
                           },
"csstv_link_game_base":
{ Args: { "p_code": string,"p_game": string,"p_side_a": number }; Returns: boolean
                           },
"csstv_live_upsert":
{ Args: { "p": Json,"p_server": string,"p_uid": string }; Returns: undefined
                           },
"csstv_loadout":
{ Args: { "p_steam": string,"p_token": string }; Returns: (string)[]
                           },
"csstv_loadout_set":
{ Args: { "p_item": string,"p_slot": string,"p_steam": string,"p_token": string }; Returns: (string)[]
                           },
"csstv_match_extra":
{ Args: { "p": Json,"p_match": string }; Returns: undefined
                           },
"csstv_match_lookup":
{ Args: { "p_code": string,"p_token": string }; Returns: string
                           },
"csstv_mm_password":
{ Args: { "p_kind": string,"p_lobby"?: string,"p_password": string,"p_token": string,"p_uid": string }; Returns: boolean
                           },
"csstv_mm_poll":
{ Args: { "p_state"?: string,"p_token": string,"p_version"?: string }; Returns: string
                           },
"csstv_mm_report":
{ Args: { "p_data"?: string,"p_event": string,"p_lobby": string,"p_token": string }; Returns: boolean
                           },
"csstv_ncdf":
{ Args: { "x": number }; Returns: number
                           },
"csstv_new_link_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"csstv_npdf":
{ Args: { "x": number }; Returns: number
                           },
"csstv_rating":
{ Args: { "deaths": number,"k1": number,"k2": number,"k3": number,"k4": number,"k5": number,"kills": number,"rounds": number }; Returns: number
                           },
"csstv_request_ip":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"csstv_stattrak":
{ Args: { "p_kills": Json,"p_steam": string,"p_token": string }; Returns: undefined
                           },
"csstv_steam0":
{ Args: { "p_s64": string }; Returns: string
                           },
"csstv_steam2":
{ Args: { "p": string }; Returns: string
                           },
"csstv_steam64":
{ Args: { "p": string }; Returns: string
                           },
"csstv_web_nick":
{ Args: { "p_steam": string,"p_token": string }; Returns: Json
                           },
"csstv_whois":
{ Args: { "p_online"?: string,"p_query"?: string,"p_steam"?: string,"p_token": string }; Returns: Json
                           },
"custom_cosmetic_clear":
{ Args: { "p_by": string,"p_id": string,"p_why": string }; Returns: {
              "animated": boolean,
"cleared_at": string | null,
"cleared_by": string | null,
"cleared_reason": string | null,
"created_at": string,
"currency": string,
"id": string,
"kind": string,
"poster_url": string | null,
"price": number,
"url": string,
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "custom_cosmetics"
        isOneToOne: true
        isSetofReturn: false
      } },
"custom_cosmetic_delete":
{ Args: { "p_id": string }; Returns: Json
                           },
"custom_cosmetic_json":
{ Args: { "p_id": string }; Returns: Json
                           },
"custom_cosmetic_set":
{ Args: { "p_animated": boolean,"p_kind": string,"p_poster": string,"p_price": number,"p_url": string }; Returns: Json
                           },
"demo_auth":
{ Args: { "p_token": string }; Returns: string
                           },
"demo_evict":
{ Args: { "p_keys": (string)[],"p_token": string }; Returns: number
                           },
"demo_expire":
{ Args: { "p_days"?: number,"p_token": string }; Returns: number
                           },
"demo_fallback":
{ Args: { "p_reason"?: string,"p_token": string,"p_uid": string }; Returns: string
                           },
"demo_mark":
{ Args: { "p_key"?: string,"p_result": string,"p_size"?: number,"p_token": string,"p_uid": string }; Returns: string
                           },
"demo_pending":
{ Args: { "p_limit"?: number,"p_token": string,"p_via"?: string }; Returns: {
              "attempts": number,"external_id": string,"map": string,"panel_server_id": string,"panel_url": string,"played_at": string,"score1": number,"score2": number,"server_name": string,"status": string
            }[]
                           },
"draft_add_sub":
{ Args: { "p_event": string,"p_player": string,"p_team": string }; Returns: undefined
                           },
"draft_apply_pick":
{ Args: { "p_auto": boolean,"p_event": string,"p_player": string }; Returns: undefined
                           },
"draft_assign":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_auto_pick":
{ Args: { "p_event": string,"p_pot": string }; Returns: string
                           },
"draft_banned":
{ Args: { "p_game"?: string,"p_player": string }; Returns: boolean
                           },
"draft_captain_answer":
{ Args: { "p_accept": boolean,"p_event": string }; Returns: undefined
                           },
"draft_captain_drop":
{ Args: { "p_event": string,"p_player": string,"p_status": string }; Returns: undefined
                           },
"draft_close":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_close_signup":
{ Args: { "p_event": string }; Returns: string
                           },
"draft_configure":
{ Args: { "p_captain_hours"?: number,"p_event": string,"p_max_teams"?: number,"p_mode"?: string,"p_pot_size"?: number,"p_scheduled_at"?: string,"p_signup_closes_at"?: string,"p_subs_seconds"?: number,"p_turn_seconds"?: number }; Returns: undefined
                           },
"draft_do_close":
{ Args: { "p_event": string }; Returns: string
                           },
"draft_drop_banned":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_eligible":
{ Args: { "p_game"?: string }; Returns: {
              "player_id": string,"user_id": string
            }[]
                           },
"draft_eligible_count":
{ Args: { "p_game"?: string }; Returns: number
                           },
"draft_event_json":
{ Args: { "p_event": string }; Returns: Json
                           },
"draft_extend_signup":
{ Args: { "p_event": string,"p_until": string }; Returns: undefined
                           },
"draft_finish":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_free_players":
{ Args: { "p_event": string }; Returns: string[]
                           },
"draft_invite_captains":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_invite_new":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"draft_make_ready":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_manager":
{ Args: { "p_event": string }; Returns: boolean
                           },
"draft_my_player":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"draft_next_turn":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_open":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_open_subs":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_pause":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_pick":
{ Args: { "p_event": string,"p_player": string }; Returns: undefined
                           },
"draft_pick_sub":
{ Args: { "p_event": string,"p_player": string }; Returns: undefined
                           },
"draft_pot_each":
{ Args: { "p_count": number,"p_pot_size": number,"p_teams": number }; Returns: number
                           },
"draft_preview":
{ Args: { "p_event": string }; Returns: Json
                           },
"draft_resize":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_resume":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_scores":
{ Args: { "p_event": string }; Returns: {
              "elo": number,"mixes": number,"nick": string,"place": number,"player_id": string,"rating": number,"rating_adj": number,"score": number
            }[]
                           },
"draft_set_category":
{ Args: { "p_category": string,"p_event": string,"p_player": string }; Returns: undefined
                           },
"draft_signup":
{ Args: { "p_accept": boolean,"p_event": string }; Returns: string
                           },
"draft_start":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_state":
{ Args: { "p_event": string }; Returns: Json
                           },
"draft_subs_done":
{ Args: { "p_event": string }; Returns: boolean
                           },
"draft_sync_captains":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_sync_invites":
{ Args: { "p_event": string }; Returns: undefined
                           },
"draft_team_count":
{ Args: { "p_count": number,"p_event": string }; Returns: number
                           },
"draft_tick":
{ Args: { "p_event"?: string }; Returns: number
                           },
"draft_turn_info":
{ Args: { "p_teams": number,"p_turn": number }; Returns: Record<string, unknown>
                           },
"elo_add_adjustment":
{ Args: { "p_at"?: string,"p_delta": number,"p_game"?: string,"p_reason": string,"p_steam_ids": (string)[] }; Returns: number
                           },
"elo_adjust_players":
{ Args: { "p_delta": number,"p_game"?: string,"p_players": (string)[],"p_reason": string,"p_set_elo": number }; Returns: {
              "adjustment_id": number,"elo_after": number,"elo_before": number,"nick": string,"player_id": string
            }[]
                           },
"elo_after_attach":
{ Args: { "p_steam": string }; Returns: undefined
                           },
"elo_apply_adjustment":
{ Args: { "p_delta": number,"p_steam_id": string }; Returns: undefined
                           },
"elo_apply_adjustment_row":
{ Args: { "p_id": number }; Returns: undefined
                           },
"elo_apply_match":
{ Args: { "p_match": string }; Returns: undefined
                           },
"elo_apply_match_base":
{ Args: { "p_match": string }; Returns: undefined
                           },
"elo_apply_set":
{ Args: { "p_elo": number,"p_steam_id": string }; Returns: undefined
                           },
"elo_crash_apply":
{ Args: { "p_match": string }; Returns: undefined
                           },
"elo_crash_discard":
{ Args: { "p_match": string }; Returns: undefined
                           },
"elo_key":
{ Args: { "p_steam": string }; Returns: string
                           },
"elo_key_game":
{ Args: { "p_game": string,"p_steam": string }; Returns: string
                           },
"elo_level":
{ Args: { "p_elo": number }; Returns: number
                           },
"elo_min_for":
{ Args: { "p_match": string }; Returns: number
                           },
"elo_recompute_all":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"elo_recompute_player":
{ Args: { "p_from"?: (string)[],"p_key": string }; Returns: number
                           },
"elo_recompute_player_base":
{ Args: { "p_from"?: (string)[],"p_key": string }; Returns: number
                           },
"elo_recompute_request":
{ Args: { "p_reason": string }; Returns: undefined
                           },
"elo_recompute_run":
{ Args: { "p_id": number }; Returns: Json
                           },
"elo_recompute_status":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"elo_recompute_take":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"elo_remove_adjustment":
{ Args: { "p_id": number }; Returns: undefined
                           },
"elo_season_event":
{ Args: { "p_close": boolean,"p_season": string }; Returns: undefined
                           },
"elo_season_event_key":
{ Args: { "p_close": boolean,"p_key": string,"p_season": string }; Returns: undefined
                           },
"elo_set_config":
{ Args: { "p_base": number,"p_bonus_factor": number,"p_bonus_max": number,"p_floor": number,"p_full_pct"?: number,"p_min_delta"?: number,"p_min_pct"?: number,"p_mult_loss_max"?: number,"p_mult_loss_min"?: number,"p_mult_win_max"?: number,"p_mult_win_min"?: number,"p_recompute"?: boolean,"p_start_elo": number,"p_team_cap"?: number }; Returns: number
                           },
"elo_simulate":
{ Args: { "p_base": number,"p_bonus_factor": number,"p_bonus_max": number,"p_floor": number,"p_full_pct": number,"p_min_pct": number,"p_start_elo": number }; Returns: {
              "abs_delta": number,"changed": boolean,"delta": number,"elo_after": number,"elo_before": number,"matches_after": number,"matches_before": number,"name": string,"player_id": string,"search": string,"steam_id": string
            }[]
                           },
"elo_weight":
{ Args: { "p_full_pct": number,"p_min_pct": number,"p_rounds": number,"p_total": number }; Returns: number
                           },
"email_domain_blocked":
{ Args: { "p_email": string }; Returns: boolean
                           },
"email_domain_of":
{ Args: { "p_email": string }; Returns: string
                           },
"event_award_calculable":
{ Args: { "p_award": string,"p_event": string }; Returns: boolean
                           },
"event_award_candidates":
{ Args: { "p_award": string,"p_event": string }; Returns: {
              "adr": number,"kills": number,"maps": number,"player_id": string,"rating": number,"suggested": boolean,"team_id": string,"value": number
            }[]
                           },
"event_award_clear":
{ Args: { "p_award": string,"p_event": string }; Returns: undefined
                           },
"event_award_pick":
{ Args: { "p_award": string,"p_clip"?: string,"p_event": string,"p_player": string }; Returns: string
                           },
"event_award_stats":
{ Args: { "p_event": string }; Returns: {
              "adr": number,"award": string,"kills": number,"maps": number,"player_id": string,"rating": number,"team_id": string,"value": number
            }[]
                           },
"event_build_double":
{ Args: { "p_cfg": Json,"p_event": string,"p_teams": (string)[] }; Returns: undefined
                           },
"event_build_group_double":
{ Args: { "p_cfg": Json,"p_event": string,"p_teams": (string)[] }; Returns: undefined
                           },
"event_build_groups":
{ Args: { "p_cfg": Json,"p_event": string,"p_teams": (string)[] }; Returns: undefined
                           },
"event_build_ko":
{ Args: { "p_cfg": Json,"p_event": string,"p_phase": number,"p_teams": (string)[] }; Returns: undefined
                           },
"event_config":
{ Args: { "p_config": Json,"p_template": string }; Returns: Json
                           },
"event_config_pick":
{ Args: { "p_defaults": Json,"p_given": Json }; Returns: Json
                           },
"event_create_historic_team":
{ Args: { "p_event": string,"p_name": string,"p_tag": string }; Returns: string
                           },
"event_draw":
{ Args: { "p_event": string }; Returns: (string)[]
                           },
"event_engine_on":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"event_final_places":
{ Args: { "p_event": string }; Returns: {
              "place": number,"team_id": string,"tier": string
            }[]
                           },
"event_game":
{ Args: { "p_event": string }; Returns: string
                           },
"event_generate":
{ Args: { "p_event": string }; Returns: undefined
                           },
"event_group_clashes":
{ Args: { "p_event": string,"p_seeds": (string)[] }; Returns: number
                           },
"event_group_double_team":
{ Args: { "p_event": string,"p_grp": number,"p_place": number }; Returns: string
                           },
"event_group_order":
{ Args: { "p_event": string,"p_grp": number }; Returns: {
              "place": number,"team_id": string,"tied": boolean
            }[]
                           },
"event_group_qualifiers":
{ Args: { "p_event": string }; Returns: (string)[]
                           },
"event_max_bo":
{ Args: { "p_config": Json }; Returns: number
                           },
"event_pins_sync":
{ Args: { "p_event": string }; Returns: undefined
                           },
"event_progress":
{ Args: { "p_event": string }; Returns: undefined
                           },
"event_propagate_dead":
{ Args: { "p_event": string }; Returns: undefined
                           },
"event_quiet":
{ Args: { "p_event": string }; Returns: boolean
                           },
"event_ref":
{ Args: { "p_event": string }; Returns: Json
                           },
"event_register":
{ Args: { "p_active": (string)[],"p_event": string,"p_start_stage"?: number,"p_subs"?: (string)[],"p_team": string }; Returns: undefined
                           },
"event_register_historic":
{ Args: { "p_event": string,"p_names": (string)[],"p_players": (string)[],"p_start_stage"?: number,"p_team": string }; Returns: undefined
                           },
"event_reset":
{ Args: { "p_event": string }; Returns: undefined
                           },
"event_resolve_tie":
{ Args: { "p_event": string,"p_grp": number,"p_order": (string)[] }; Returns: undefined
                           },
"event_resubmit":
{ Args: { "p_event": string }; Returns: undefined
                           },
"event_review":
{ Args: { "p_approve": boolean,"p_event": string,"p_note"?: string }; Returns: undefined
                           },
"event_seed_order":
{ Args: { "s": number }; Returns: (number)[]
                           },
"event_seed_ranking":
{ Args: { "p_event": string }; Returns: (string)[]
                           },
"event_set_result":
{ Args: { "p_clear"?: boolean,"p_maps"?: Json,"p_match": string,"p_walkover_winner"?: string }; Returns: undefined
                           },
"event_swiss_phase":
{ Args: { "p_event": string,"p_phase": number }; Returns: undefined
                           },
"event_swiss_round":
{ Args: { "p_event": string,"p_phase": number }; Returns: undefined
                           },
"event_unregister":
{ Args: { "p_event": string,"p_team": string }; Returns: undefined
                           },
"event_unroute":
{ Args: { "p_match": string }; Returns: undefined
                           },
"event_visible":
{ Args: { "p_event": string }; Returns: boolean
                           },
"game_enabled":
{ Args: { "p_game": string }; Returns: boolean
                           },
"game_ranking":
{ Args: { "p_game": string,"p_limit"?: number,"p_offset"?: number }; Returns: {
              "elo": number,"matches": number,"nick": string,"peak_elo": number,"photo_url": string,"player_id": string,"pos": number
            }[]
                           },
"historic_team_can_edit":
{ Args: { "p_team": string }; Returns: boolean
                           },
"historic_team_set_logo":
{ Args: { "p_team": string,"p_url": string }; Returns: undefined
                           },
"historic_team_similar":
{ Args: { "p_game"?: string,"p_name": string }; Returns: {
              "kind": string,"logo_url": string,"name": string,"tag": string,"team_id": string
            }[]
                           },
"historic_team_update":
{ Args: { "p_name": string,"p_tag": string,"p_team": string }; Returns: undefined
                           },
"hud_new_key":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"hud_relay_config":
{ Args: { "p_seen"?: Json,"p_sessions"?: Json,"p_token": string }; Returns: Json
                           },
"hud_streamer_new_token":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"hud_streaming":
{ Args: { "p_server": string }; Returns: Json
                           },
"ingest_server_chunk":
{ Args: { "p_data": string,"p_part": number,"p_token": string,"p_total": number,"p_uid": string }; Returns: string
                           },
"ingest_server_match":
{ Args: { "p_payload": Json,"p_token": string }; Returns: string
                           },
"ip_ban_match":
{ Args: { "p_game"?: string,"p_ip": unknown,"p_player": string,"p_user": string }; Returns: {
              "ban_id": string,"expires_at": string,"id": string,"ip": unknown,"reason": string
            }[]
                           },
"ip_banned":
{ Args: { "p_ip": unknown }; Returns: boolean
                           },
"ip_banned_for":
{ Args: { "p_game"?: string,"p_ip": unknown,"p_user": string }; Returns: boolean
                           },
"ip_text":
{ Args: { "p": unknown }; Returns: string
                           },
"ip_vpn_match":
{ Args: { "p_ip": unknown }; Returns: {
              "category": string,"source": string
            }[]
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_ip":
{ Args: { "p": string }; Returns: boolean
                           },
"is_match_captain":
{ Args: { "p_match": string }; Returns: boolean
                           },
"is_match_participant":
{ Args: { "p_match": string }; Returns: boolean
                           },
"is_moderator":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_organizer":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_steam64":
{ Args: { "p": string }; Returns: boolean
                           },
"is_support":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_team_captain":
{ Args: { "p_team": string }; Returns: boolean
                           },
"is_vip":
{ Args: { "p_user"?: string }; Returns: boolean
                           },
"item_mods_target":
{ Args: { "p_item": string,"p_user": string }; Returns: {
              "active": boolean,
"animated": boolean,
"collection": string,
"created_at": string,
"css_class": string | null,
"def_index": number | null,
"description": string | null,
"file": string | null,
"game": string | null,
"id": string,
"kind": string,
"name": string,
"paint_kit": number | null,
"price": number | null,
"rarity": string | null,
"rarity_rank": number | null,
"sort": number,
"sticker_kit": number | null,
"vip_only": boolean,
"vip_points_price": number | null,
"vip_price": number | null,
"vip_reward": boolean,
"weapon": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "shop_items"
        isOneToOne: true
        isSetofReturn: false
      } },
"link_steam_id":
{ Args: { "p_player": string,"p_steam": string }; Returns: undefined
                           },
"live_match_close":
{ Args: { "p_uid": string }; Returns: string
                           },
"loadout_set":
{ Args: { "p_game": string,"p_item": string,"p_seed": number,"p_slot": string,"p_user": string,"p_wear": number }; Returns: undefined
                           },
"loadout_user":
{ Args: { "p_steam": string,"p_token": string }; Returns: string
                           },
"manual_valores":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"map_pool_check":
{ Args: { "p_game"?: string,"p_min": number,"p_new": (string)[],"p_old": (string)[] }; Returns: undefined
                           },
"match_booking":
{ Args: { "p_match": string }; Returns: Json
                           },
"match_booking_action":
{ Args: { "p_action": string,"p_match": string,"p_minutes"?: number,"p_side"?: number }; Returns: undefined
                           },
"match_booking_release":
{ Args: { "p_match": string }; Returns: undefined
                           },
"match_can_connect":
{ Args: { "p_match": string }; Returns: boolean
                           },
"match_chat_can_write":
{ Args: { "p_match": string }; Returns: boolean
                           },
"match_favorite_set":
{ Args: { "p_match": string,"p_on": boolean }; Returns: undefined
                           },
"match_game_candidates":
{ Args: { "p_from"?: string,"p_limit"?: number,"p_map"?: string,"p_match": string,"p_offset"?: number,"p_server"?: string,"p_to"?: string }; Returns: {
              "approved": boolean,"game_id": string,"linked": boolean,"map": string,"played_at": string,"players": number,"registered": number,"score1": number,"score2": number,"server_name": string,"side1": number,"total": number
            }[]
                           },
"match_game_side":
{ Args: { "p_game": string,"p_match": string }; Returns: number
                           },
"match_link_code":
{ Args: { "p_match": string }; Returns: string
                           },
"match_map_date":
{ Args: { "p": string }; Returns: string
                           },
"match_map_pool":
{ Args: { "p_match": string }; Returns: {
              "active": boolean,
"game": string,
"image_url": string | null,
"mixes": boolean,
"name": string,
"position": number,
"versions": (string)[],
"veto_default": boolean
            }[]
                          SetofOptions: {
        from: "*"
        to: "map_pool"
        isOneToOne: false
        isSetofReturn: true
      } },
"match_my_side":
{ Args: { "p_match": string }; Returns: number
                           },
"match_rankable":
{ Args: { "p_match": string }; Returns: boolean
                           },
"match_ref":
{ Args: { "p_match": string }; Returns: Json
                           },
"match_report_state":
{ Args: { "p_match": string }; Returns: Json
                           },
"match_review_game":
{ Args: { "p_approve": boolean,"p_game": string }; Returns: undefined
                           },
"match_roster":
{ Args: { "p_match": string,"p_team": string }; Returns: string[]
                           },
"match_rounds":
{ Args: { "p_maps": Json }; Returns: (number)[]
                           },
"match_schedule":
{ Args: { "p_match": string,"p_server": string,"p_starts_at": string }; Returns: undefined
                           },
"match_search":
{ Args: { "p": Json,"p_limit"?: number,"p_offset"?: number,"p_order"?: string,"p_sort"?: string }; Returns: Json
                           },
"match_series_maps":
{ Args: { "p_match": string }; Returns: (string)[]
                           },
"match_set_maps":
{ Args: { "p_maps": Json,"p_match": string }; Returns: undefined
                           },
"match_set_played_at":
{ Args: { "p_at": string,"p_match": string }; Returns: undefined
                           },
"match_side_users":
{ Args: { "p_match": string,"p_side"?: number }; Returns: (string)[]
                           },
"match_start":
{ Args: { "p_match": string,"p_server": string,"p_wait"?: number }; Returns: string
                           },
"match_users":
{ Args: { "p_match": string }; Returns: (string)[]
                           },
"match_veto_done":
{ Args: { "p_match": string }; Returns: boolean
                           },
"medal_activate":
{ Args: { "p_id": string,"p_retro": boolean }; Returns: Json
                           },
"medal_archive":
{ Args: { "p_id": string }; Returns: undefined
                           },
"medal_copy_game":
{ Args: { "p_from": string,"p_to": string }; Returns: number
                           },
"medal_design":
{ Args: { "d": Database["public"]['Tables']["medal_definitions"]['Row'],"p_rank"?: number,"p_season"?: number }; Returns: Json
                           },
"medal_enqueue":
{ Args: { "p_players": (string)[] }; Returns: undefined
                           },
"medal_evaluate_now":
{ Args: { "p_players": (string)[] }; Returns: undefined
                           },
"medal_metric_values":
{ Args: { "p_aggregation": string,"p_filters": Json,"p_game"?: string,"p_metric": string,"p_players"?: (string)[] }; Returns: {
              "player_id": string,"value": number
            }[]
                           },
"medal_preview":
{ Args: { "p_aggregation": string,"p_filters": Json,"p_game"?: string,"p_metric": string,"p_target": number }; Returns: number
                           },
"medal_progress":
{ Args: { "p_player": string }; Returns: {
              "definition_id": string,"value": number
            }[]
                           },
"medal_stats_since":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"medal_title_key":
{ Args: { "p": string }; Returns: string
                           },
"medals_award":
{ Args: { "p_defs"?: (string)[],"p_players": (string)[] }; Returns: number
                           },
"medals_evaluate_all":
{ Args: { "p_def": string }; Returns: number
                           },
"medals_evaluate_pending":
{ Args: { "p_limit"?: number }; Returns: Json
                           },
"media_report_current":
{ Args: { "p_kind": string,"p_target": string,"p_url": string }; Returns: boolean
                           },
"media_report_reason_label":
{ Args: { "p_reason": string }; Returns: string
                           },
"mix_users":
{ Args: { "p_match": string }; Returns: (string)[]
                           },
"mm_accept":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"mm_active_lobby":
{ Args: { "p_user": string }; Returns: string
                           },
"mm_add_friend":
{ Args: { "p_player": string }; Returns: undefined
                           },
"mm_admin_accept_times":
{ Args: { "p_days"?: number,"p_game"?: string }; Returns: {
              "accepts": number,"fast": number,"has_signals": boolean,"last_at": string,"median_ms": number,"min_ms": number,"nick": string,"player_id": string,"search": string,"signals": (string)[],"spread_ms": number,"too_fast": number,"user_id": string
            }[]
                           },
"mm_admin_cancel":
{ Args: { "p_lobby": string,"p_reason"?: string }; Returns: undefined
                           },
"mm_admin_config":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mm_admin_guard":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"mm_admin_lift_penalty":
{ Args: { "p_game"?: string,"p_reason": string,"p_user": string }; Returns: undefined
                           },
"mm_admin_lists":
{ Args: { "p_arg"?: string,"p_game"?: string | null,"p_what": string }; Returns: Json
                           },
"mm_admin_lobby":
{ Args: { "p_lobby": string }; Returns: Json
                           },
"mm_admin_resolve_report":
{ Args: { "p_action": string,"p_days"?: number,"p_report": string }; Returns: undefined
                           },
"mm_admin_rotate_password":
{ Args: { "p_server": string }; Returns: Json
                           },
"mm_admin_set_mvp_image":
{ Args: { "p_url": string }; Returns: string
                           },
"mm_admin_sound_add":
{ Args: { "p_name": string,"p_url": string }; Returns: Json
                           },
"mm_admin_sound_delete":
{ Args: { "p_id": string }; Returns: string
                           },
"mm_admin_sounds":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mm_admin_unban":
{ Args: { "p_game"?: string | null,"p_user": string }; Returns: undefined
                           },
"mm_after_claim":
{ Args: { "p_user": string }; Returns: undefined
                           },
"mm_assign_server":
{ Args: { "p_lobby": string }; Returns: boolean
                           },
"mm_auto_accept_on":
{ Args: { "p_user": string }; Returns: boolean
                           },
"mm_balance_elos":
{ Args: { "p_elos": (number)[],"p_game"?: string,"p_players": (string)[] }; Returns: (number)[]
                           },
"mm_balance_override_clear":
{ Args: { "p_by": string,"p_game"?: string,"p_player": string,"p_reason": string }; Returns: boolean
                           },
"mm_balance_override_set":
{ Args: { "p_by": string,"p_days"?: number,"p_game"?: string,"p_player": string,"p_points": number,"p_reason": string }; Returns: {
              "created_at": string,
"expires_at": string,
"game": string,
"player_id": string,
"points": number,
"reason": string,
"set_by": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "mm_balance_overrides"
        isOneToOne: true
        isSetofReturn: false
      } },
"mm_ban_kick":
{ Args: { "p_ban": string }; Returns: Json
                           },
"mm_ban_map":
{ Args: { "p_by": string,"p_lobby": string,"p_map": string }; Returns: undefined
                           },
"mm_best_split":
{ Args: { "p_elos": (number)[],"p_parties": (string)[],"p_size": number,"p_users": (string)[] }; Returns: (number)[]
                           },
"mm_best_split_ex":
{ Args: { "p_elos": (number)[],"p_parties": (string)[],"p_size": number,"p_users": (string)[] }; Returns: Json
                           },
"mm_block":
{ Args: { "p_player": string }; Returns: undefined
                           },
"mm_block_changes":
{ Args: { "p_user": string }; Returns: Json
                           },
"mm_block_reason":
{ Args: { "p_game"?: string,"p_user": string }; Returns: string
                           },
"mm_block_super":
{ Args: { "p_on": boolean,"p_player": string }; Returns: undefined
                           },
"mm_cancel_lobby":
{ Args: { "p_lobby": string,"p_reason": string,"p_requeue"?: boolean }; Returns: undefined
                           },
"mm_chat_can_read":
{ Args: { "p_match": string,"p_side": number }; Returns: boolean
                           },
"mm_commend":
{ Args: { "p_lobby": string,"p_player": string }; Returns: undefined
                           },
"mm_decline":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"mm_delete_my_sound":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"mm_elo_abandoned":
{ Args: { "p_game": string,"p_key": string }; Returns: boolean
                           },
"mm_elo_delta":
{ Args: { "p_delta": number,"p_game": string,"p_key": string,"p_prob": number,"p_res": number,"p_team": number }; Returns: number
                           },
"mm_elo_stake":
{ Args: { "p_lobby": string,"p_viewer": string }; Returns: Json
                           },
"mm_elo_stake_base":
{ Args: { "p_lobby": string,"p_viewer": string }; Returns: Json
                           },
"mm_elo_window":
{ Args: { "p_wait_s": number }; Returns: number
                           },
"mm_emit":
{ Args: { "p_data"?: Json,"p_lobby": string,"p_type": string,"p_users": (string)[] }; Returns: undefined
                           },
"mm_ensure_player":
{ Args: { "p_user": string }; Returns: string
                           },
"mm_free_server":
{ Args: { "p_game"?: string,"p_regions": (string)[] }; Returns: string
                           },
"mm_friend_accept":
{ Args: { "p_request": string }; Returns: undefined
                           },
"mm_friend_answer":
{ Args: { "p_accept": boolean,"p_player": string }; Returns: undefined
                           },
"mm_friend_close":
{ Args: { "p_request": string,"p_status": string }; Returns: undefined
                           },
"mm_friend_cut":
{ Args: { "p_player": string }; Returns: undefined
                           },
"mm_friend_expire":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"mm_friend_users":
{ Args: { "p_player": string }; Returns: (string)[]
                           },
"mm_friendship":
{ Args: { "p_player": string }; Returns: string
                           },
"mm_game_blocks":
{ Args: { "p_user": string }; Returns: Json
                           },
"mm_game_room":
{ Args: { "p_game": string }; Returns: Json
                           },
"mm_game_stats":
{ Args: { "p_game": string,"p_viewer": string }; Returns: Json
                           },
"mm_hidden_card":
{ Args: { "p_lp": Database["public"]['Tables']["mm_lobby_players"]['Row'],"p_n": number }; Returns: Json
                           },
"mm_join":
{ Args: { "p_mode": string,"p_region"?: string }; Returns: undefined
                           },
"mm_leave":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"mm_left_last_round":
{ Args: { "p_game": string,"p_player": string }; Returns: boolean
                           },
"mm_lobby_hidden":
{ Args: { "l": Database["public"]['Tables']["mm_lobbies"]['Row'],"p_viewer": string }; Returns: boolean
                           },
"mm_lobby_json":
{ Args: { "p_lobby": string,"p_viewer": string }; Returns: Json
                           },
"mm_lobby_match":
{ Args: { "p_lobby": string }; Returns: Json
                           },
"mm_lobby_replacements":
{ Args: { "p_lobby": string }; Returns: Json
                           },
"mm_lobby_rev":
{ Args: { "p_lobby": string,"p_viewer": string }; Returns: string
                           },
"mm_lobby_users":
{ Args: { "p_lobby": string }; Returns: (string)[]
                           },
"mm_logout":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"mm_meetings":
{ Args: { "p_player": string,"p_same": boolean,"p_viewer": string }; Returns: Json
                           },
"mm_mode_game":
{ Args: { "p_mode": string }; Returns: string
                           },
"mm_mvp_image":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"mm_my_last_lobby":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mm_my_live":
{ Args: { "p_full"?: boolean,"p_game"?: string }; Returns: Json
                           },
"mm_my_profile":
{ Args: { "p_game"?: string }; Returns: Json
                           },
"mm_my_state":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mm_my_team":
{ Args: { "p_match": string }; Returns: number
                           },
"mm_new_password":
{ Args: { "p_len"?: number }; Returns: string
                           },
"mm_party_chat_list":
{ Args: { "p_after"?: number }; Returns: Json
                           },
"mm_party_chat_send":
{ Args: { "p_message": string }; Returns: Json
                           },
"mm_party_clear_queue":
{ Args: { "p_party": string }; Returns: undefined
                           },
"mm_party_detach":
{ Args: { "p_user": string }; Returns: undefined
                           },
"mm_party_invite":
{ Args: { "p_game"?: string,"p_player": string }; Returns: undefined
                           },
"mm_party_kick":
{ Args: { "p_player": string }; Returns: undefined
                           },
"mm_party_leave":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"mm_party_of":
{ Args: { "p_user": string }; Returns: string
                           },
"mm_party_promote":
{ Args: { "p_player": string }; Returns: undefined
                           },
"mm_party_respond":
{ Args: { "p_accept": boolean,"p_invite": string }; Returns: undefined
                           },
"mm_party_trim":
{ Args: { "p_max": number }; Returns: number
                           },
"mm_penalize":
{ Args: { "p_game"?: string,"p_reason": string,"p_user": string }; Returns: undefined
                           },
"mm_player_card":
{ Args: { "p_game"?: string,"p_lp"?: Database["public"]['Tables']["mm_lobby_players"]['Row'],"p_player": string,"p_viewer": string }; Returns: Json
                           },
"mm_player_elo":
{ Args: { "p_player": string }; Returns: number
                           },
"mm_player_elo_game":
{ Args: { "p_game": string,"p_player": string }; Returns: number
                           },
"mm_player_photo":
{ Args: { "p_player": string }; Returns: string
                           },
"mm_preveto_slots":
{ Args: { "p_mode": string }; Returns: number
                           },
"mm_public_counts":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mm_queue_away":
{ Args: { "p_user": string }; Returns: boolean
                           },
"mm_queue_back":
{ Args: { "p_user": string }; Returns: boolean
                           },
"mm_queue_by_game":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mm_queue_drop_away":
{ Args: { "p_grace_s": number,"p_user": string }; Returns: number
                           },
"mm_queue_ping":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mm_queue_ping_cancel":
{ Args: { "p_id": string }; Returns: undefined
                           },
"mm_queue_ping_next":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"mm_queue_ping_status":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mm_queue_presence_sweep":
{ Args: { "p_grace_s": number,"p_online": (string)[] }; Returns: number
                           },
"mm_queue_remove":
{ Args: { "p_outcome": string,"p_user": string }; Returns: undefined
                           },
"mm_queue_sizes":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mm_remove_friend":
{ Args: { "p_player": string }; Returns: undefined
                           },
"mm_replace_arrived":
{ Args: { "p_lobby": string,"p_user": string }; Returns: undefined
                           },
"mm_replace_can_open":
{ Args: { "p_lobby": string,"p_team": number }; Returns: boolean
                           },
"mm_replace_close_finished":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"mm_replace_hash":
{ Args: { "p_token": string }; Returns: string
                           },
"mm_replace_info":
{ Args: { "p_token": string }; Returns: Json
                           },
"mm_replace_mark":
{ Args: { "p_id": string,"p_message_id": string,"p_ok": boolean,"p_shown": string }; Returns: undefined
                           },
"mm_replace_open":
{ Args: { "p_lobby": string,"p_source": string,"p_team": number,"p_user": string }; Returns: string
                           },
"mm_replace_out":
{ Args: { "p_lobby": string,"p_user": string }; Returns: boolean
                           },
"mm_replace_pending":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mm_replace_reason":
{ Args: { "p_lobby": string,"p_user": string }; Returns: string
                           },
"mm_replace_round":
{ Args: { "p_lobby": string }; Returns: number
                           },
"mm_replace_rounds_left":
{ Args: { "p_server": string }; Returns: number
                           },
"mm_replace_shown":
{ Args: { "p_status": string }; Returns: string
                           },
"mm_replace_sweep":
{ Args: { "p_lobby": string }; Returns: undefined
                           },
"mm_replace_take":
{ Args: { "p_token": string }; Returns: string
                           },
"mm_report":
{ Args: { "p_lobby": string,"p_note"?: string,"p_player": string,"p_reason": string }; Returns: undefined
                           },
"mm_report_from_chat":
{ Args: { "p_message": number,"p_note"?: string,"p_reason": string }; Returns: undefined
                           },
"mm_report_game":
{ Args: { "p_lobby": string,"p_match": string }; Returns: string
                           },
"mm_report_match":
{ Args: { "p_match": string,"p_note"?: string,"p_player": string,"p_reason": string }; Returns: undefined
                           },
"mm_rounds_before":
{ Args: { "p_game": string,"p_player": string }; Returns: number
                           },
"mm_set_auto_accept":
{ Args: { "p_on": boolean }; Returns: undefined
                           },
"mm_set_config":
{ Args: { "p": Json }; Returns: Json
                           },
"mm_set_mode_maps":
{ Args: { "p_maps": (string)[],"p_mode": string }; Returns: undefined
                           },
"mm_set_my_sound":
{ Args: { "p_name": string,"p_url": string }; Returns: string
                           },
"mm_set_preveto":
{ Args: { "p_map": string,"p_mode": string }; Returns: undefined
                           },
"mm_set_server_enabled":
{ Args: { "p_enabled": boolean,"p_server": string }; Returns: undefined
                           },
"mm_set_sound":
{ Args: { "p_sound": string }; Returns: undefined
                           },
"mm_start_veto":
{ Args: { "p_lobby": string }; Returns: undefined
                           },
"mm_summary":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mm_team_win_pct":
{ Args: { "p_lobby": string,"p_map": string,"p_team": number }; Returns: number
                           },
"mm_tick":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mm_try_build":
{ Args: { "p_mode": string }; Returns: string
                           },
"mm_try_build_now":
{ Args: { "p_mode": string }; Returns: number
                           },
"mm_unblock":
{ Args: { "p_player": string }; Returns: undefined
                           },
"mm_unit_away":
{ Args: { "p_unit": string }; Returns: boolean
                           },
"mm_unit_banned":
{ Args: { "p_unit": string }; Returns: boolean
                           },
"mm_user_banned":
{ Args: { "p_game"?: string,"p_user": string }; Returns: boolean
                           },
"my_elo_breakdown":
{ Args: { "p_game"?: string,"p_limit"?: number,"p_offset"?: number }; Returns: Json
                           },
"my_item_mods":
{ Args: { "p_game": string }; Returns: Json
                           },
"my_loadout":
{ Args: { "p_game": string }; Returns: Json
                           },
"my_profile_visits":
{ Args: { "p_game"?: string }; Returns: Json
                           },
"my_redemptions":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"name_blocked":
{ Args: { "p": string }; Returns: string
                           },
"name_norm":
{ Args: { "p": string }; Returns: string
                           },
"norm_maps":
{ Args: { "j": Json }; Returns: Json
                           },
"notification_category":
{ Args: { "p_type": string }; Returns: string
                           },
"notification_required":
{ Args: { "p_type": string }; Returns: boolean
                           },
"notification_wants":
{ Args: { "p_type": string,"p_user": string }; Returns: boolean
                           },
"notifications_mark_read":
{ Args: { "p_all"?: boolean,"p_ids"?: (number)[] }; Returns: number
                           },
"notifications_resolve":
{ Args: { "p_ref": string,"p_resolution": string }; Returns: undefined
                           },
"notifications_unread":
{ Args: Record<PropertyKey, never>; Returns: {
              "actionable": number,"last_id": number,"unread": number
            }[]
                           },
"notify":
{ Args: { "p_data"?: Json,"p_keep_actor"?: boolean,"p_ref"?: string,"p_type": string,"p_users": (string)[] }; Returns: undefined
                           },
"notify_admin_ids":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"notify_due":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"notify_season_delayed":
{ Args: { "p_season": string }; Returns: undefined
                           },
"notify_staff_ids":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"notify_support_ids":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"pcw_ban_check":
{ Args: { "p_side": string }; Returns: undefined
                           },
"pcw_ban_lift":
{ Args: { "p_ban": string }; Returns: undefined
                           },
"pcw_ban_side":
{ Args: { "p_match": string,"p_side": number }; Returns: string
                           },
"pcw_ban_until":
{ Args: { "p_side": string }; Returns: string
                           },
"pcw_cleanup":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"pcw_make_side":
{ Args: { "p_game"?: string,"p_guests": (string)[],"p_name": string,"p_players": (string)[] }; Returns: string
                           },
"pcw_my_context":
{ Args: { "p_game"?: string }; Returns: Json
                           },
"pcw_offer_choose":
{ Args: { "p_offer": string }; Returns: string
                           },
"pcw_offer_send":
{ Args: { "p_guests": (string)[],"p_name": string,"p_players": (string)[],"p_post": string,"p_starts_at"?: string,"p_team"?: string }; Returns: string
                           },
"pcw_offer_withdraw":
{ Args: { "p_offer": string }; Returns: undefined
                           },
"pcw_ready":
{ Args: { "p_match": string,"p_ready"?: boolean }; Returns: undefined
                           },
"pcw_set_result":
{ Args: { "p_maps": Json,"p_match": string }; Returns: undefined
                           },
"pcw_side_team":
{ Args: { "p_side": string,"p_team": string }; Returns: undefined
                           },
"pins_config":
{ Args: { "p": Json }; Returns: Json
                           },
"pins_default":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"pins_valid":
{ Args: { "p": Json }; Returns: boolean
                           },
"player_card":
{ Args: { "p_from"?: string,"p_game"?: string,"p_player": string }; Returns: Json
                           },
"player_csgo_inventory":
{ Args: { "p_kind"?: string,"p_page"?: number,"p_per"?: number,"p_player": string }; Returns: Json
                           },
"player_featured_clips_list":
{ Args: { "p_player": string }; Returns: string[]
                           },
"player_game_elos":
{ Args: { "p_player": string }; Returns: {
              "elo": number,"game": string,"matches": number,"peak_elo": number,"pos": number
            }[]
                           },
"player_is_empty":
{ Args: { "p_player": string }; Returns: boolean
                           },
"player_level_game":
{ Args: { "p_game": string,"p_player": string }; Returns: number
                           },
"player_medals_featured_set":
{ Args: { "p_items": Json,"p_mode": string }; Returns: undefined
                           },
"player_merge_empty":
{ Args: { "p_from": string,"p_to": string }; Returns: undefined
                           },
"player_recent_rating":
{ Args: { "p_days"?: number,"p_game"?: string,"p_players": (string)[] }; Returns: {
              "maps": number,"player_id": string,"rating": number
            }[]
                           },
"player_ref":
{ Args: { "p_player": string }; Returns: Json
                           },
"player_showcase_set":
{ Args: { "p_items": Json,"p_mode": string }; Returns: undefined
                           },
"players_together":
{ Args: { "p_a": string,"p_b": string,"p_game"?: string }; Returns: {
              "a_wins": number,"against_matches": number,"same_matches": number,"same_wins": number
            }[]
                           },
"points_history":
{ Args: { "p_currency"?: string,"p_limit"?: number,"p_offset"?: number,"p_user"?: string }; Returns: {
              "amount": number,"at": string,"kind": string,"label": string,"ref": string,"total": number
            }[]
                           },
"points_mixes_of":
{ Args: { "p_user": string }; Returns: {
              "coins": number,"map": string,"match_id": string,"mm": boolean,"played_at": string,"points": number,"vip": boolean,"won": boolean
            }[]
                           },
"points_summary":
{ Args: { "p_user"?: string }; Returns: Json
                           },
"points_totals":
{ Args: { "p_user": string }; Returns: {
              "balance": number,"earned": number,"granted": number,"mixes": number,"spent": number,"vip_balance": number,"vip_earned": number,"vip_granted": number,"vip_mixes": number,"vip_spent": number
            }[]
                           },
"profile_comment_add":
{ Args: { "p_body": string,"p_player": string }; Returns: string
                           },
"profile_comment_delete":
{ Args: { "p_id": string }; Returns: undefined
                           },
"profile_comment_report":
{ Args: { "p_comment": string,"p_note"?: string,"p_reason": string }; Returns: string
                           },
"profile_comment_report_resolve":
{ Args: { "p_action": string,"p_report": string }; Returns: undefined
                           },
"profile_comment_reports_admin":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_order"?: string,"p_reason"?: string,"p_status"?: string }; Returns: Json
                           },
"profile_comments_open":
{ Args: { "p_player": string }; Returns: boolean
                           },
"profile_comments_set":
{ Args: { "p_open": boolean }; Returns: undefined
                           },
"profile_incognito_set":
{ Args: { "p_on": boolean }; Returns: undefined
                           },
"profile_media_report":
{ Args: { "p_kind": string,"p_note"?: string,"p_player": string,"p_reason": string }; Returns: string
                           },
"profile_media_report_resolve":
{ Args: { "p_action": string,"p_report": string }; Returns: Json
                           },
"profile_media_reports_admin":
{ Args: { "p_kind"?: string,"p_limit"?: number,"p_offset"?: number,"p_order"?: string,"p_reason"?: string,"p_status"?: string }; Returns: Json
                           },
"profile_social_blocked":
{ Args: { "p_player": string,"p_user": string }; Returns: string
                           },
"profile_social_check":
{ Args: { "p_player": string,"p_user": string }; Returns: undefined
                           },
"profile_visit":
{ Args: { "p_player": string }; Returns: undefined
                           },
"profile_vote":
{ Args: { "p_player": string,"p_value": number }; Returns: undefined
                           },
"profile_wall":
{ Args: { "p_before"?: string,"p_game"?: string,"p_player": string }; Returns: Json
                           },
"redeem_blocked_until":
{ Args: { "p_user": string }; Returns: string
                           },
"reject_steam_request":
{ Args: { "p_id": number,"p_reason": string }; Returns: undefined
                           },
"render_auth":
{ Args: { "p_token": string }; Returns: string
                           },
"request_ip":
{ Args: Record<PropertyKey, never>; Returns: unknown
                           },
"request_ip_banned":
{ Args: { "p_game"?: string }; Returns: boolean
                           },
"request_steam_unlink":
{ Args: { "p_note"?: string,"p_steam": string }; Returns: number
                           },
"request_vpn_blocked":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"rotate_demo_worker_token":
{ Args: { "p_worker": string }; Returns: string
                           },
"rotate_server_token":
{ Args: { "p_server": string }; Returns: string
                           },
"saved_search_delete":
{ Args: { "p_id": string }; Returns: undefined
                           },
"saved_search_save":
{ Args: { "p_kind": string,"p_name": string,"p_query": Json }; Returns: string
                           },
"search_norm":
{ Args: { "p": string }; Returns: string
                           },
"season_check":
{ Args: { "p_min_matches": number,"p_reset_floor": number,"p_reset_pct": number,"p_tiers"?: Json,"p_top_n": number }; Returns: undefined
                           },
"season_close":
{ Args: { "p_confirm": string,"p_id": string }; Returns: Json
                           },
"season_close_due":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"season_close_run":
{ Args: { "p_by": string,"p_season": string }; Returns: Json
                           },
"season_default_end":
{ Args: { "p_days": number,"p_from": string }; Returns: string
                           },
"season_final_rows":
{ Args: { "p_game"?: string,"p_season": string,"p_until": string }; Returns: {
              "eligible": boolean,"elo": number,"player_id": string,"rank": number,"tier": string
            }[]
                           },
"season_game_list":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"season_mix_rows":
{ Args: { "p_from": string,"p_game"?: string,"p_until": string }; Returns: {
              "assists": number,"at": string,"damage": number,"deaths": number,"defuses": number,"elo_after": number,"elo_before": number,"first_kills": number,"headshots": number,"k1": number,"k2": number,"k3": number,"k4": number,"k5": number,"kills": number,"lost": boolean,"map": string,"match_id": string,"other_score": number,"own_score": number,"plants": number,"player_id": string,"rating": number,"rounds": number,"secs": number,"team": number,"won": boolean
            }[]
                           },
"season_player_stats":
{ Args: { "p_from": string,"p_game"?: string,"p_until": string }; Returns: {
              "kd": number,"player_id": string,"rating": number
            }[]
                           },
"season_player_totals":
{ Args: { "p_from": string,"p_game"?: string,"p_until": string }; Returns: {
              "aces": number,"adr": number,"assists": number,"best_streak": number,"deaths": number,"defuses": number,"elo_delta": number,"elo_end": number,"elo_peak": number,"elo_start": number,"first_kills": number,"headshots": number,"hours": number,"hs_pct": number,"k3": number,"k4": number,"kd": number,"kills": number,"losses": number,"matches": number,"plants": number,"player_id": string,"rating": number,"rounds": number,"win_pct": number,"wins": number
            }[]
                           },
"season_preview":
{ Args: { "p_game"?: string,"p_min_matches": number,"p_reset_all"?: boolean,"p_reset_floor": number,"p_reset_pct": number,"p_top_n": number }; Returns: {
              "eligible": boolean,"elo": number,"elo_after": number,"icon": string,"matches": number,"nick": string,"player_id": string,"rank": number,"reset": boolean,"search": string,"tier": string
            }[]
                           },
"season_preview_summary":
{ Args: { "p_game"?: string,"p_min_matches": number,"p_reset_all"?: boolean,"p_reset_floor": number,"p_reset_pct": number,"p_top_n": number }; Returns: Json
                           },
"season_rank":
{ Args: { "p_from": string,"p_game"?: string,"p_min_matches": number,"p_until": string }; Returns: {
              "eligible": boolean,"elo": number,"last_at": string,"losses": number,"matches": number,"peak_elo": number,"player_id": string,"rank": number,"wins": number
            }[]
                           },
"season_recap_build":
{ Args: { "p_season": string }; Returns: number
                           },
"season_recap_compute":
{ Args: { "p_game"?: string,"p_season": string,"p_until": string }; Returns: {
              "data": Json,"player_id": string
            }[]
                           },
"season_recap_live":
{ Args: { "p_game"?: string,"p_player": string,"p_season": string }; Returns: Json
                           },
"season_reset_elo":
{ Args: { "p_elo": number,"p_floor": number,"p_pct": number }; Returns: number
                           } |
{ Args: { "p_all": boolean,"p_elo": number,"p_floor": number,"p_pct": number }; Returns: number
                           },
"season_start":
{ Args: { "p_ends_at"?: string,"p_name"?: string }; Returns: string
                           },
"season_summary_compute":
{ Args: { "p_game"?: string,"p_season": string,"p_until": string }; Returns: Json
                           },
"season_summary_live":
{ Args: { "p_game"?: string,"p_season": string }; Returns: Json
                           },
"season_tier":
{ Args: { "p_rank": number,"p_tiers": Json,"p_top_n": number }; Returns: {
              "icon": string,"name": string
            }[]
                           },
"season_tier_definition":
{ Args: { "p_rank": number,"p_tiers": Json,"p_top_n": number }; Returns: string
                           },
"season_tiers_ok":
{ Args: { "p": Json }; Returns: boolean
                           },
"season_update":
{ Args: { "p_ends_at"?: string,"p_id": string,"p_min_matches"?: number,"p_name"?: string,"p_reset_all"?: boolean,"p_reset_floor"?: number,"p_reset_pct"?: number,"p_tiers"?: Json,"p_top_n"?: number }; Returns: undefined
                           },
"server_alloc_lock":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"server_busy":
{ Args: { "p_server": string }; Returns: boolean
                           },
"server_free":
{ Args: { "p_game"?: string,"p_kind": string,"p_regions"?: (string)[] }; Returns: string
                           },
"server_game":
{ Args: { "p_server": string }; Returns: string
                           },
"server_is_free":
{ Args: { "p_kind": string,"p_server": string }; Returns: boolean
                           },
"server_set_flags":
{ Args: { "p_mm"?: boolean,"p_official"?: boolean,"p_pcw"?: boolean,"p_server": string }; Returns: undefined
                           },
"servers_free":
{ Args: { "p_kind"?: string }; Returns: Json
                           },
"set_claim_config":
{ Args: { "p_max_steam_ids": number }; Returns: number
                           },
"set_game_mode_active":
{ Args: { "p_active": boolean,"p_code": string }; Returns: undefined
                           },
"set_my_bio":
{ Args: { "p_bio": string }; Returns: string
                           },
"set_my_cosmetics":
{ Args: { "p_data": Json }; Returns: Json
                           },
"set_my_csgo_inventory_public":
{ Args: { "p_public": boolean }; Returns: boolean
                           },
"set_my_item_mods":
{ Args: { "p_item": string,"p_name"?: string,"p_stattrak"?: boolean }; Returns: Json
                           },
"set_my_item_stickers":
{ Args: { "p_item": string,"p_stickers": (string)[] }; Returns: Json
                           },
"set_my_loadout":
{ Args: { "p_game": string,"p_item"?: string,"p_seed"?: number,"p_slot": string,"p_wear"?: number }; Returns: Json
                           },
"set_my_preferences":
{ Args: { "p_changes": Json }; Returns: Json
                           },
"set_my_primary_steam":
{ Args: { "p_steam": string }; Returns: undefined
                           },
"set_my_primary_team":
{ Args: { "p_game"?: string,"p_team": string }; Returns: string
                           },
"set_my_tag":
{ Args: { "p_tag": string }; Returns: undefined
                           },
"set_pcw_formats":
{ Args: { "p_best_of": (number)[] }; Returns: (number)[]
                           },
"set_points_config":
{ Args: { "p_changes": Json }; Returns: Json
                           },
"set_ranking_config":
{ Args: { "p_official": number,"p_pcw": number }; Returns: undefined
                           },
"set_season_config":
{ Args: { "p_duration_days": number,"p_min_matches": number,"p_reset_all"?: boolean,"p_reset_floor": number,"p_reset_pct": number,"p_tiers": Json,"p_top_n": number }; Returns: undefined
                           },
"set_team_captain":
{ Args: { "p_team": string,"p_user": string }; Returns: undefined
                           },
"set_team_config":
{ Args: { "p_max_led"?: number,"p_max_members": number,"p_rename_days"?: number }; Returns: undefined
                           },
"set_user_role":
{ Args: { "p_role": string,"p_user": string }; Returns: undefined
                           },
"set_user_tag":
{ Args: { "p_force"?: boolean,"p_tag": string,"p_user": string }; Returns: undefined
                           },
"shop_buy":
{ Args: { "p_expected"?: number,"p_item": string }; Returns: Json
                           },
"shop_deals_tick":
{ Args: { "p_now"?: string }; Returns: Json
                           },
"shop_weekly":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"side_users":
{ Args: { "p_event"?: string,"p_team": string }; Returns: (string)[]
                           },
"site_admin_set_auth_image":
{ Args: { "p_url": string }; Returns: string
                           },
"site_admin_set_ban_limits":
{ Args: { "p_max_bans": number,"p_max_minutes": number,"p_window_days": number }; Returns: Json
                           },
"site_auth_image":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"site_ban_limits":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"staff_public":
{ Args: { "p_game"?: string }; Returns: Json
                           },
"staff_remove_cover":
{ Args: { "p_player": string,"p_reason": string }; Returns: string
                           },
"staff_remove_photo":
{ Args: { "p_player": string,"p_reason": string }; Returns: Json
                           },
"steam_attach":
{ Args: { "p_by": string,"p_player": string,"p_steam": string }; Returns: boolean
                           },
"steam_detach":
{ Args: { "p_steam": string }; Returns: boolean
                           },
"steam_detach_elo":
{ Args: { "p_steam": string }; Returns: undefined
                           },
"steam_group":
{ Args: { "p_s64": string }; Returns: (string)[]
                           },
"steam_history_release":
{ Args: { "p_player": string,"p_steam": string }; Returns: undefined
                           },
"steam_history_to":
{ Args: { "p_player": string,"p_steam": string }; Returns: undefined
                           },
"steam_link_begin":
{ Args: { "p_state_hash": string,"p_user": string }; Returns: undefined
                           },
"steam_link_save":
{ Args: { "p_steam": string,"p_user": string }; Returns: undefined
                           },
"steam_link_take":
{ Args: { "p_state_hash": string,"p_user": string }; Returns: boolean
                           },
"steam_make_primary":
{ Args: { "p_by": string,"p_steam": string }; Returns: undefined
                           },
"steam_owner":
{ Args: { "p_steam": string }; Returns: string
                           },
"steam_requests_expire":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"support_actions_list":
{ Args: { "p_action"?: string,"p_actor"?: string,"p_from"?: string,"p_limit"?: number,"p_offset"?: number,"p_order"?: string,"p_to"?: string }; Returns: Json
                           },
"support_log":
{ Args: { "p_action": string,"p_reason"?: string,"p_target": Json }; Returns: undefined
                           },
"team_actor_role":
{ Args: { "p_team": string }; Returns: string
                           },
"team_audit_add":
{ Args: { "p_action": string,"p_data": Json,"p_team": string }; Returns: undefined
                           },
"team_can_join":
{ Args: { "p_player": string,"p_team": string }; Returns: undefined
                           },
"team_create":
{ Args: { "p_game"?: string,"p_name": string,"p_tag": string }; Returns: string
                           },
"team_dissolve":
{ Args: { "p_team": string }; Returns: undefined
                           },
"team_eligible_modes":
{ Args: { "p_team": string }; Returns: {
              "code": string,"missing": number,"name": string,"players_per_team": number
            }[]
                           },
"team_event_history":
{ Args: { "p_team": string }; Returns: {
              "ends_on": string,"event_id": string,"lost": number,"name": string,"place": number,"played": number,"result": string,"starts_on": string,"status": string,"template": string,"won": number
            }[]
                           },
"team_invite":
{ Args: { "p_alias"?: string,"p_message"?: string,"p_player"?: string,"p_role"?: string,"p_team": string }; Returns: string
                           },
"team_invite_answer":
{ Args: { "p_accept": boolean,"p_id": string }; Returns: undefined
                           },
"team_invite_cancel":
{ Args: { "p_id": string }; Returns: undefined
                           },
"team_invites_expire":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"team_kick":
{ Args: { "p_player": string,"p_team": string }; Returns: undefined
                           },
"team_leave":
{ Args: { "p_team": string }; Returns: undefined
                           },
"team_max_members":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"team_name_blocked":
{ Args: { "p_name": string,"p_tag": string }; Returns: boolean
                           },
"team_name_report":
{ Args: { "p_note"?: string,"p_reason": string,"p_team": string }; Returns: string
                           },
"team_name_report_resolve":
{ Args: { "p_action": string,"p_id": string }; Returns: number
                           },
"team_name_reports_list":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_q"?: string,"p_status"?: string }; Returns: Json
                           },
"team_name_reports_open":
{ Args: { "p_team": string }; Returns: number
                           },
"team_name_taken":
{ Args: { "p_except": string,"p_game"?: string,"p_name": string }; Returns: boolean
                           },
"team_pcw_ban_until":
{ Args: { "p_team": string }; Returns: string
                           },
"team_player_users":
{ Args: { "p_team": string }; Returns: (string)[]
                           },
"team_players":
{ Args: { "p_team": string }; Returns: number
                           },
"team_primary_order":
{ Args: { "p_player": string,"p_team": string }; Returns: number
                           },
"team_rankable":
{ Args: { "p_team": string }; Returns: boolean
                           },
"team_ref":
{ Args: { "p_team": string }; Returns: Json
                           },
"team_rename":
{ Args: { "p_name": string,"p_tag": string,"p_team": string }; Returns: undefined
                           },
"team_request_join":
{ Args: { "p_message"?: string,"p_team": string }; Returns: string
                           },
"team_roster_users":
{ Args: { "p_team": string }; Returns: (string)[]
                           },
"team_set_logo":
{ Args: { "p_team": string,"p_url": string }; Returns: undefined
                           },
"team_set_member_role":
{ Args: { "p_player": string,"p_role": string,"p_team": string }; Returns: undefined
                           },
"team_staff_add_member":
{ Args: { "p_player": string,"p_reason"?: string,"p_role"?: string,"p_team": string }; Returns: undefined
                           },
"team_staff_begin":
{ Args: { "p_admin_only": boolean,"p_reason": string,"p_team": string }; Returns: {
              "captain_id": string | null,
"dissolved_at": string | null,
"dissolved_by": string | null,
"draft_event_id": string | null,
"founded_at": string | null,
"game": string,
"guests": (string)[],
"id": string,
"kind": string,
"logo_url": string | null,
"looking_for": (string)[],
"name": string,
"name_changed_at": string | null,
"owner_id": string | null,
"parent_team_id": string | null,
"tag": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "teams"
        isOneToOne: true
        isSetofReturn: false
      } },
"team_staff_dissolve":
{ Args: { "p_reason"?: string,"p_team": string }; Returns: undefined
                           },
"team_staff_end":
{ Args: { "p_action": string,"p_extra"?: Json,"p_team": Database["public"]['Tables']["teams"]['Row'] }; Returns: undefined
                           },
"team_staff_remove_logo":
{ Args: { "p_reason"?: string,"p_team": string }; Returns: string
                           },
"team_staff_remove_member":
{ Args: { "p_player": string,"p_reason"?: string,"p_team": string }; Returns: undefined
                           },
"team_staff_rename":
{ Args: { "p_name": string,"p_reason"?: string,"p_tag": string,"p_team": string }; Returns: undefined
                           },
"team_staff_set_captain":
{ Args: { "p_player": string,"p_reason"?: string,"p_team": string }; Returns: undefined
                           },
"team_staff_set_role":
{ Args: { "p_player": string,"p_reason"?: string,"p_role": string,"p_team": string }; Returns: undefined
                           },
"team_standings_at":
{ Args: { "p_at": string }; Returns: {
              "name": string,"official_lost": number,"official_played": number,"official_points": number,"official_won": number,"pcw_lost": number,"pcw_played": number,"pcw_points": number,"pcw_won": number,"tag": string,"team_id": string
            }[]
                           },
"team_update":
{ Args: { "p_looking_for": (string)[],"p_team": string }; Returns: undefined
                           },
"tierlist_author_json":
{ Args: { "p_game"?: string,"p_player": string }; Returns: Json
                           },
"tierlist_check_text":
{ Args: { "p_text": string,"p_what": string }; Returns: string
                           },
"tierlist_comment_add":
{ Args: { "p_body": string,"p_id": string,"p_parent"?: string }; Returns: string
                           },
"tierlist_comment_delete":
{ Args: { "p_id": string }; Returns: undefined
                           },
"tierlist_comment_json":
{ Args: { "c": Database["public"]['Tables']["tierlist_comments"]['Row'],"p_mod": boolean,"p_owner": string }; Returns: Json
                           },
"tierlist_comments_list":
{ Args: { "p_before"?: string,"p_id": string }; Returns: Json
                           },
"tierlist_comments_set":
{ Args: { "p_id": string,"p_open": boolean }; Returns: undefined
                           },
"tierlist_copy":
{ Args: { "p_id": string }; Returns: string
                           },
"tierlist_create":
{ Args: { "p_game"?: string,"p_kind": string,"p_name": string }; Returns: string
                           },
"tierlist_delete":
{ Args: { "p_id": string }; Returns: undefined
                           },
"tierlist_feature":
{ Args: { "p_id": string,"p_on": boolean }; Returns: undefined
                           },
"tierlist_get":
{ Args: { "p_id": string }; Returns: Json
                           },
"tierlist_insert_items":
{ Args: { "p_items": Json,"p_tier": string,"t": Database["public"]['Tables']["tierlists"]['Row'] }; Returns: undefined
                           },
"tierlist_item_json":
{ Args: { "i": Database["public"]['Tables']["tierlist_items"]['Row'] }; Returns: Json
                           },
"tierlist_like":
{ Args: { "p_id": string,"p_on": boolean }; Returns: undefined
                           },
"tierlist_me_player":
{ Args: { "p_what": string }; Returns: string
                           },
"tierlist_report":
{ Args: { "p_comment": string,"p_id": string,"p_note"?: string,"p_reason": string }; Returns: string
                           },
"tierlist_report_resolve":
{ Args: { "p_action": string,"p_report": string }; Returns: undefined
                           },
"tierlist_reports_admin":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_order"?: string,"p_reason"?: string,"p_status"?: string }; Returns: Json
                           },
"tierlist_row":
{ Args: { "p_id": string }; Returns: {
              "comments_open": boolean,
"copied_from": string | null,
"created_at": string,
"featured": boolean,
"game": string,
"id": string,
"kind": string,
"name": string,
"owner": string,
"player_id": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "tierlists"
        isOneToOne: true
        isSetofReturn: false
      } },
"tierlist_save":
{ Args: { "p_data": Json,"p_id": string }; Returns: undefined
                           },
"tierlists_of":
{ Args: { "p_game"?: string,"p_player": string }; Returns: Json
                           },
"user_items_of":
{ Args: { "p_user"?: string }; Returns: {
              "acquired_at": string,"currency": string,"expires_at": string,"item_id": string,"kind": string,"name": string,"note": string,"price_paid": number,"source": string,"usable": boolean
            }[]
                           },
"users_of_players":
{ Args: { "p_players": (string)[] }; Returns: (string)[]
                           },
"users_of_steam":
{ Args: { "p_steam": (string)[] }; Returns: (string)[]
                           },
"veto_act":
{ Args: { "p_map": string,"p_match": string,"p_version"?: string }; Returns: undefined
                           },
"veto_act_base":
{ Args: { "p_map": string,"p_match": string,"p_version"?: string }; Returns: undefined
                           },
"veto_auto":
{ Args: { "p_match": string }; Returns: undefined
                           },
"veto_reset":
{ Args: { "p_match": string }; Returns: undefined
                           },
"veto_sequence":
{ Args: { "p_bo": number,"p_maps": number }; Returns: (string)[]
                           },
"vip_at":
{ Args: { "p_at": string,"p_user": string }; Returns: boolean
                           },
"vip_list_hidden_set":
{ Args: { "p_hidden": boolean }; Returns: undefined
                           },
"vip_list_me":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"vpn_block_log":
{ Args: { "p_action": string }; Returns: boolean
                           },
"vpn_blocked_for":
{ Args: { "p_ip": unknown,"p_user": string }; Returns: boolean
                           },
"vpn_ranges_replace":
{ Args: { "p_category": string,"p_cidrs": (string)[],"p_never"?: (string)[],"p_source": string }; Returns: Json
                           },
"was_vip":
{ Args: { "p_at": string,"p_user": string }; Returns: boolean
                           },
"widget_player":
{ Args: { "p_game"?: string,"p_period"?: string,"p_player": string,"p_since"?: string }; Returns: Json
                           },
"widget_save":
{ Args: { "p_query": string }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const

