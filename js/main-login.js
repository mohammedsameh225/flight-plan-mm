// ── Login Page Logic ──────────────────────────
// لو الكابتن مسجل دخول خليه يروح للرئيسية
if (localStorage.getItem("sfp_token")) {
  window.location.href = "index.html";
}

async function checkCredentials() {
  const pilotID   = document.getElementById("pilotID").value.trim();
  const accessKey = document.getElementById("accessKey").value.trim();

  if (!pilotID || !accessKey) {
    showError("Please enter both Pilot ID and Access Key.");
    return;
  }

  const btn = document.querySelector("button.login-home1");
  btn.disabled = true;
  btn.textContent = "Authenticating...";

  try {
    const result = await login(Number(pilotID), accessKey);

    if (result && result.ok) {
      saveSession(result.data.token, result.data.user);
      window.location.href = "index.html";
    } else {
      const msg = result?.data?.message || "Invalid ID or Access Key! Access Denied, Captain.";
      showError(msg);
      btn.disabled = false;
      btn.textContent = "CLEAR FOR TAKEOFF";
    }
  } catch (err) {
    showError("Cannot reach server. Is the backend running?");
    btn.disabled = false;
    btn.textContent = "CLEAR FOR TAKEOFF";
  }
}

function showError(msg) {
  let el = document.getElementById("login-error");
  if (!el) {
    el = document.createElement("p");
    el.id = "login-error";
    el.style.cssText = "color:#ff4444;margin-top:10px;font-size:13px;text-align:center;";
    document.querySelector(".contant-login").appendChild(el);
  }
  el.textContent = msg;
}

// Allow Enter key to submit
document.addEventListener("DOMContentLoaded", () => {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter") checkCredentials();
  });
});
