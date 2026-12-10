import assert from "node:assert/strict";
import test from "node:test";
import { calculateApproximatePositions } from "../ephemeris.mjs";

test("calculates finite longitudes for each displayed body", () => {
  const positions = calculateApproximatePositions("2024-06-21");

  assert.deepEqual(
    positions.map(({ name }) => name),
    ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"]
  );
  for (const body of positions) {
    assert.ok(Number.isFinite(body.longitude));
    assert.ok(body.longitude >= 0 && body.longitude < 360);
    assert.ok(Number.isFinite(body.latitude));
    assert.ok(Number.isFinite(body.distance) && body.distance > 0);
  }
});

test("accepts leap days and rejects impossible or malformed dates", () => {
  assert.equal(calculateApproximatePositions("2024-02-29").length, 7);
  assert.throws(() => calculateApproximatePositions("2023-02-29"), /valid calendar date/);
  assert.throws(() => calculateApproximatePositions("21.06.2024"), /valid calendar date/);
});

test("returns repeatable positions that change with the selected date", () => {
  assert.deepEqual(
    calculateApproximatePositions("2024-06-21"),
    calculateApproximatePositions("2024-06-21")
  );
  assert.notDeepEqual(
    calculateApproximatePositions("2024-06-21"),
    calculateApproximatePositions("2024-06-22")
  );
});
