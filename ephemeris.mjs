const ORBITS = {
  Sun: { period: 365.26, eccentricity: 0.0167, inclination: 0, axis: 1.0 },
  Moon: { period: 27.32, eccentricity: 0.0549, inclination: 5.14, axis: 0.00257 },
  Mercury: { period: 87.97, eccentricity: 0.2056, inclination: 7.0, axis: 0.387 },
  Venus: { period: 224.7, eccentricity: 0.0068, inclination: 3.39, axis: 0.723 },
  Mars: { period: 686.98, eccentricity: 0.0934, inclination: 1.85, axis: 1.524 },
  Jupiter: { period: 4332.59, eccentricity: 0.0484, inclination: 1.31, axis: 5.203 },
  Saturn: { period: 10759.22, eccentricity: 0.0539, inclination: 2.49, axis: 9.537 }
};

const NODE_PERIOD = 6798.383;

function parseDate(value) {
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    return {
      year: value.getUTCFullYear(),
      month: value.getUTCMonth() + 1,
      day: value.getUTCDate()
    };
  }

  const match = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(value));
  if (!match) {
    throw new Error("Date must use DD.MM.YYYY format.");
  }

  const [, dayText, monthText, yearText] = match;
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const check = new Date(Date.UTC(year, month - 1, day));

  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new Error("Date is not a valid calendar date.");
  }

  return { year, month, day };
}

function getJulianDay({ year, month, day }) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;

  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045 +
    0.5
  );
}

function normalizeDegrees(degrees) {
  return ((degrees % 360) + 360) % 360;
}

function calculatePosition(julianDay, { period, eccentricity, inclination, axis }) {
  const meanAnomaly = (2 * Math.PI * (julianDay % period)) / period;
  let eccentricAnomaly = meanAnomaly;

  for (let iteration = 0; iteration < 5; iteration += 1) {
    eccentricAnomaly -=
      (eccentricAnomaly - eccentricity * Math.sin(eccentricAnomaly) - meanAnomaly) /
      (1 - eccentricity * Math.cos(eccentricAnomaly));
  }

  const trueAnomaly =
    2 *
    Math.atan(
      Math.sqrt((1 + eccentricity) / (1 - eccentricity)) *
        Math.tan(eccentricAnomaly / 2)
    );
  const longitude = normalizeDegrees((trueAnomaly * 180) / Math.PI);
  const latitude = Math.sin(trueAnomaly) * inclination;
  const distance =
    (axis * (1 - eccentricity ** 2)) /
    (1 + eccentricity * Math.cos(trueAnomaly));
  const meanMotion = (2 * Math.PI) / period;
  const longitudeSpeed =
    Math.sqrt(1 / axis) *
    (1 + eccentricity * Math.cos(trueAnomaly)) *
    Math.sqrt(1 / (1 - eccentricity ** 2)) *
    (180 / Math.PI) *
    meanMotion;

  return {
    longitude: Number(longitude.toFixed(2)),
    latitude: Number(latitude.toFixed(2)),
    distance: Number(distance.toFixed(4)),
    longitudeSpeed: Number(longitudeSpeed.toFixed(4)),
    latitudeSpeed: Number(
      ((longitudeSpeed * Math.cos(trueAnomaly) * inclination) / (180 / Math.PI)).toFixed(4)
    ),
    distanceSpeed: Number(
      ((axis * eccentricity * Math.sin(trueAnomaly) * longitudeSpeed) / (180 / Math.PI)).toFixed(4)
    )
  };
}

function calculateTrueNode(julianDay) {
  const longitudeSpeed = (-360 / NODE_PERIOD);
  const longitude = normalizeDegrees((julianDay - 2451545.0) * longitudeSpeed);

  return {
    longitude: Number(longitude.toFixed(2)),
    latitude: 0,
    distance: 1,
    longitudeSpeed,
    latitudeSpeed: 0,
    distanceSpeed: 0,
    body: "Node",
    nodeType: "True"
  };
}

export const approximateProvider = Object.assign(
  ({ julianDay }) => ({
    planets: Object.fromEntries(
      Object.entries(ORBITS).map(([name, orbit]) => [
        name,
        calculatePosition(julianDay, orbit)
      ])
    ),
    trueNode: calculateTrueNode(julianDay)
  }),
  { source: "Glimpse approximate orbital model" }
);

export async function getEphemeris(dateValue, coordinates, provider = approximateProvider) {
  const date = parseDate(dateValue);
  const latitude = Number(coordinates?.latitude);
  const longitude = Number(coordinates?.longitude);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error("Valid observer coordinates are required.");
  }
  if (typeof provider !== "function") {
    throw new TypeError("Ephemeris provider must be a function.");
  }

  const normalizedCoordinates = { latitude, longitude };
  const julianDay = getJulianDay(date);
  const result = await provider({
    date,
    julianDay,
    coordinates: normalizedCoordinates
  });

  if (!result || typeof result.planets !== "object" || !result.planets || !result.trueNode) {
    throw new Error("Ephemeris provider returned an invalid result.");
  }

  for (const [name, position] of [
    ...Object.entries(result.planets),
    ["True Node", result.trueNode]
  ]) {
    if (
      !position ||
      !Number.isFinite(position.longitude) ||
      !Number.isFinite(position.latitude) ||
      !Number.isFinite(position.distance)
    ) {
      throw new Error(`Ephemeris provider returned an invalid position for ${name}.`);
    }
  }

  const formattedDate = `${String(date.day).padStart(2, "0")}.${String(date.month).padStart(2, "0")}.${date.year}`;

  return {
    source: result.source || provider.source || "Custom ephemeris provider",
    date: formattedDate,
    julianDay,
    coordinates: normalizedCoordinates,
    planets: result.planets,
    trueNode: result.trueNode
  };
}
