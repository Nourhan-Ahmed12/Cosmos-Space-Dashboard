
/* ============================================
   COSMOS - Space Dashboard
   ============================================ */

/* -------- Constants -------- */
const NASA_API_KEY = "Ku9QVMh1mc6UiEN9XQPfiKt3SlWe47CPQYx0ndJz"; 
const NASA_APOD_URL = "https://api.nasa.gov/planetary/apod";
const SPACEDEVS_URL = "https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=10&mode=normal";
const SOLAR_SYSTEM_API = "https://solar-system-opendata-proxy.vercel.app/api/planets";


let planetsData = {};

const PLANET_DESCRIPTIONS = {
  mercury: "Mercury is the smallest planet in our solar system and closest to the Sun, with barely any atmosphere to retain heat.",
  venus: "Venus is the second planet from the Sun and Earth's closest neighbor, wrapped in a thick, toxic atmosphere.",
  earth: "Earth is the third planet from the Sun and the only astronomical object known to harbor life.",
  mars: "Mars, the Red Planet, is a dusty, cold desert world with a thin atmosphere and traces of ancient water.",
  jupiter: "Jupiter is the largest planet in our solar system, a gas giant famous for its Great Red Spot.",
  saturn: "Saturn is the sixth planet from the Sun, easily recognized by its spectacular ring system.",
  uranus: "Uranus is an ice giant that rotates on its side, giving it extreme seasonal changes.",
  neptune: "Neptune is the most distant planet from the Sun, a dark, windy ice giant.",
};


function $(id) {
  return document.getElementById(id);
}

function todayISO() {
  const d = new Date();
  return d.toISOString().split("T")[0]; 
}

function formatDisplayDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function fmtNumber(num, unit = "") {
  if (num === null || num === undefined) return "N/A";
  return num.toLocaleString("en-US") + (unit ? ` ${unit}` : "");
}

function kelvinToCelsius(k) {
  if (k === null || k === undefined) return null;
  return Math.round(k - 273.15);
}

/* ============================================
   NAVIGATION (sidebar links + mobile toggle)
   ============================================ */
function initNavigation() {
  const navLinks = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll(".app-section");
  const sidebar = $("sidebar");
  const sidebarToggle = $("sidebar-toggle");

  const overlay = document.createElement("div");
  overlay.className = "sidebar-overlay hidden";
  document.body.appendChild(overlay);

  function openSidebar() {
    sidebar.classList.add("sidebar-open");
    overlay.classList.remove("hidden");
  }

  function closeSidebar() {
    sidebar.classList.remove("sidebar-open");
    overlay.classList.add("hidden");
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const target = link.dataset.section;

      sections.forEach((sec) => {
        sec.classList.toggle("hidden", sec.dataset.section !== target);
      });

      navLinks.forEach((l) => {
        l.classList.remove("bg-blue-500/10", "text-blue-400");
        l.classList.add("text-slate-300");
      });
      link.classList.add("bg-blue-500/10", "text-blue-400");
      link.classList.remove("text-slate-300");

      if (window.innerWidth < 1024) {
        closeSidebar();
      }
    });
  });

  sidebarToggle?.addEventListener("click", () => {
    sidebar.classList.contains("sidebar-open") ? closeSidebar() : openSidebar();
  });

  overlay.addEventListener("click", closeSidebar);
}

/* ============================================
   SECTION 1: TODAY IN SPACE (NASA APOD)
   ============================================ */
function initAPOD() {
  const dateInput = $("apod-date-input");
  const dateLabel = dateInput.parentElement.querySelector("span");
  const today = todayISO();

  dateInput.max = today;
  dateInput.value = today;
  if (dateLabel) dateLabel.textContent = formatDisplayDate(today);

  dateInput.addEventListener("change", () => {
    if (dateLabel) dateLabel.textContent = formatDisplayDate(dateInput.value);
  });

  $("load-date-btn").addEventListener("click", () => {
    fetchAPOD(dateInput.value);
  });

  $("today-apod-btn").addEventListener("click", () => {
    const t = todayISO();
    dateInput.value = t;
    if (dateLabel) dateLabel.textContent = formatDisplayDate(t);
    fetchAPOD(t);
  });

  fetchAPOD(today);
}

async function fetchAPOD(date) {
  toggleAPODLoading(true);
  try {
    const url = `${NASA_APOD_URL}?api_key=${NASA_API_KEY}&date=${date}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`NASA API error: ${res.status}`);
    const data = await res.json();
    renderAPOD(data);
  } catch (err) {
    console.error("Failed to load APOD:", err);
    $("apod-title").textContent = "Couldn't load this date";
    $("apod-explanation").textContent =
      "Something went wrong fetching NASA's image for this date. Try another date.";
  } finally {
    toggleAPODLoading(false);
  }
}

function renderAPOD(data) {
  $("apod-date").textContent = `Astronomy Picture of the Day - ${formatDisplayDate(data.date)}`;
  $("apod-title").textContent = data.title;
  $("apod-date-detail").innerHTML = `<i class="far fa-calendar mr-2"></i>${data.date}`;
  $("apod-explanation").textContent = data.explanation;
  $("apod-copyright").textContent = data.copyright
    ? `© ${data.copyright.trim()}`
    : "© Public Domain / NASA";
  $("apod-date-info").textContent = data.date;
  $("apod-media-type").textContent = data.media_type === "video" ? "Video" : "Image";

  const container = $("apod-image-container");
  const imageEl = $("apod-image");

  const oldIframe = container.querySelector("iframe");
  if (oldIframe) oldIframe.remove();

  if (data.media_type === "image") {
    imageEl.classList.remove("hidden");
    imageEl.src = data.hdurl || data.url;
    imageEl.alt = data.title;
  } else if (data.media_type === "video") {
    imageEl.classList.add("hidden");
    const iframe = document.createElement("iframe");
    iframe.src = data.url;
    iframe.className = "w-full h-full";
    iframe.setAttribute("frameborder", "0");
    iframe.allowFullscreen = true;
    container.appendChild(iframe);
  }
}

function toggleAPODLoading(isLoading) {
  $("apod-loading").classList.toggle("hidden", !isLoading);
  $("apod-image").classList.toggle("hidden", isLoading);
}

/* ============================================
   SECTION 2: LAUNCHES (SpaceDevs API)
   ============================================ */
function initLaunches() {
  fetchLaunches();
}

async function fetchLaunches() {
  try {
    const res = await fetch(SPACEDEVS_URL);
    if (!res.ok) throw new Error(`SpaceDevs API error: ${res.status}`);
    const data = await res.json();
    renderLaunches(data.results);
  } catch (err) {
    console.error("Failed to load launches:", err);
  }
}

function daysUntil(dateStr) {
  const diff = new Date(dateStr) - new Date();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function statusBadgeClass(statusName) {
  const map = {
    Go: "bg-green-500/90",
    "Go for Launch": "bg-green-500/90",
    Success: "bg-green-500/90",
    TBD: "bg-blue-500/90",
    TBC: "bg-yellow-500/90",
    Hold: "bg-red-500/90",
    Failure: "bg-red-500/90",
  };
  return map[statusName] || "bg-slate-500/90";
}

function renderLaunches(launches) {
  if (!launches || launches.length === 0) return;

  $("featured-launch").innerHTML = featuredLaunchHTML(launches[0]);

  const grid = $("launches-grid");
  grid.innerHTML = launches.slice(1).map(launchCardHTML).join("");

  $("launches-count").textContent = `${launches.length} Launches`;
  $("launches-count-mobile").textContent = launches.length;
}

function featuredLaunchHTML(launch) {
  const date = new Date(launch.net);
  const dateStr = date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const timeStr = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";
  const days = daysUntil(launch.net);
  const provider = launch.launch_service_provider?.name || "Unknown";
  const rocket = launch.rocket?.configuration?.name || "Unknown";
  const location = launch.pad?.location?.name || "Unknown";
  const country = launch.pad?.location?.country_code || "—";
  const status = launch.status?.name || "TBD";
  const description = launch.mission?.description || "No mission description available yet.";
  const image = launch.image;

  return `
    <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
      <div class="absolute inset-0 bg-linear-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-8">
        <div class="flex flex-col justify-between">
          <div>
            <div class="flex items-center gap-3 mb-4">
              <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold flex items-center gap-2">
                <i class="fas fa-star"></i> Featured Launch
              </span>
              <span class="px-4 py-1.5 bg-green-500/20 text-green-400 rounded-full text-sm font-semibold">${status}</span>
            </div>
            <h3 class="text-3xl font-bold mb-3 leading-tight">${launch.name}</h3>
            <div class="flex flex-col xl:flex-row xl:items-center gap-4 mb-6 text-slate-400">
              <div class="flex items-center gap-2"><i class="fas fa-building"></i><span>${provider}</span></div>
              <div class="flex items-center gap-2"><i class="fas fa-rocket"></i><span>${rocket}</span></div>
            </div>
            <div class="inline-flex items-center gap-3 px-6 py-3 bg-linear-to-r from-blue-500/20 to-purple-500/20 rounded-xl mb-6">
              <i class="fas fa-clock text-2xl text-blue-400"></i>
              <div>
                <p class="text-2xl font-bold text-blue-400">${days}</p>
                <p class="text-xs text-slate-400">Days Until Launch</p>
              </div>
            </div>
            <div class="grid xl:grid-cols-2 gap-4 mb-6">
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-calendar"></i>Launch Date</p>
                <p class="font-semibold">${dateStr}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-clock"></i>Launch Time</p>
                <p class="font-semibold">${timeStr}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-map-marker-alt"></i>Location</p>
                <p class="font-semibold text-sm">${location}</p>
              </div>
              <div class="bg-slate-900/50 rounded-xl p-4">
                <p class="text-xs text-slate-400 mb-1 flex items-center gap-2"><i class="fas fa-globe"></i>Country</p>
                <p class="font-semibold">${country}</p>
              </div>
            </div>
            <p class="text-slate-300 leading-relaxed mb-6">${description}</p>
          </div>
          <div class="flex flex-col md:flex-row gap-3">
            <button class="flex-1 self-start md:self-center px-6 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold flex items-center justify-center gap-2">
              <i class="fas fa-info-circle"></i> View Full Details
            </button>
            <div class="icons self-end md:self-center">
              <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors"><i class="far fa-heart"></i></button>
              <button class="px-4 py-3 bg-slate-700 rounded-xl hover:bg-slate-600 transition-colors"><i class="fas fa-bell"></i></button>
            </div>
          </div>
        </div>
        <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer">
      <div class="relative h-48 bg-slate-900/50 flex items-center justify-center overflow-hidden">
        ${
          image
            ? `<img src="${image}" alt="${launch.name}" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110">`
            : `<i class="fas fa-rocket text-5xl text-slate-700"></i>`
        }
        <div class="absolute top-3 right-3">
          <span class="px-3 py-1 ${statusBadgeClass(status)} text-white backdrop-blur-sm rounded-full text-xs font-semibold">
            ${status}
          </span>
        </div>
      </div>
      </div>
    </div>
  `;
}

function launchCardHTML(launch) {
  const date = new Date(launch.net);
  const dateStr = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const timeStr = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";
  const provider = launch.launch_service_provider?.name || "Unknown";
  const rocket = launch.rocket?.configuration?.name || "Unknown";
  const padName = launch.pad?.name || "";
  const locationName = launch.pad?.location?.name || "";
  const status = launch.status?.name || "TBD";
  const image = launch.image;

  return `
    <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer">
      <div class="relative h-48 bg-slate-900/50 flex items-center justify-center overflow-hidden">
        ${
          image
            ? `<img src="${image}" alt="${launch.name}" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110">`
            : `<i class="fas fa-rocket text-5xl text-slate-700"></i>`
        }
        <div class="absolute top-3 right-3">
          <span class="px-3 py-1 ${statusBadgeClass(status)} text-white backdrop-blur-sm rounded-full text-xs font-semibold">
            ${status}
          </span>
        </div>
      </div>
      <div class="p-5">
        <div class="mb-3">
          <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">${launch.name}</h4>
          <p class="text-sm text-slate-400 flex items-center gap-2"><i class="fas fa-building text-xs"></i>${provider}</p>
        </div>
        <div class="space-y-2 mb-4">
          <div class="flex items-center gap-2 text-sm"><i class="fas fa-calendar text-slate-500 w-4"></i><span class="text-slate-300">${dateStr}</span></div>
          <div class="flex items-center gap-2 text-sm"><i class="fas fa-clock text-slate-500 w-4"></i><span class="text-slate-300">${timeStr}</span></div>
          <div class="flex items-center gap-2 text-sm"><i class="fas fa-rocket text-slate-500 w-4"></i><span class="text-slate-300">${rocket}</span></div>
          <div class="flex items-center gap-2 text-sm"><i class="fas fa-map-marker-alt text-slate-500 w-4"></i><span class="text-slate-300 line-clamp-1">${padName}${padName && locationName ? ", " : ""}${locationName}</span></div>
        </div>
        <div class="flex items-center gap-2 pt-4 border-t border-slate-700">
          <button class="flex-1 px-4 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-sm font-semibold">Details</button>
          <button class="px-3 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors"><i class="far fa-heart"></i></button>
        </div>
      </div>
    </div>
  `;
}

/* ============================================
   SECTION 3: PLANETS (Solar System OpenData API)
   ============================================ */
function initPlanets() {
  document.querySelectorAll(".planet-card").forEach((card) => {
    card.addEventListener("click", () => {
      renderPlanetDetail(card.dataset.planetId);
    });
  });
  fetchPlanets();
}

async function fetchPlanets() {
  try {
    const res = await fetch(SOLAR_SYSTEM_API);
    if (!res.ok) throw new Error(`Solar System API error: ${res.status}`);
    const data = await res.json();

    data.bodies
      .filter((b) => b.isPlanet)
      .forEach((body) => {
        planetsData[body.englishName.toLowerCase()] = body;
      });

    renderPlanetDetail("earth");
  } catch (err) {
    console.error("Failed to load planets:", err);
  }
}

function renderPlanetDetail(planetId) {
  const planet = planetsData[planetId];
  if (!planet) return;

  $("planet-detail-image").src = planet.image || `./assets/images/${planetId}.png`;
  $("planet-detail-image").alt = planet.englishName;
  $("planet-detail-name").textContent = planet.englishName;
  $("planet-detail-description").textContent =
    planet.description || `${planet.englishName} is one of the planets in our solar system.`;

  $("planet-distance").textContent = fmtNumber(planet.semimajorAxis, "km");
  $("planet-radius").textContent = fmtNumber(planet.meanRadius, "km");
  $("planet-mass").textContent = planet.mass
    ? `${planet.mass.massValue} × 10^${planet.mass.massExponent} kg`
    : "N/A";
  $("planet-density").textContent = planet.density ? `${planet.density} g/cm³` : "N/A";
  $("planet-orbital-period").textContent = planet.sideralOrbit
    ? `${fmtNumber(Math.round(planet.sideralOrbit))} days`
    : "N/A";
  $("planet-rotation").textContent = planet.sideralRotation
    ? `${Math.abs(planet.sideralRotation).toFixed(1)} hours`
    : "N/A";
  $("planet-moons").textContent = planet.moons ? planet.moons.length : 0;
  $("planet-gravity").textContent = planet.gravity ? `${planet.gravity} m/s²` : "N/A";

  $("planet-discoverer").textContent = planet.discoveredBy || "Known since antiquity";
  $("planet-discovery-date").textContent = planet.discoveryDate || "Ancient";
  $("planet-body-type").textContent = planet.type || planet.bodyType || "Planet";
  $("planet-volume").textContent = planet.vol
    ? `${planet.vol.volValue} × 10^${planet.vol.volExponent} km³`
    : "N/A";

  $("planet-perihelion").textContent = fmtNumber(planet.perihelion, "km");
  $("planet-aphelion").textContent = fmtNumber(planet.aphelion, "km");
  $("planet-eccentricity").textContent = planet.eccentricity ?? "N/A";
  $("planet-inclination").textContent = planet.inclination !== undefined ? `${planet.inclination}°` : "N/A";
  $("planet-axial-tilt").textContent = planet.axialTilt !== undefined ? `${planet.axialTilt}°` : "N/A";

  const celsius = kelvinToCelsius(planet.avgTemp);
  $("planet-temp").textContent = celsius !== null ? `${celsius}°C` : "N/A";
  $("planet-escape").textContent = planet.escape ? `${(planet.escape / 1000).toFixed(1)} km/s` : "N/A";

  document.querySelectorAll(".planet-card").forEach((card) => {
    const isActive = card.dataset.planetId === planetId;
    card.classList.toggle("ring-2", isActive);
    card.classList.toggle("ring-blue-500", isActive);
  });
}

/* ============================================
   INIT
   ============================================ */
document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initAPOD();
  initLaunches();
  initPlanets();
});