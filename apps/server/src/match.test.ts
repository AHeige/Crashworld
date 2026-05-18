import { crashworldBiome, defaultFlags } from "../../../packages/shared/src";
import { describe, expect, it } from "vitest";
import { allInteriorRepairsCompleted, hydrateSave, MatchEngine, moveAllowed, serializeSave } from "./match";

describe("interior repair gating", () => {
  it("requires all four stabilization steps before the hatch is considered available", () => {
    const flags = defaultFlags();
    expect(allInteriorRepairsCompleted(flags)).toBe(false);
    flags.cutPowerCable = true;
    flags.sealedCoolant = true;
    flags.breakerReset = true;
    expect(allInteriorRepairsCompleted(flags)).toBe(false);
    flags.batteryRestarted = true;
    expect(allInteriorRepairsCompleted(flags)).toBe(true);
  });
});

describe("movement constraints", () => {
  it("blocks the hatch corridor until the hatch is opened", () => {
    const engine = new MatchEngine();
    engine.addConnection("p1", "Mechanic");
    const snapshot = engine.createSnapshotFor("p1");
    expect(moveAllowed({ x: 660, y: 600 }, snapshot.world)).toBe(false);
  });

  it("allows exterior traversal inside authored walkable zones", () => {
    const engine = new MatchEngine();
    engine.addConnection("p1", "Mechanic");
    const snapshot = engine.createSnapshotFor("p1");
    snapshot.world.ship.hatchOpen = true;
    expect(moveAllowed({ x: 980, y: 620 }, snapshot.world)).toBe(true);
    expect(moveAllowed({ x: 2050, y: 430 }, snapshot.world)).toBe(true);
    expect(moveAllowed({ x: 300, y: 200 }, snapshot.world)).toBe(false);
  });
});

describe("save and restore", () => {
  it("round-trips core world progression", () => {
    const engine = new MatchEngine();
    engine.addConnection("p1", "Mechanic");
    const snapshot = engine.createSnapshotFor("p1");
    snapshot.world.flags.cutPowerCable = true;
    snapshot.world.flags.hatchUnsealed = true;
    snapshot.world.phase = "expedition";
    snapshot.world.player.position = { x: 1320, y: 650 };
    const save = serializeSave(snapshot.world, "Ash basin step");
    const restored = hydrateSave(save);
    expect(restored.phase).toBe("expedition");
    expect(restored.player.position).toEqual({ x: 1320, y: 650 });
    expect(restored.flags.hatchUnsealed).toBe(true);
  });
});

describe("slice layout", () => {
  it("keeps the relay site inside the biome and visibly away from the ship interior", () => {
    expect(crashworldBiome.machineSite.x).toBeGreaterThan(crashworldBiome.shipInterior.x + crashworldBiome.shipInterior.width);
    expect(crashworldBiome.machineSite.y).toBeLessThan(crashworldBiome.height);
  });
});
