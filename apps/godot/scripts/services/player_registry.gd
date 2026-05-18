extends RefCounted
class_name CrashworldPlayerRegistry

var players_by_peer: Dictionary = {}
var local_peer_id: int = 1

func configure(local_id: int) -> void:
	local_peer_id = local_id

func register_player(peer_id: int, player: CrashworldPlayer) -> void:
	players_by_peer[peer_id] = player

func unregister_player(peer_id: int) -> void:
	players_by_peer.erase(peer_id)

func get_player(peer_id: int) -> CrashworldPlayer:
	return players_by_peer.get(peer_id, null)

func get_local_player() -> CrashworldPlayer:
	return get_player(local_peer_id)

func list_players() -> Array:
	var ids := players_by_peer.keys()
	ids.sort()
	var result: Array = []
	for peer_id in ids:
		result.append(players_by_peer[peer_id])
	return result

func peer_ids() -> Array:
	var ids := players_by_peer.keys()
	ids.sort()
	return ids
