// بتاعت الناف بار
window.onscroll = function() {
  const nav = document.querySelector('.navbar-head');
  if (window.scrollY > 15) {
    nav.classList.add('scrolled');
  } else {
    nav.classList.remove('scrolled');
  }
};



// بتاعت الروت 
const tabs = document.querySelectorAll("#routeTabs .route-tab");

tabs.forEach(tab => {
  tab.addEventListener("click", function () {

    tabs.forEach(t => t.classList.remove("active"));

    this.classList.add("active");

  });
});



// تبديل بين النوتام والطققس
function showTab(tab) {
  
  document.getElementById('notamsPage').style.display = 'none';
  document.getElementById('weatherPage').style.display = 'none';

  document.querySelectorAll('.ttab').forEach(t => t.classList.remove('active'));

  
  if (tab === 'notams') {
    document.getElementById('notamsPage').style.display = 'block';
    document.querySelectorAll('.ttab')[1].classList.add('active');
  } 
  else if (tab === 'weather') {
    document.getElementById('weatherPage').style.display = 'block';
    document.querySelectorAll('.ttab')[2].classList.add('active');
  }
}

showTab('weather');



// اظهار النوتام
const allNotams = document.querySelectorAll('.notam-card1');

allNotams.forEach(card => {
    card.addEventListener('click', () => {
        card.classList.toggle('active');
        
        allNotams.forEach(otherCard => {
            if (otherCard !== card) {
                otherCard.classList.remove('active');
            }
        });
    });
});



// صفحه تسجيل الدخول
document.addEventListener("DOMContentLoaded", function() {
    if (!isLoggedIn()) {
        window.location.href = "login.html";
        return;
    }
    document.getElementById("main-app").style.display = "block";
    
    // عرض اسم الكابتن لو موجود
    const user = getUser();
    if (user && user.full_name) {
        const logoutBtn = document.querySelector(".get_start");
        if (logoutBtn) {
            logoutBtn.title = `Logged in as: ${user.full_name}`;
        }
    }
});


// log out 
function logoutCaptain() {
    clearSession();
    window.location.href = "login.html";
}


// صفحه التحميل 
window.addEventListener("load", function() {
    const preloader = document.getElementById("preloader");
    
    setTimeout(() => {
        preloader.style.opacity = "0";
        preloader.style.transition = "0.5s ease";
        
        setTimeout(() => {
            preloader.style.display = "none";
        }, 500);
    }, 1500); 
});


function startStaticZulu() {
    const clockElement = document.getElementById('zulu-clock-digital');
    
    function update() {
        const now = new Date();
        const zuluTime = now.toLocaleTimeString('en-GB', { 
            timeZone: 'UTC', 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit', 
            hour12: false 
        });
        clockElement.textContent = `${zuluTime} Z`;
    }

    setInterval(update, 1000);
    update(); 
}

window.addEventListener('load', startStaticZulu);


// ══════════════════════════════════════════════
//  Route Page — Selects + Weather & Constraints
//  الـ weather بتاعت الـ DESTINATION بس
// ══════════════════════════════════════════════

const ROUTE_WX_ICONS = {
  "clear sky":"☀️","mainly clear":"🌤️","partly cloudy":"⛅",
  "overcast":"☁️","fog":"🌫️","drizzle":"🌦️","rain":"🌧️",
  "heavy rain":"⛈️","snow":"❄️","thunderstorm":"⛈️","storm":"🌩️",
  "windy":"💨","sunny":"☀️","clear":"🌙",
};

function routeGetWxIcon(cond) {
  const t = (cond || "").toLowerCase();
  for (const [k, v] of Object.entries(ROUTE_WX_ICONS)) {
    if (t.includes(k)) return v;
  }
  return "🌤️";
}

function calcWindsAloft(speedKmh, dirDeg) {
  if (speedKmh == null) return "—";
  const dirs = ["N","NE","E","SE","S","SW","W","NW"];
  const dir  = dirDeg != null ? dirs[Math.round(dirDeg / 45) % 8] : "VAR";
  let desc;
  if      (speedKmh < 15)  desc = "Calm";
  else if (speedKmh < 35)  desc = "Light";
  else if (speedKmh < 60)  desc = "Moderate";
  else if (speedKmh < 90)  desc = "Strong";
  else                      desc = "Severe";
  return `${desc} ${speedKmh} km/h from ${dir}`;
}

function calcStormZone(cond, riskLevel) {
  const t = (cond || "").toLowerCase();
  const risk = (riskLevel || "low").toLowerCase();

  if (t.includes("thunder") || t.includes("storm")) return "⛈️ Active Thunderstorms";
  if (t.includes("heavy rain"))                      return "🌧️ Heavy Precipitation";
  if (t.includes("fog") || t.includes("mist"))       return "🌫️ Low Visibility — Fog";
  if (t.includes("snow") || t.includes("ice"))       return "❄️ Icing Conditions";
  if (risk === "high")                                return "⚠️ High Risk — Avoid";
  if (risk === "medium")                              return "⚠️ Moderate Risk";
  return "✅ Clear — No Storm Zones";
}

function fillRouteWeatherCard(w) {
  if (!w) return;
  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

  const cond = w.weather_condition || "";

  setT("route-wx-icon",  routeGetWxIcon(cond));
  setT("route-wx-wind",  calcWindsAloft(w.wind_speed_kmh, w.wind_direction_deg));
  setT("route-wx-storm", calcStormZone(cond, w.risk_level));
}

async function onDestinationChange() {
  const destSel = document.getElementById("route-destination");
  const id = parseInt(destSel?.value);
  if (!id) return;

  const label = destSel.options[destSel.selectedIndex]?.text || "";
  const setT = (elId, val) => { const el = document.getElementById(elId); if (el) el.textContent = val; };
  setT("route-wx-wind",  "Loading...");
  setT("route-wx-storm", "Loading...");

  try {
    const res = await getWeather(id);
    if (res && res.ok) {
      fillRouteWeatherCard(res.data);
      if (typeof fillCurrentCard  === "function") fillCurrentCard(res.data, label);
      if (typeof fillHighlights   === "function") fillHighlights(res.data);
    } else {
      setT("route-wx-wind",  "Unavailable");
      setT("route-wx-storm", "Unavailable");
    }

    if (typeof previewWeather === "function" && typeof fillForecast === "function") {
      const fcRes = await previewWeather(id);
      if (fcRes && fcRes.ok) {
        const days = fcRes.data?.predictions || fcRes.data?.forecasts || fcRes.data?.days;
        if (Array.isArray(days)) fillForecast(days);
      }
    }

    const bar = document.getElementById("wx-status");
    if (bar) bar.style.display = "none";

  } catch (e) {
    console.warn("Destination weather error:", e);
  }
}

async function loadDefaultWeather(airport) {
  const id    = airport.id;
  const label = `${airport.icao || airport.iata || "???"} — ${airport.name}`;

  const setT = (elId, val) => { const el = document.getElementById(elId); if (el) el.textContent = val; };
  try {
    const res = await getWeather(id);
    if (res && res.ok) {
      fillRouteWeatherCard(res.data);
      if (typeof fillCurrentCard === "function") fillCurrentCard(res.data, label);
      if (typeof fillHighlights  === "function") fillHighlights(res.data);
    }
  } catch(e) { console.warn("Default weather error:", e); }

  try {
    if (typeof previewWeather === "function" && typeof fillForecast === "function") {
      const fcRes = await previewWeather(id);
      if (fcRes && fcRes.ok) {
        const days = fcRes.data?.predictions || fcRes.data?.forecasts || fcRes.data?.days;
        if (Array.isArray(days)) fillForecast(days);
      }
    }
  } catch(e) { console.warn("Default forecast error:", e); }
}

async function initRouteSelects() {
  const airRes = await getAirports(500);
  if (airRes && airRes.ok) {
    
    const allSelectIds = [
      "route-departure", 
      "route-destination", 
      "alternate-airport",
      "index-alternate-airport"
    ];

    allSelectIds.forEach(selId => {
      const sel = document.getElementById(selId);
      if (!sel) return;

      let label = "Airport";
      if (selId.includes("dep")) label = "Departure";
      else if (selId.includes("dest")) label = "Destination";
      else if (selId.includes("alternate")) label = "Alternate Airport";

      sel.innerHTML = `<option value=""> Select ${label} </option>`;
      airRes.data.forEach(a => {
        const opt = document.createElement("option");
        opt.value = a.id;
        opt.textContent = `${a.icao || a.iata || "???"} — ${a.name} (${a.city || a.country || ""})`;
        sel.appendChild(opt);
      });
    });

    const destSel = document.getElementById("route-destination");
    if (destSel) {
      destSel.addEventListener("change", onDestinationChange);
      destSel.addEventListener("change", async () => {
        const optText = destSel.options[destSel.selectedIndex]?.textContent || "";
        const icao = optText.trim().split(/[\s—-]/)[0].trim();
        if (icao && icao.length === 4) await loadSidebarAirportInfo(icao);
      });
    }

    // Default: load HECA (Cairo) weather + runway info if no destination selected
    const cairo = airRes.data.find(a => a.icao === "HECA" || a.iata === "CAI");
    const defaultAirport = cairo || airRes.data[0];
    if (defaultAirport) {
      await loadDefaultWeather(defaultAirport);
      // Load sidebar airport info (runways + frequencies) for the default airport
      const defaultIcao = defaultAirport.icao || defaultAirport.iata;
      if (defaultIcao && typeof loadSidebarAirportInfo === "function") {
        await loadSidebarAirportInfo(defaultIcao);
      }
    }
  }

  // Aircraft
  const acRes = await getAircraftList();
  if (acRes && acRes.ok) {
    const sel = document.getElementById("route-aircraft");
    if (!sel) return;
    sel.innerHTML = '<option value=""> Select Aircraft</option>';
    acRes.data.forEach(a => {
      const opt = document.createElement("option");
      opt.value = a.id;
      opt.textContent = `${a.aircraft_name} (${a.cruise_speed_tas_kts} kts)`;
      sel.appendChild(opt);
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => { if (isLoggedIn()) initRouteSelects(); }, 100);
});


// ── Sidebar Airport Info (Runways + Frequencies)
async function loadSidebarAirportInfo(icao) {
  const setT = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

  setT("sid-icao",      "...");
  setT("sid-name",      "Loading...");
  setT("sid-location",  "");
  setT("sid-elevation", "");
  setT("sid-timezone",  "");

  try {
    const res = await getAirportInfo(icao);
    if (!res || !res.ok) {
      setT("sid-name", "Not found");
      return;
    }
    const d = res.data;

    const nameEl = document.getElementById("sid-airport-name");
    if (nameEl) nameEl.textContent = d.name || icao;

    setT("sid-icao",      d.icao     || "—");
    setT("sid-name",      d.name     || "—");
    setT("sid-location",  [d.city, d.country].filter(Boolean).join(", ") || "—");
    setT("sid-elevation", d.altitude_ft != null ? `${d.altitude_ft} ft` : "—");
    setT("sid-timezone",  d.timezone  || "—");

    const rwyContainer = document.getElementById("sid-runways");
    if (rwyContainer) {
      if (d.runways && d.runways.length) {
        rwyContainer.innerHTML = d.runways.map(r =>
          `<div class="rwy-row">
            <span class="rwy-label">RWY</span>
            ${r.le_ident || "?"}/${r.he_ident || "?"}
            ${r.length_ft ? `<span style="color:#888;font-size:12px;margin-left:6px;">${r.length_ft} ft</span>` : ""}
          </div>`
        ).join("");
      } else {
        rwyContainer.innerHTML = `<div class="rwy-row" style="color:#888;">No runway data</div>`;
      }
    }

    setT("sid-atis",     d.atis_mhz     ? `${d.atis_mhz} MHz`     : "—");
    setT("sid-ground",   d.ground_mhz   ? `${d.ground_mhz} MHz`   : "—");
    setT("sid-tower",    d.tower_mhz    ? `${d.tower_mhz} MHz`    : "—");
    setT("sid-approach", d.approach_mhz ? `${d.approach_mhz} MHz` : "—");

    const user = getUser();
    const pilotEl = document.getElementById("sid-pilot-name");
    if (pilotEl && user?.full_name) pilotEl.textContent = user.full_name;

  } catch (e) {
    console.warn("Airport info error:", e);
    setT("sid-name", "Error loading");
  }
}


// ─── حفظ بيانات المطارات والطيارة عند الانتقال لصفحة الـ Flight Plan
document.addEventListener("DOMContentLoaded", () => {
  const generateBtn = document.getElementById("generate-fp-btn");
  if (generateBtn) {
    generateBtn.addEventListener("click", () => {
      const routeDep = document.getElementById("route-departure")?.value;
      const routeDest = document.getElementById("route-destination")?.value;
      const routeAlt = document.getElementById("alternate-airport")?.value; 
      const routeAircraft = document.getElementById("route-aircraft")?.value;

      localStorage.setItem("fp_transfer_departure", routeDep || "");
      localStorage.setItem("fp_transfer_destination", routeDest || "");
      localStorage.setItem("fp_transfer_alternate", routeAlt || "");
      localStorage.setItem("fp_transfer_aircraft", routeAircraft || "");
    });
  }
});








// ══════════════════════════════════════════════
//  ربط الفرونت إند بالباك إند لحساب مسار الرحلة والوقود
// ══════════════════════════════════════════════

// دالة لجلب الـ Token (تأكد أنها متوافقة مع نظام الـ Auth عندك)
function getAuthToken() {
    // لو بتخزن التوكن في الـ localStorage أو عبر دالة جاهزة
    return localStorage.getItem("token") || (typeof getToken === "function" ? getToken() : "");
}

// الدالة الأساسية اللي بتكلم الباك إند
async function calculateLiveFlightPlan() {
    const depId = document.getElementById("route-departure")?.value;
    const destId = document.getElementById("route-destination")?.value;
    const aircraftId = document.getElementById("route-aircraft")?.value;

    // مش هنبعت الطلب إلا لو الـ 3 حقول الأساسية ماليانين
    if (!depId || !destId || !aircraftId) return;

    // تحديث الواجهة لحين تحميل البيانات
    updateRouteUIWithLoading();

    try {
        const token = getAuthToken();
        
        // إرسال الطلب لـ Endpoint الباك إند
        const response = await fetch('http://127.0.0.1:5000/calc/plan', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` // تمرير التوكن للحماية
            },
            body: JSON.stringify({
                departure_airport_id: parseInt(depId),
                arrival_airport_id: parseInt(destId),
                aircraft_id: parseInt(aircraftId),
                planned_altitude_ft: 35000 // قيمة افتراضية أو يمكنك ربطها بحقل لو وجد
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to calculate flight plan');
        }

        const data = await response.json();
        
        // تحديث مربعات العرض بالبيانات الحقيقية القادمة من Flask
        updateRouteUIWithData(data);

    } catch (error) {
        console.error('Error in calculating flight plan:', error);
        alert('حدث خطأ أثناء حساب بيانات الرحلة: ' + error.message);
    }
}

// دالة لتحديث الواجهة لعرض كلمة "Loading..." أثناء الحساب
function updateRouteUIWithLoading() {
    const summaryRows = document.querySelectorAll(".summary-body .summary-row strong");
    summaryRows.forEach(row => row.textContent = "Calculating...");
    
    const statValues = document.querySelectorAll(".bottom-grid .stat-value");
    if(statValues.length >= 2) {
        statValues[0].textContent = "...";
        statValues[1].textContent = "...";
    }
}

// الدالة المسؤولة عن توزيع البيانات في الـ HTML وتحديث الكروت
function updateRouteUIWithData(data) {
    // 1. تحديث الـ Route Summary Card (المستطيل اللي على اليمين)
   // 1. تحديث الـ Route Summary Card (المستطيل اللي على اليمين)
    const summaryCard = document.querySelector(".summary-body");
    if (summaryCard) {
        const rows = summaryCard.querySelectorAll(".summary-row");
        // المسار (Path)
        if (rows[0]) rows[0].innerHTML = `<strong>Route:</strong> ${data.route.path.join(" ➔ ")}`;
        // المسافة
        if (rows[1]) rows[1].innerHTML = `<span>Distance:</span> <strong>${data.route.distance_km} KM</strong>`;
        // الوقت المتوقع
        if (rows[2]) rows[2].innerHTML = `<span>Estimated Time:</span> <strong>${data.time_breakdown.total_formatted}</strong>`;
        // حرق الوقود الإجمالي
        if (rows[3]) rows[3].innerHTML = `<span>Fuel Burn:</span> <strong>${data.fuel_breakdown.trip_fuel_kg} KG</strong>`;
    }

    // تحديث خانة الـ Cruising Level ديناميكياً بناءً على الـ planned_altitude_ft
    const altitudeSummaryEl = document.getElementById("route-summary-altitude") || document.querySelector(".summary-body div:nth-child(2)");
    if (altitudeSummaryEl && data) {
        const altFeet = data.meta?.planned_altitude_ft || data.planned_altitude_ft || 35000;
        const flightLevel = `FL${Math.round(altFeet / 100)}`;
        altitudeSummaryEl.innerHTML = `Cruising Level: <strong>${flightLevel}</strong>`;
    }

    // 2. تحديث الـ Stats Cards في الأسفل (الوقود والوقت والريسك)
    const statValues = document.querySelectorAll(".bottom-grid .stat-value");
    if (statValues.length >= 2) {
        // أ. الـ Total Fuel المطلوبة للرحلة كاملة شاملة الاحتياطي والتاكسي (الكارت الأول)
        statValues[0].textContent = `${data.fuel_breakdown.total_fuel_kg} KG`;
        
        // ب. الوقت بصيغة HH:MM (الكارت الثاني)
        statValues[1].textContent = data.time_breakdown.total_formatted;
    }
    
    // ج. تحديث كارت الـ Risk Assessment (الكارت الثالث اللي في الصورة) ديناميكياً لايف
    if (statValues.length >= 3) {
        // قراءة الـ risk_level الحقيقي القادم من الـ API بتاعك (low, medium, high)
        const risk = data.risk_level || (data.route && data.route.risk_level) || (data.weather && data.weather.risk_level) || "low";
        
        // عرض الكلمة بحروف كبيرة وإضافة علامة الصح
        statValues[2].textContent = risk.toUpperCase() + " RISK ✔";

        // تنظيف التلوين القديم وتحديثه تلقائياً بحسب خطورة الطقس
        statValues[2].style.color = ""; 
        if (risk.toLowerCase().includes("high") || risk.toLowerCase().includes("عالي") || risk.toLowerCase().includes("خطر")) {
            statValues[2].style.color = "#ff4d4d"; // أحمر لو خطر عالي
        } else if (risk.toLowerCase().includes("medium") || risk.toLowerCase().includes("متوسط")) {
            statValues[2].style.color = "#ffaa00"; // برتقالي لو متوسط
        } else {
            statValues[2].style.color = "#00e676"; // أخضر للأمان (low)
        }
    }
    
    // تخزين الـ JSON الكامل في الـ LocalStorage للاستخدام في صفحة الـ Flight Plan
    localStorage.setItem("latest_calculated_fp", JSON.stringify(data));
}

// ─── ربط الدالة بـ الـ Event Listeners للـ Selects
document.addEventListener("DOMContentLoaded", () => {
    // هننتظر ثانية عشان نضمن إن القوائم اتملت من الـ الدالة الأصلية بتاعتك
    setTimeout(() => {
        const depSel = document.getElementById("route-departure");
        const destSel = document.getElementById("route-destination");
        const acSel = document.getElementById("route-aircraft");

        // تشغيل الحساب التلقائي بمجرد تغيير أي اختيار
        depSel?.addEventListener("change", calculateLiveFlightPlan);
        destSel?.addEventListener("change", calculateLiveFlightPlan);
        acSel?.addEventListener("change", calculateLiveFlightPlan);
    }, 500);
});




const summaryCard = document.querySelector(".summary-body");