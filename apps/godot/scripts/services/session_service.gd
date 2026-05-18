extends RefCounted
class_name CrashworldSessionService

enum SessionMode {
	LOCAL_HOST,
	ONLINE_HOST,
	ONLINE_CLIENT
}

var mode: int = SessionMode.LOCAL_HOST
var local_peer_id: int = 1
var authority_peer_id: int = 1
var peers: Dictionary = {}

func bootstrap_local_host() -> void:
	mode = SessionMode.LOCAL_HOST
	local_peer_id = 1
	authority_peer_id = 1
	peers.clear()
	_register_peer(1, true, true)

func register_remote_peer(peer_id: int) -> void:
	_register_peer(peer_id, false, false)

func list_peer_ids() -> Array:
	var ids := peers.keys()
	ids.sort()
	return ids

func is_local_peer(peer_id: int) -> bool:
	return peer_id == local_peer_id

func is_world_authority(peer_id: int) -> bool:
	return peer_id == authority_peer_id

func get_local_peer_id() -> int:
	return local_peer_id

func get_peer_data(peer_id: int) -> Dictionary:
	return peers.get(peer_id, {})

func _register_peer(peer_id: int, is_local: bool, is_authority: bool) -> void:
	peers[peer_id] = {
		"peer_id": peer_id,
		"is_local": is_local,
		"is_authority": is_authority
	}
