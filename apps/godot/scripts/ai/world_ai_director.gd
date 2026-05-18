extends RefCounted
class_name CrashworldWorldAIDirector

const ShipAIAgent = preload("res://scripts/ai/ship_ai_agent.gd")
const StormAIAgent = preload("res://scripts/ai/storm_ai_agent.gd")
const SignalAIAgent = preload("res://scripts/ai/signal_ai_agent.gd")
const MachineAIAgent = preload("res://scripts/ai/machine_ai_agent.gd")

var agents: Array = []
var memory: Array[Dictionary] = []
var agent_index: Dictionary = {}

func _init() -> void:
	agents = [
		ShipAIAgent.new(),
		StormAIAgent.new(),
		SignalAIAgent.new(),
		MachineAIAgent.new()
	]
	for agent in agents:
		agent_index[agent.agent_id] = agent

func update(snapshot: Dictionary, delta: float) -> Dictionary:
	var result := {
		"hint_text": "",
		"hint_duration": 0.0,
		"ship_boost": 0.0,
		"storm_boost": 0.0,
		"beacon_boost": 0.0,
		"relay_boost": 0.0,
		"machine_boost": 0.0
	}

	for agent in agents:
		agent.step(delta)
		var output: Dictionary = agent.evaluate(snapshot, memory, delta)
		result["ship_boost"] += float(output.get("ship_boost", 0.0))
		result["storm_boost"] += float(output.get("storm_boost", 0.0))
		result["beacon_boost"] += float(output.get("beacon_boost", 0.0))
		result["relay_boost"] += float(output.get("relay_boost", 0.0))
		result["machine_boost"] += float(output.get("machine_boost", 0.0))

		if String(output.get("hint_text", "")) != "" and String(result["hint_text"]) == "":
			result["hint_text"] = String(output["hint_text"])
			result["hint_duration"] = float(output.get("hint_duration", 4.0))

		if String(output.get("memory_note", "")) != "":
			memory.append({
				"time": float(snapshot.get("world_time", 0.0)),
				"agent": String(agent.agent_id),
				"note": String(output["memory_note"])
			})

	if memory.size() > 48:
		memory = memory.slice(memory.size() - 48, memory.size())

	result["ship_boost"] = clamp(result["ship_boost"], 0.0, 0.8)
	result["storm_boost"] = clamp(result["storm_boost"], 0.0, 0.6)
	result["beacon_boost"] = clamp(result["beacon_boost"], 0.0, 0.65)
	result["relay_boost"] = clamp(result["relay_boost"], 0.0, 0.6)
	result["machine_boost"] = clamp(result["machine_boost"], 0.0, 0.55)
	return result

func get_agent(agent_id: StringName):
	return agent_index.get(agent_id, null)

func list_agents() -> Array:
	return agents.duplicate()

func get_memory() -> Array[Dictionary]:
	return memory.duplicate()
