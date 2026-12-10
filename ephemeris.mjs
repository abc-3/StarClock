const celestialBodies = [
  { name: "Sun", period: 365.26, eccentricity: 0.0167, inclination: 0, axis: 1.0 },
  { name: "Moon", period: 27.32, eccentricity: 0.0549, inclination: 5.14, axis: 0.00257 },
  { name: "Mercury", period: 87.97, eccentricity: 0.2056, inclination: 7.0, axis: 0.387 },
  { name: "Venus", period: 224.7, eccentricity: 0.0068, inclination: 3.39, axis: 0.723 },
  { name: "Mars", period: 686.98, eccentricity: 0.0934, inclination: 1.85, axis: 1.524 },
  { name: "Jupiter", period: 4332.59, eccentricity: 0.0484, inclination: 1.31, axis: 5.203 },
  { name: "Saturn", period: 10759.22, eccentricity: 0.0539, inclination: 2.49, axis: 9.537 },
];

function parseDate(dateString) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match) {
    throw new Error("Enter a valid calendar date.");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const monthLengths = [
    31,
    year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28,
    31, 30, 31, 30, 31, 31, 30, 31, 30, 31,
  ];

  if (year < 1 || month < 1 || month > 12 || day < 1 || day > monthLengths[month - 1]) {
    throw new Error("Enter a valid calendar date.");
  }

  return { year, month, day };
}

function julianDayAtNoonUtc(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const adjustedYear = year + 4800 - a;
  const adjustedMonth = month + 12 * a - 3;
  const dayNumber =
    day +
    Math.floor((153 * adjustedMonth + 2) / 5) +
    365 * adjustedYear +
    Math.floor(adjustedYear / 4) -
    Math.floor(adjustedYear / 100) +
    Math.floor(adjustedYear / 400) -
    32045;

  return dayNumber + 0.5;
}

function normalizeDegrees(degrees) {
  return ((degrees % 360) + 360) % 360;
}

function calculateBody(body, julianDay) {
  const meanAnomaly = (2 * Math.PI * (julianDay % body.period)) / body.period;
  let eccentricAnomaly = meanAnomaly;

  for (let iteration = 0; iteration < 5; iteration += 1) {
    eccentricAnomaly -=
      (eccentricAnomaly - body.eccentricity * Math.sin(eccentricAnomaly) - meanAnomaly) /
      (1 - body.eccentricity * Math.cos(eccentricAnomaly));
  }

  const trueAnomaly =
    2 *
    Math.atan(
      Math.sqrt((1 + body.eccentricity) / (1 - body.eccentricity)) *
        Math.tan(eccentricAnomaly / 2)
    );
  const radius =
    (body.axis * (1 - body.eccentricity ** 2)) /
    (1 + body.eccentricity * Math.cos(trueAnomaly));

  return {
    name: body.name,
    longitude: normalizeDegrees((trueAnomaly * 180) / Math.PI),
    latitude: Math.sin(trueAnomaly) * body.inclination,
    distance: radius,
  };
}

export function calculateApproximatePositions(dateString) {
  const { year, month, day } = parseDate(dateString);
  const julianDay = julianDayAtNoonUtc(year, month, day);
  return celestialBodies.map((body) => calculateBody(body, julianDay));
}
