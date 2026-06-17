// ══════════════════════════════════════════════
//  SmartFlightPlan — Weather Page
//  يجيب current weather + 10-day forecast
//  من الباك بناءً على المطار المختار
// ══════════════════════════════════════════════

const WX_ICONS = {
  "clear sky":       "☀️", "mainly clear": "🌤️", "partly cloudy": "⛅",
  "overcast":        "☁️", "fog":          "🌫️", "drizzle":       "🌦️",
  "rain":            "🌧️", "heavy rain":   "⛈️", "snow":          "❄️",
  "thunderstorm":    "⛈️", "storm":        "🌩️", "windy":         "💨",
  "sunny":           "☀️", "clear":        "🌙",
};

function getWxIcon(condText = "") {
  const t = condText.toLowerCase();
  for (const [key, ico] of Object.entries(WX_ICONS)) {
    if (t.includes(key)) return ico;
  }
  return "🌤️";
}

function fmtDay(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-GB", { weekday: "short" });
}

function fmtDate(d) {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function showWxStatus(msg, type) {
  const bar = document.getElementById("wx-status");
  if (!bar) return;
  if (!msg) { bar.style.display = "none"; return; }
  const colors  = { info: "#1a3a5c", warn: "#5c4a00", error: "#5c1a1a" };
  const borders = { info: "#00AEEF", warn: "#ffcc00",  error: "#ff4444" };
  bar.style.cssText = `display:block;padding:8px 14px;border-radius:6px;font-size:13px;
    font-weight:600;background:${colors[type]||"#222"};margin-bottom:12px;
    border:1px solid ${borders[type]||"#555"};color:#fff;`;
  bar.textContent = msg;
}

// ── Fill current weather card ─────────────────
// الباك بيرجع: temperature_c, wind_speed_kmh, wind_direction_deg,
// weather_condition, visibility_km, pressure_hpa, humidity_pct
function fillCurrentCard(w, airportName) {
  const cond  = w?.weather_condition || "—";
  const tempC = w?.temperature_c     ?? "—";

  setText("wx-loc",       `📍 ${airportName || "Airport"}`);
  setText("wx-dayname",   new Date().toLocaleDateString("en-GB", { weekday: "long" }));
  setText("wx-datestr",   fmtDate(new Date()));
  setText("wx-cloud",     getWxIcon(cond));
  setText("wx-temp-main", tempC !== "—" ? `${tempC}°C` : "—");
  setText("wx-desc",      cond);
  setText("wx-feels",     "");
}

// ── Fill highlights card ──────────────────────
function fillHighlights(w) {
  const press   = w?.pressure_hpa       ?? "—";
  const hum     = w?.humidity_pct       ?? "—";
  const windDir = w?.wind_direction_deg ?? "—";
  const vis     = w?.visibility_km      ?? "—";
  const windKph = w?.wind_speed_kmh     ?? "—";
  const timeStr = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });

  setText("wx-pressure",   press   !== "—" ? `${press}`    : "—");
  setText("wx-humidity",   hum     !== "—" ? `${hum}`      : "—");
  setText("wx-wind-dir",   windDir !== "—" ? `${windDir}°` : "—");
  setText("wx-time",       timeStr);
  setText("wx-visibility", vis     !== "—" ? `${vis}`      : "—");
  setText("wx-wind-speed", windKph !== "—" ? `${windKph} KM/H` : "—");

  const humNote = document.getElementById("wx-hum-note");
  if (humNote && hum !== "—") {
    humNote.textContent = hum < 30 ? "Low — Stay Hydrated" : hum > 70 ? "High — Humid" : "Humidity is Good";
  }
}

// ── Fill 10-day forecast ──────────────────────
// الباك بيرجع predictions[] فيها:
// forecast_date, temperature_max_c, temperature_min_c, predicted_condition
function fillForecast(days) {
  const row = document.getElementById("wx-fc-row");
  if (!row || !days?.length) return;

  row.innerHTML = "";
  days.slice(0, 10).forEach((day, i) => {
    const dateStr  = day.forecast_date || day.date;
    const maxTemp  = day.temperature_max_c ?? "—";
    const minTemp  = day.temperature_min_c ?? "";
    const cond     = day.predicted_condition || "";
    const ico      = getWxIcon(cond);
    const label    = i === 0 ? "Today" : fmtDay(dateStr);
    const wind     = day.wind_speed_max_kmh    != null ? `💨 ${day.wind_speed_max_kmh} km/h` : "💨 —";
    const rain     = day.precipitation_probability_max_pct != null ? `🌧️ ${day.precipitation_probability_max_pct}%` : "🌧️ —";

    const div = document.createElement("div");
    div.className = "wx-fc-day";
    div.innerHTML = `
      <div class="wx-fc-name">${label}</div>
      <div class="wx-fc-ico">${ico}</div>
      <div class="wx-fc-temp">${maxTemp !== "—" ? `${maxTemp}°C` : "—"}</div>
      ${minTemp !== "" ? `<div class="wx-fc-sub">/${minTemp}°</div>` : ""}
      <div class="wx-fc-wind">${wind}</div>
      <div class="wx-fc-rain">${rain}</div>
    `;
    row.appendChild(div);
  });
}

// ── Main loader ───────────────────────────────
async function loadWeatherPage(airportId, airportLabel) {
  showWxStatus("Loading weather...", "info");

  try {
    // 1. Current weather — GET /weather/{airport_id}
    const curRes = await getWeather(airportId);
    if (curRes && curRes.ok) {
      fillCurrentCard(curRes.data, airportLabel);
      fillHighlights(curRes.data);
    } else {
      showWxStatus("⚠️ Current weather unavailable — check API key in .env", "warn");
    }

    // 2. 10-day forecast — GET /weather/preview/{airport_id}  (Open-Meteo, no key needed)
    const fcRes = await previewWeather(airportId);
    if (fcRes && fcRes.ok) {
      const days = fcRes.data?.predictions || fcRes.data?.forecasts || fcRes.data?.days;
      if (Array.isArray(days)) fillForecast(days);
    }

    showWxStatus("", "");
  } catch (err) {
    showWxStatus("❌ Cannot reach server.", "error");
  }
}

// Weather page is driven by destination selection in Route page
