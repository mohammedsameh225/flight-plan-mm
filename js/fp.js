// ── Flight Plan Page — API Integration ────────

document.addEventListener("DOMContentLoaded", async () => {
  // Guard: must be logged in
  if (!isLoggedIn()) {
    window.location.href = "login.html";
    return;
  }

  showStatus("Loading data...", "info");

  await Promise.all([loadAirports(), loadAircraft()]);
  await loadMyFlights();

  showStatus("", "");
  setupFormSubmit();
  setupAirportSearch();
});

// ─── Load airports into selects ───────────────
async function loadAirports() {
  const res = await getAirports(500);
  if (!res || !res.ok) return;

  const airports = res.data;
  const depSel   = document.getElementById("departure-airport");
  const arrSel   = document.getElementById("destination-airport");
  const altSel   = document.getElementById("alternate-airport");

  [depSel, arrSel, altSel].forEach(sel => {
    if (!sel) return;
    sel.innerHTML = '<option value="">-- Select Airport --</option>';
    airports.forEach(a => {
      const opt = document.createElement("option");
      opt.value = a.id;
      opt.textContent = `${a.icao || a.iata || "???"}  —  ${a.name} (${a.city || a.country})`;
      sel.appendChild(opt);
    });
  });
}

// ─── Load aircraft into select ────────────────
async function loadAircraft() {
  const res = await getAircraftList();
  if (!res || !res.ok) return;

  const list = res.data;
  const sel  = document.getElementById("aircraft");
  if (!sel) return;

  sel.innerHTML = '<option value="">-- Select Aircraft --</option>';
  list.forEach(a => {
    const opt = document.createElement("option");
    opt.value = a.id;
    opt.textContent = `${a.aircraft_name}  (${a.cruise_speed_tas_kts} kts)`;
    sel.appendChild(opt);
  });

  // When aircraft changes, auto-fill cruise speed
  sel.addEventListener("change", async () => {
    const id = sel.value;
    if (!id) return;
    const det = await getAircraftDetails(id);
    if (det && det.ok) {
      const spd = document.querySelector(".left-value-select");
      if (spd) spd.value = det.data.cruise_speed_tas_kts || "";
    }
  });
}

// ─── Load my existing flights ─────────────────
async function loadMyFlights() {
  const res = await getFlights();
  if (!res || !res.ok) return;

  const flights = res.data;
  const container = document.getElementById("my-flights-list");
  if (!container) return;

  if (flights.length === 0) {
    container.innerHTML = "<p style='color:#aaa;font-size:13px;'>No flight plans yet.</p>";
    return;
  }

  container.innerHTML = "";
  flights.slice(0, 5).forEach(f => {
    const div = document.createElement("div");
    div.className = "summary-row";
    div.style.cursor = "pointer";
    div.innerHTML = `
      <strong>${f.flight_number || "FP-" + f.id}</strong>
      <span style="color:#00AEEF;font-size:12px;margin-left:8px;">${f.status}</span><br>
      <span style="font-size:12px;color:#aaa;">
        Dep: ${f.departure_time ? new Date(f.departure_time).toUTCString().slice(0,22) : "N/A"}
      </span>
    `;
    div.onclick = () => loadFlightIntoForm(f);
    container.appendChild(div);
  });
}

// ─── Load existing flight into form ──────────
function loadFlightIntoForm(f) {
  setSelectById("aircraft", f.aircraft_id);
  setSelectById("departure-airport", f.departure_airport_id);
  setSelectById("destination-airport", f.arrival_airport_id);
  setSelectById("alternate-airport", f.alternate_airport_id);

  const depTime = document.getElementById("departure-time");
  if (depTime && f.departure_time) {
    depTime.value = f.departure_time.slice(0, 16);
  }

  const routeInput = document.querySelector(".real-input");
  if (routeInput && f.route_summary) routeInput.value = f.route_summary;

  const notes = document.querySelector(".real-textarea");
  if (notes && f.notes) notes.value = f.notes;

  const altFt = document.getElementById("cruising-level");
  if (altFt && f.planned_altitude_ft) altFt.value = f.planned_altitude_ft;

  // Update route summary panel
  updateSummaryPanel(f);

  // Load weather for departure airport
  if (f.departure_airport_id) loadWeather(f.departure_airport_id);

  showStatus(`Loaded flight plan: ${f.flight_number || "FP-" + f.id}`, "success");
}

function setSelectById(selectId, value) {
  const sel = document.getElementById(selectId);
  if (sel && value) sel.value = value;
}

// ─── Form Submit — Create Flight Plan ─────────
function setupFormSubmit() {
  const saveBtn = document.querySelector(".save-export-btn");
  if (!saveBtn) return;

  saveBtn.addEventListener("click", async () => {
    const aircraftId  = document.getElementById("aircraft")?.value;
    const depId       = document.getElementById("departure-airport")?.value;
    const arrId       = document.getElementById("destination-airport")?.value;
    const altId       = document.getElementById("alternate-airport")?.value || null;
    const depTimeEl   = document.getElementById("departure-time");
    const depTime     = depTimeEl ? depTimeEl.value : null;
    const routeInput  = document.querySelector(".real-input");
    const notesEl     = document.querySelector(".real-textarea");
    const altFtEl     = document.getElementById("cruising-level");

    if (!aircraftId || !depId || !arrId || !depTime) {
      showStatus("Please fill: Aircraft, Departure Airport, Destination Airport, Departure Time.", "error");
      return;
    }

    const payload = {
      aircraft_id:          parseInt(aircraftId),
      departure_airport_id: parseInt(depId),
      arrival_airport_id:   parseInt(arrId),
      alternate_airport_id: altId ? parseInt(altId) : null,
      departure_time:       new Date(depTime).toISOString(),
      route_summary:        routeInput?.value || "",
      notes:                notesEl?.value || "",
      planned_altitude_ft:  altFtEl?.value ? parseInt(altFtEl.value) : null,
      status:               "draft",
    };

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";
    showStatus("Creating flight plan...", "info");

    const res = await createFlight(payload);

    saveBtn.disabled = false;
    saveBtn.textContent = "Save & Export Flight Plan";

    if (res && res.ok) {
      showStatus(`✅ Flight Plan created! ID: ${res.data.flight.id}`, "success");
      await loadMyFlights();
      // Load weather for departure
      loadWeather(parseInt(depId));
    } else {
      showStatus(`❌ ${res?.data?.message || "Failed to create flight plan."}`, "error");
    }
  });
}

// ─── Airport live search (optional) ──────────
function setupAirportSearch() {
  ["departure-airport", "destination-airport"].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    sel.addEventListener("change", async () => {
      const airportId = parseInt(sel.value);
      if (!airportId) return;

      if (id === "departure-airport") {
        loadWeather(airportId);
      }

      if (id === "destination-airport") {
        // Extract ICAO from option text: "HECA  —  Cairo International..."
        const optText = sel.options[sel.selectedIndex]?.textContent || "";
        const icao = optText.trim().split(/\s/)[0];
        if (icao && icao.length === 4) {
          await loadAirportInfo(icao);
        }
      }
    });
  });
}

// ─── Load Airport Info (Runways + Frequencies) ─
async function loadAirportInfo(icao) {
  const panel = document.getElementById("airport-info-panel");
  if (panel) panel.style.display = "block";

  const res = await getAirportInfo(icao);
  if (!res || !res.ok) return;
  const d = res.data;

  const headerName = document.getElementById("airport-info-name");
  if (headerName) headerName.textContent = d.name || icao;

  setText("ai-icao",      d.icao || "—");
  setText("ai-name",      d.name || "—");
  setText("ai-location",  [d.city, d.country].filter(Boolean).join(", ") || "—");
  setText("ai-elevation", d.altitude_ft != null ? `${d.altitude_ft} ft` : "—");
  setText("ai-timezone",  d.timezone || "—");

  const rwyContainer = document.getElementById("ai-runways");
  if (rwyContainer) {
    if (d.runways && d.runways.length) {
      rwyContainer.innerHTML = d.runways.map(r => `
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
          <span style="color:#00AEEF;font-weight:700;font-size:11px;">RWY</span>
          <span>${r.le_ident || "?"}/${r.he_ident || "?"}</span>
          ${r.length_ft ? `<span style="color:#888;">${r.length_ft} ft</span>` : ""}
        </div>
      `).join("");
    } else {
      rwyContainer.innerHTML = "<span style='color:#666;'>No runway data</span>";
    }
  }

  setText("ai-atis",     d.atis_mhz     ? `${d.atis_mhz} MHz`     : "—");
  setText("ai-ground",   d.ground_mhz   ? `${d.ground_mhz} MHz`   : "—");
  setText("ai-tower",    d.tower_mhz    ? `${d.tower_mhz} MHz`    : "—");
  setText("ai-approach", d.approach_mhz ? `${d.approach_mhz} MHz` : "—");
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ─── Load weather and fill panel ─────────────
async function loadWeather(airportId) {
  const res = await getWeather(airportId);
  if (!res || !res.ok) return;

  // Backend returns flat object — no nested current/location
  const w = res.data?.current || res.data;

  fillWeatherPanel(w);
}

function fillWeatherPanel(w) {
  const rows = document.querySelectorAll(".bullet-summary li");
  if (!rows.length || !w) return;

  // Backend field names: wind_speed_kmh, wind_direction_deg, humidity_pct,
  //                      visibility_km, temperature_c, weather_condition,
  //                      pressure_hpa, risk_level
  const wind    = w.wind_speed_kmh     != null ? `${w.wind_speed_kmh} km/h`  : (w.wind_kph != null ? `${w.wind_kph} km/h` : "—");
  const windDir = w.wind_direction_deg != null ? `${w.wind_direction_deg}°`  : (w.wind_dir || w.wind_direction || "—");
  const hum     = w.humidity_pct       != null ? `${w.humidity_pct}%`        : (w.humidity != null ? `${w.humidity}%` : "—");
  const vis     = w.visibility_km      != null ? `${w.visibility_km} km`     : (w.vis_km != null ? `${w.vis_km} km` : "—");
  const temp    = w.temperature_c      != null ? `${w.temperature_c}°C`      : (w.temp_c != null ? `${w.temp_c}°C` : "—");
  const cond    = w.weather_condition  || w.condition?.text || w.description || "—";
  const press   = w.pressure_hpa       != null ? `${w.pressure_hpa} hPa`     : (w.pressure_mb != null ? `${w.pressure_mb} hPa` : "—");

  const values = [wind, windDir, hum, vis, temp, cond, press];
  rows.forEach((li, i) => {
    const strong = li.querySelector("strong");
    if (strong && values[i] !== undefined) {
      strong.nextSibling
        ? (strong.nextSibling.textContent = " " + values[i])
        : (li.appendChild(document.createTextNode(" " + values[i])));
    }
  });
}

function updateSummaryPanel(f) {
  const rows = document.querySelectorAll(".summary-row");
  rows.forEach(row => {
    const label = row.querySelector("span:first-child");
    const val   = row.querySelector("strong");
    if (!label || !val) return;
    const txt = label.textContent.trim().toLowerCase();
    if (txt.includes("cruising"))  val.textContent = f.planned_altitude_ft ? `FL${Math.round(f.planned_altitude_ft/100)}` : "—";
    if (txt.includes("fuel"))      val.textContent = f.estimated_fuel_kg   ? `${f.estimated_fuel_kg} kg` : "—";
    if (txt.includes("route"))     val.textContent = f.route_summary || "—";
  });
}

// ─── Status bar ───────────────────────────────
function showStatus(msg, type) {
  let bar = document.getElementById("api-status-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "api-status-bar";
    bar.style.cssText = `
      position:fixed;bottom:20px;right:20px;padding:10px 18px;border-radius:8px;
      font-size:13px;font-weight:600;z-index:9999;transition:opacity .3s;
      max-width:340px;box-shadow:0 2px 12px rgba(0,0,0,.3);
    `;
    document.body.appendChild(bar);
  }
  if (!msg) { bar.style.opacity = "0"; return; }
  const colors = { info:"#1a3a5c", success:"#0a5c2e", error:"#5c1a1a" };
  const borders = { info:"#00AEEF", success:"#00cc66", error:"#ff4444" };
  bar.style.background   = colors[type]  || "#222";
  bar.style.border       = `1px solid ${borders[type] || "#555"}`;
  bar.style.color        = "#fff";
  bar.style.opacity      = "1";
  bar.textContent        = msg;
}














// ══════════════════════════════════════════════════════════════════════
// ─── استقبال البيانات تلقائياً من صفحة الـ Route وتوزيعها في الـ HTML
// ══════════════════════════════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
  const fpDep = document.getElementById("departure-airport");
  const fpDest = document.getElementById("destination-airport");
  const fpAlt = document.getElementById("alternate-airport");
  const fpAircraft = document.getElementById("aircraft");

  if (fpDep || fpDest || fpAlt || fpAircraft) {
    // تأخير 450ms لضمان تحميل الـ Options بالكامل من الداتا بيز أولاً
    setTimeout(async () => {
      const savedDep = localStorage.getItem("fp_transfer_departure");
      const savedDest = localStorage.getItem("fp_transfer_destination");
      const savedAlt = localStorage.getItem("fp_transfer_alternate");
      const savedAircraft = localStorage.getItem("fp_transfer_aircraft");

      // جلب بيانات الحسابات اللايف (JSON الحسابات القادم من Flask)
      const rawCalculatedData = localStorage.getItem("latest_calculated_fp");

      // 1. وضع قيم الـ Selects تلقائياً
      if (savedDep && fpDep) fpDep.value = savedDep;
      if (savedDest && fpDest) fpDest.value = savedDest;
      if (savedAlt && fpAlt) fpAlt.value = savedAlt;
      
      if (savedAircraft && fpAircraft) {
        fpAircraft.value = savedAircraft;
        const spd = document.querySelector(".left-value-select");
        if (spd && typeof getAircraftDetails === "function") {
          const det = await getAircraftDetails(savedAircraft);
          if (det && det.ok) spd.value = det.data.cruise_speed_tas_kts || "";
        }
      }

      // 2. تحديث نص الـ Alert المخصص بالإيكاو الحقيقي
      if (fpDep && fpDest) {
        const depText = fpDep.options[fpDep.selectedIndex]?.textContent || "";
        const destText = fpDest.options[fpDest.selectedIndex]?.textContent || "";
        
        const depIcao = depText.trim().split(/\s/)[0] || "??";
        const destIcao = destText.trim().split(/\s/)[0] || "??";

        const alertElement = document.getElementById("fp-alert-text");
        if (alertElement) {
          alertElement.innerHTML = `Flight plan generated from optimized route (<strong>${depIcao}</strong> to <strong>${destIcao}</strong>)`;
        }
      }

      // 3. طباعة الحسابات المتقدمة والوقود والمسار (لو البيانات موجودة)
      if (rawCalculatedData) {
        const calcData = JSON.parse(rawCalculatedData);

        // أ. ملء خانة المسار عن طريق الـ ID الجديد
        const routeInput = document.getElementById("route-input");
        if (routeInput && calcData.route?.path) {
          routeInput.value = calcData.route.path.join(" ");
          console.log("✅ Route successfully filled with:", routeInput.value);
        }

        // ب. ملء خانة الوقت عن طريق الـ ID الجديد
        const timeInput = document.getElementById("eet-input");
        if (timeInput && calcData.time_breakdown?.total_formatted) {
          // إزالة الـ ":" لتتوافق مع صيغة خطة الطيران الرسمية (مثال: 0230)
          timeInput.value = calcData.time_breakdown.total_formatted.replace(":", "");
        }

        // ج. تحديث الـ Route Summary Panel (الجانب الأيمن) بالكامل
        const summaryRows = document.querySelectorAll(".right-panel .summary-list .summary-row");
        if (summaryRows.length >= 5) {
          // المسار
          const rText = summaryRows[0].querySelector("strong") || summaryRows[0];
          if (calcData.route?.path) rText.innerHTML = `<strong>Route:</strong> ${calcData.route.path.join(" ➔ ")}`;
          
          // الارتفاع الافتراضي
          const altText = summaryRows[1].querySelector("strong") || summaryRows[1];
          altText.innerHTML = `<strong>FL350</strong>`;

          // المسافة
          const distText = summaryRows[2].querySelector("strong") || summaryRows[2];
          distText.innerHTML = `<strong>${calcData.route?.distance_km || calcData.distance_km} KM</strong>`;

          // الوقت المتوقع
          const durationText = summaryRows[3].querySelector("strong") || summaryRows[3];
          durationText.innerHTML = `<strong>${calcData.time_breakdown?.total_formatted}</strong>`;

          // الوقود الإجمالي المطلوب للرحلة (Total Fuel)
          const fuelText = summaryRows[4].querySelector("strong") || summaryRows[4];
          fuelText.innerHTML = `<strong>${calcData.fuel_breakdown?.total_fuel_kg || calcData.fuel_breakdown?.trip_fuel_kg} KG</strong>`;
        }
      }

      // 4. تشغيل وظائف الطقس والمعلومات للمطارات المنقولة تلقائياً
      if (savedDep && typeof loadWeather === "function") {
        loadWeather(parseInt(savedDep));
      }
      
      if (savedDest && fpDest) {
        const optText = fpDest.options[fpDest.selectedIndex]?.textContent || "";
        const icao = optText.trim().split(/\s/)[0];
        if (icao && icao.length === 4 && typeof loadAirportInfo === "function") {
          await loadAirportInfo(icao);
        }
      }

      // 5. تنظيف الـ Cache الخاص بالنقل
      localStorage.removeItem("fp_transfer_departure");
      localStorage.removeItem("fp_transfer_destination");
      localStorage.removeItem("fp_transfer_alternate");
      localStorage.removeItem("fp_transfer_aircraft");
    }, 450);
  }
});



// ─── الكود الشامل والنهائي: تشغيل زرار Edit Route مع الـ ID الأصلي لايف ───
document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
        // 1. مسك زرار Edit Route
        const editBtn = document.getElementById("fp-edit-route-btn");
        // 2. مسك بوكس الـ Route الأصلي بتاعك (سطر 122)
        const routeInput = document.getElementById("route-input");
        // 3. مسك المكان الجديد للـ Route على اليمين (سطر 179)
        const summaryRouteRow = document.getElementById("summary-route-display");

        if (editBtn && routeInput) {
            // قفل الحقل في البداية عشان الكابتن ما يكتبش إلا لما يدوس على الزرار
            routeInput.setAttribute("readonly", true);

            // دالة تحويل الحروف لأسهم وعرضها لايف على اليمين
            const syncRouteLive = () => {
                if (!summaryRouteRow) return;
                const rawText = routeInput.value.trim();
                if (rawText === "") {
                    summaryRouteRow.innerHTML = `<strong>Route:</strong> <span>—</span>`;
                    return;
                }
                const points = rawText.split(/\s+/);
                summaryRouteRow.innerHTML = `<strong>Route:</strong> ${points.join(" ➔ ")}`;
            };

            // تشغيل الدالة مرة أولى عشان تعرض الـ Route الحالي
            syncRouteLive();

            // مراقبة حقل الإدخال: أول ما الكابتن يكتب حرف، يسمع على اليمين فورا
            routeInput.addEventListener("input", syncRouteLive);

            // مراقبة ضغطة الزرار: تفتح قفل الـ input وتقفله
            editBtn.addEventListener("click", () => {
                if (routeInput.hasAttribute("readonly")) {
                    // فتح القفل للكتابة والتعديل
                    routeInput.removeAttribute("readonly"); 
                    routeInput.focus(); // نقل المؤشر داخل البوكس تلقائياً
                    routeInput.style.border = "1px solid #00AAEF"; // إضاءة زرقاء شيك للحواف
                    
                    // تحويل نص الزرار إلى حفظ
                    editBtn.textContent = "💾 Save Route";
                } else {
                    // إعادة قفل الحقل بعد الانتهاء من التعديل
                    routeInput.setAttribute("readonly", true);
                    routeInput.style.border = ""; // إرجاع الشكل الافتراضي للحواف
                    
                    // إرجاع نص الزرار الأصلي
                    editBtn.textContent = "Edit Route";
                    console.log("✅ New Route saved successfully:", routeInput.value);
                }
            });
        }
    }, 1200); // مهلة صغيرة للتأكد من تحميل بيانات الرحلة أولاً
});









// ─── الحل النهائي والمضمون 100%: استخدام أمر طباعة المتصفح الرسمي ───
const handlePdfExport = () => {
    // تشغيل أمر الطباعة الأصلي للمتصفح
    window.print();
};

// ربط الضغطة بالزرار بمجرد تحميل الصفحة
document.addEventListener("DOMContentLoaded", () => {
    const exportBtn = document.getElementById("fp-export-pdf-btn");
    if (exportBtn) {
        exportBtn.addEventListener("click", handlePdfExport);
    }
});