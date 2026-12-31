(() => {
  "use strict";
  const HOME = "https://solarion-1.github.io/launcher/";
  const PROJECT = "https://qyjbzaqneutclbkhapdo.supabase.co";
  const API = PROJECT + "/functions/v1/solarion-auth";
  const KEY = "sb_publishable_ssCc9jA95xjKq-kjcBOClQ_j1VKel8t";
  document.documentElement.style.visibility = "hidden";

  function deny() {
    try {
      const target = location.pathname + location.search + location.hash;
      if (target.startsWith("/dashboard/") || target.startsWith("/Blockbound/") || target.startsWith("/Geometry_Dash/") || target.startsWith("/dadish/") || target.startsWith("/btd5/")) {
        localStorage.setItem("solarion-return-to", target);
      }
    } catch (_) {}
    location.replace(HOME);
  }

  async function run() {
    try {
      let session = JSON.parse(localStorage.getItem("solarion-auth-session") || "null");
      const deviceKey = localStorage.getItem("solarion-device-key");
      if (!session || !session.refresh_token || !deviceKey) return deny();

      if (!session.expires_at || session.expires_at * 1000 < Date.now() + 60000) {
        const refreshed = await fetch(PROJECT + "/auth/v1/token?grant_type=refresh_token", {
          method: "POST",
          headers: { "Content-Type": "application/json", "apikey": KEY },
          body: JSON.stringify({ refresh_token: session.refresh_token })
        });
        if (!refreshed.ok) return deny();
        session = await refreshed.json();
        if (!session.access_token || !session.refresh_token) return deny();
        localStorage.setItem("solarion-auth-session", JSON.stringify(session));
      }

      const response = await fetch(API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": KEY,
          "Authorization": "Bearer " + session.access_token
        },
        body: JSON.stringify({ action: "check_access", deviceKey })
      });
      if (!response.ok) return deny();
      const result = await response.json();
      if (!result.ok || result.allowed !== true) return deny();
      document.documentElement.style.visibility = "visible";
      window.dispatchEvent(new CustomEvent("solarion-access-verified", { detail: { role: result.role } }));
    } catch (_) {
      deny();
    }
  }

  run();
})();