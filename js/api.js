// =============================================
//  SmartFlightPlan — API Service
//  Base URL: غيّره لو الـ backend شغال على بورت تاني
// =============================================
const API_BASE = "http://127.0.0.1:5000";

// ── Auth helpers ──────────────────────────────
function getToken() {
  return localStorage.getItem("sfp_token");
}

function getUser() {
  const u = localStorage.getItem("sfp_user");
  return u ? JSON.parse(u) : null;
}

function isLoggedIn() {
  return !!getToken();
}

function saveSession(token, user) {
  localStorage.setItem("sfp_token", token);
  localStorage.setItem("sfp_user", JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem("sfp_token");
  localStorage.removeItem("sfp_user");
}

// ── Core fetch wrapper ────────────────────────
async function apiRequest(method, path, body = null, requiresAuth = true) {
  const headers = { "Content-Type": "application/json" };
  if (requiresAuth) {
    const token = getToken();
    if (!token) {
      window.location.href = "login.html";
      return;
    }
    headers["Authorization"] = `Bearer ${token}`;
  }

  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${API_BASE}${path}`, opts);

  if (res.status === 401) {
    clearSession();
    window.location.href = "login.html";
    return;
  }

  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

// ── Auth ──────────────────────────────────────
async function login(pilotId, password) {
  return apiRequest("POST", "/auth/login", { id: pilotId, password }, false);
}

function logout() {
  clearSession();
  window.location.href = "login.html";
}

// ── Airports ──────────────────────────────────
async function getAirports(limit = 100) {
  return apiRequest("GET", `/airports/?limit=${limit}&region=middle_east`);
}

async function searchAirports(q) {
  return apiRequest("GET", `/airports/search?q=${encodeURIComponent(q)}`);
}

async function getAirport(id) {
  return apiRequest("GET", `/airports/${id}`);
}

// ── Aircraft ──────────────────────────────────
async function getAircraftList() {
  return apiRequest("GET", "/aircraft/", null, false); // no auth required on aircraft route
}

async function getAircraftDetails(id) {
  return apiRequest("GET", `/aircraft/${id}`, null, false);
}

// ── Flights ───────────────────────────────────
async function getFlights() {
  return apiRequest("GET", "/flights/");
}

async function createFlight(payload) {
  return apiRequest("POST", "/flights/", payload);
}

async function updateFlight(id, payload) {
  return apiRequest("PATCH", `/flights/${id}`, payload);
}

async function deleteFlight(id) {
  return apiRequest("DELETE", `/flights/${id}`);
}

// ── Weather ───────────────────────────────────
async function getWeather(airportId) {
  return apiRequest("GET", `/weather/${airportId}`);
}

async function previewWeather(airportId) {
  return apiRequest("GET", `/weather/preview/${airportId}`);
}

// ── NOTAMs ────────────────────────────────────
async function getNotams(icao = "") {
  const q = icao ? `?icao=${icao}` : "";
  return apiRequest("GET", `/notams/${q}`);
}

// ── Guard: redirect to login if not authenticated ──
function requireAuth() {
  if (!isLoggedIn()) {
    window.location.href = "login.html";
  }
}

// ── Airport Info (Runways + Frequencies) ──────
async function getAirportInfo(icao) {
  return apiRequest("GET", `/airports/${icao}/info`);
}
