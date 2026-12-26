import { describe, expect, it } from "vitest";
import { snapshotWindow } from "./CycleSnapshot";

const other = { id: "other", label_key: "regimen.other", default_cycle_length_days: 21, nadir_start_day: 7, nadir_end_day: 12, source_id: "x" };

describe("snapshotWindow follows the engine's resolve_window", () => {
  it("uses the regimen window, clamped to days 1..length-1", () => {
    expect(snapshotWindow(other, 21, [null, null])).toEqual([7, 12]);
    expect(snapshotWindow(other, 10, [null, null])).toEqual([7, 9]);
  });
  it("is null when the window does not fit or the regimen is unknown", () => {
    expect(snapshotWindow(other, 7, [null, null])).toBeNull();
    expect(snapshotWindow(undefined, 21, [null, null])).toBeNull();
  });
  it("a care-team override wins", () => {
    expect(snapshotWindow(other, 21, [5, 9])).toEqual([5, 9]);
  });
});
