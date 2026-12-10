import { calculateApproximatePositions } from "./ephemeris.mjs";

const byId = (id) => {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`StarClock is missing the required #${id} element.`);
  }
  return element;
};

const clock = byId("clock");
const panel = byId("ephemeris-panel");
const dateInput = byId("ephemeris-date");
const latitudeInput = byId("latitude");
const longitudeInput = byId("longitude");
const status = byId("status");
const positionList = byId("position-list");
const animateButton = byId("animate");
const planetLayer = byId("planet-layer");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const ringSettings = {
  second: { radius: 0.42, count: 60 },
  minute: { radius: 0.35, count: 60 },
  hour: { radius: 0.28, count: 24 },
  day: { radius: 0.205, count: 31 },
  month: { radius: 0.13, count: 12 },
  year: { radius: 0.485, count: 72 },
};

let positions = null;
let selectedLongitude = null;
let animationVersion = 0;
let previousCalendarKey = "";

function localDateValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildRing(id, values, radius) {
  const ring = byId(id);
  const { count } = ringSettings[id];
  const clockRadius = clock.clientWidth * radius;
  const items = document.createDocumentFragment();

  values.forEach((value, index) => {
    const item = document.createElement("li");
    const angle = (360 * index) / count;
    item.dataset.index = String(index);
    item.textContent = value;
    item.style.transform = `rotate(${angle}deg) translateX(${clockRadius}px) rotate(${-angle}deg)`;
    if (id === "year" && index % 3 !== 0) {
      item.className = "minor-tick";
    }
    items.append(item);
  });

  ring.replaceChildren(items);
}

function updateRing(id, index, count, angle = (360 * index) / count) {
  const ring = byId(id);
  const radius = clock.clientWidth * ringSettings[id].radius;
  ring.style.transform = "none";
  ring.querySelectorAll("li").forEach((item, itemIndex) => {
    if (id === "year") {
      const isActive = itemIndex === index;
      const showLabel = itemIndex % 3 === 0 && !isActive;
      const label = showLabel ? `${String(itemIndex * 5).padStart(3, "0")}°` : "";
      if (item.textContent !== label) {
        item.textContent = label;
      }
      item.classList.toggle("minor-tick", !showLabel);
    }
    item.classList.toggle("active", itemIndex === index);
    const positionAngle = (360 * itemIndex) / count - angle;
    item.style.transform =
      `rotate(${positionAngle}deg) translateX(${radius}px) rotate(${-positionAngle}deg)`;
  });
}

function refreshDials(now = new Date()) {
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const calendarKey = `${now.getFullYear()}-${now.getMonth()}-${daysInMonth}`;

  if (calendarKey !== previousCalendarKey) {
    buildRing("day", Array.from({ length: daysInMonth }, (_, i) => String(i + 1).padStart(2, "0")), ringSettings.day.radius);
    previousCalendarKey = calendarKey;
  }

  const second = now.getSeconds();
  const minute = now.getMinutes();
  const hour = now.getHours();
  const day = now.getDate() - 1;
  const month = now.getMonth();
  const yearStart = new Date(now.getFullYear(), 0, 1);
  const yearLength = new Date(now.getFullYear() + 1, 0, 1) - yearStart;
  const yearProgress = ((now - yearStart) / yearLength) * 360;
  const yearAngle = Math.round((selectedLongitude ?? yearProgress) / 5) * 5;

  updateRing("second", second, ringSettings.second.count);
  updateRing("minute", minute, ringSettings.minute.count);
  updateRing("hour", hour, ringSettings.hour.count);
  updateRing("day", day, daysInMonth);
  updateRing("month", month, ringSettings.month.count);
  updateRing("year", Math.round(yearAngle / 5) % ringSettings.year.count, ringSettings.year.count, yearAngle);
}

function initializeDials() {
  const now = new Date();
  const numericValues = (count, start = 0) =>
    Array.from({ length: count }, (_, index) => String(index + start).padStart(2, "0"));

  buildRing("second", numericValues(60), ringSettings.second.radius);
  buildRing("minute", numericValues(60), ringSettings.minute.radius);
  buildRing("hour", numericValues(24), ringSettings.hour.radius);
  buildRing("month", numericValues(12, 1), ringSettings.month.radius);
  buildRing(
    "year",
    Array.from({ length: ringSettings.year.count }, (_, index) =>
      index % 3 === 0 ? `${String(index * 5).padStart(3, "0")}°` : ""
    ),
    ringSettings.year.radius
  );
  dateInput.value = localDateValue(now);
  refreshDials(now);
}

function reflowDials() {
  Object.entries(ringSettings).forEach(([id, settings]) => {
    const values = Array.from(byId(id).children, (item) => item.textContent);
    buildRing(id, values, settings.radius);
  });
  refreshDials();
}

function showPositions(data, date, latitude, longitude) {
  positionList.replaceChildren();

  data.forEach((body) => {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    const details = document.createElement("span");
    const zodiac = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
    const sign = zodiac[Math.floor(body.longitude / 30)];

    name.textContent = body.name;
    details.textContent = `${body.longitude.toFixed(2)}° ${sign} · ${body.latitude.toFixed(2)}° latitude`;
    item.append(name, details);
    positionList.append(item);
  });

  status.textContent =
    `Approximate geocentric positions for ${date} at 12:00 UTC. ` +
    `Observer coordinates: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}; they do not alter this model. ` +
    "The degree dial aligns the Sun to the center line.";
}

function clearMarkers() {
  animationVersion += 1;
  planetLayer.replaceChildren();
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, reduceMotion.matches ? 0 : milliseconds));
}

function positionMarker(marker, longitude, radius) {
  const angle = (longitude * Math.PI) / 180;
  marker.style.left = `${50 + Math.cos(angle) * radius * 100}%`;
  marker.style.top = `${50 + Math.sin(angle) * radius * 100}%`;
}

async function animatePositions() {
  if (!positions) {
    return;
  }

  clearMarkers();
  const currentAnimation = animationVersion;
  const markers = positions.map((body, index) => {
    const marker = document.createElement("div");
    const label = document.createElement("span");
    const slug = body.name.toLowerCase();

    marker.className = `planet-marker planet--${slug}`;
    marker.setAttribute("aria-label", body.name);
    label.className = "planet-label";
    label.textContent = body.name;
    marker.append(label);
    planetLayer.append(marker);
    return { body, index, marker };
  });

  status.textContent = "Animation: gathering the planets at the center.";
  for (const { marker } of markers) {
    marker.classList.add("visible");
    await wait(100);
    if (currentAnimation !== animationVersion) return;
  }

  status.textContent = "Animation: tracing the planets outward.";
  markers.forEach(({ marker, index }) => {
    positionMarker(marker, (310 + index * 51.4) % 360, 0.06 + index * 0.008);
  });
  await wait(900);
  if (currentAnimation !== animationVersion) return;

  markers.forEach(({ marker, index }) => {
    positionMarker(marker, (310 + index * 51.4) % 360, 0.16 + index * 0.012);
  });
  await wait(900);
  if (currentAnimation !== animationVersion) return;

  status.textContent = "Animation: placing the planets at their approximate longitudes.";
  markers.forEach(({ body, marker }) => {
    positionMarker(marker, body.longitude - selectedLongitude, 0.465);
  });
  await wait(900);
  if (currentAnimation !== animationVersion) return;
  status.textContent = "Planets are aligned to the Sun and shown around the outer circumference.";
}

function handleEphemerisUpdate(event) {
  event.preventDefault();
  const date = dateInput.value;
  const latitude = Number(latitudeInput.value);
  const longitude = Number(longitudeInput.value);

  if (!date || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    status.textContent = "Enter a valid date, latitude, and longitude.";
    return;
  }
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    status.textContent = "Latitude must be between -90 and 90; longitude must be between -180 and 180.";
    return;
  }

  try {
    positions = calculateApproximatePositions(date);
    selectedLongitude = positions.find((body) => body.name === "Sun").longitude;
    clearMarkers();
    showPositions(positions, date, latitude, longitude);
    refreshDials();
    animateButton.disabled = false;
  } catch (error) {
    positions = null;
    selectedLongitude = null;
    animateButton.disabled = true;
    status.textContent = error instanceof Error ? error.message : "Unable to calculate planetary positions.";
  }
}

function useLocation() {
  if (!navigator.geolocation) {
    status.textContent = "Location access is not available in this browser.";
    return;
  }

  status.textContent = "Requesting your location…";
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      latitudeInput.value = coords.latitude.toFixed(5);
      longitudeInput.value = coords.longitude.toFixed(5);
      status.textContent = "Location added. Update positions to continue.";
    },
    (error) => {
      status.textContent =
        error.code === error.PERMISSION_DENIED
          ? "Location permission was denied. You can enter coordinates instead."
          : "Unable to retrieve your location. You can enter coordinates instead.";
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
  );
}

function resetTimepiece() {
  clearMarkers();
  positions = null;
  selectedLongitude = null;
  animateButton.disabled = true;
  positionList.replaceChildren();
  dateInput.value = localDateValue();
  latitudeInput.value = "0";
  longitudeInput.value = "0";
  status.textContent = "Set a date and update positions to begin.";
  refreshDials();
}

byId("clock-center").addEventListener("click", () => {
  panel.hidden = false;
  dateInput.focus();
});
byId("close-panel").addEventListener("click", () => {
  panel.hidden = true;
  byId("clock-center").focus();
});
byId("ephemeris-form").addEventListener("submit", handleEphemerisUpdate);
byId("locate-location").addEventListener("click", useLocation);
animateButton.addEventListener("click", animatePositions);
byId("reset").addEventListener("click", resetTimepiece);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !panel.hidden) {
    panel.hidden = true;
    byId("clock-center").focus();
  }
});

initializeDials();
window.setInterval(() => refreshDials(), 1000);
window.addEventListener("resize", reflowDials);
