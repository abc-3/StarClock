import assert from "node:assert/strict";
import test from "node:test";
import { getEphemeris } from "../ephemeris.mjs";

const coordinates = { latitude: 40.7128, longitude: -74.006 };

test("calculates finite approximate positions for the displayed date", async () => {
  const result = await getEphemeris("01.01.2025", coordinates);

  assert.equal(result.source, "Glimpse approximate orbital model");
  assert.equal(result.date, "01.01.2025");
  assert.ok(result.julianDay > 2_400_000);
  assert.equal(Object.keys(result.planets).length, 7);

  for (const position of [...Object.values(result.planets), result.trueNode]) {
    assert.ok(Number.isFinite(position.longitude));
    assert.ok(Number.isFinite(position.latitude));
    assert.ok(Number.isFinite(position.distance));
  }
});

test("supports replacing the approximation with an injected provider", async () => {
  const provider = async ({ julianDay, coordinates: receivedCoordinates }) => ({
    source: "Test provider",
    planets: {
      Sun: { longitude: 123, latitude: 0, distance: 1 }
    },
    trueNode: { longitude: 321, latitude: 0, distance: 1 },
    julianDay,
    coordinates: receivedCoordinates
  });

  const result = await getEphemeris("01.01.2025", coordinates, provider);

  assert.equal(result.source, "Test provider");
  assert.equal(result.planets.Sun.longitude, 123);
  assert.deepEqual(result.coordinates, coordinates);
});

test("rejects an invalid date and invalid provider positions", async () => {
  await assert.rejects(getEphemeris("31.02.2025", coordinates), /valid calendar date/);

  const invalidProvider = () => ({
    planets: { Sun: { longitude: Number.NaN, latitude: 0, distance: 1 } },
    trueNode: { longitude: 0, latitude: 0, distance: 1 }
  });

  await assert.rejects(
    getEphemeris("01.01.2025", coordinates, invalidProvider),
    /invalid position for Sun/
  );
});
