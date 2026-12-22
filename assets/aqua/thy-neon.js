/* THIRAYUME × Neon — Google sign-in (Neon Auth) + Data API for the portfolio and /MyCourse/.
   Mirrored to ai2026/assets/aqua/ by build/sync_aqua_theme.py — edit the portfolio copy only.

   Load as a module:  <script type="module" src="assets/aqua/thy-neon.js"></script>
   Then, from any classic script:
     ThyNeon.ready.then(s => …)            // s = { enabled, user, isAdmin }
     document.addEventListener("thy-neon:change", e => e.detail)   // same shape, after sign-in/out
     ThyNeon.signIn() / ThyNeon.signOut()
     ThyNeon.db.from("lms_progress").select("*")                    // Data API; rows filtered by RLS

   Nothing secret lives here: the database URL is public by design. What a user can read is decided
   in Postgres by Row-Level Security (see MyCourse db/schema.sql). */

// Public endpoints (no credentials) from Neon Console → project → Data API / Auth.
// Empty = Neon features stay off and both sites behave exactly as before.
const DATA_API_URL = "https://ep-muddy-surf-biv000oj.apirest.c-5.ap-southeast-1.aws.neon.tech/neondb/rest/v1";
const AUTH_URL = "https://ep-muddy-surf-biv000oj.neonauth.c-5.ap-southeast-1.aws.neon.tech/neondb/auth";
const SDK = "https://esm.sh/@neon/neon-js@0.10.3";

const state = { enabled: false, user: null, isAdmin: false };
let client = null;

function emit() {
  document.dispatchEvent(new CustomEvent("thy-neon:change", { detail: { ...state } }));
}

async function refresh() {
  if (!client) return state;
  try {
    const { data } = await client.auth.getSession();
    state.user = data && data.session ? { id: data.user.id, email: data.user.email, name: data.user.name, image: data.user.image } : null;
    state.isAdmin = false;
    if (state.user) {
      const { data: adm } = await client.rpc("is_admin");
      state.isAdmin = adm === true;
    }
  } catch (err) {
    console.warn("[thy-neon] session check failed", err);
    state.user = null; state.isAdmin = false;
  }
  return state;
}

const ready = (async () => {
  if (!DATA_API_URL || !AUTH_URL) return { ...state };
  try {
    const { createClient } = await import(SDK);
    client = createClient({ auth: { url: AUTH_URL }, dataApi: { url: DATA_API_URL } });
    state.enabled = true;
    api.db = client;
    await refresh();
  } catch (err) {
    console.warn("[thy-neon] SDK failed to load; running without Neon", err);
  }
  emit();
  return { ...state };
})();

const api = {
  ready,
  db: null,
  state: () => ({ ...state }),
  async signIn() {
    if (!client) return;
    await client.auth.signIn.social({ provider: "google", callbackURL: location.href });
  },
  async signOut() {
    if (!client) return;
    try { await client.auth.signOut(); } finally { state.user = null; state.isAdmin = false; emit(); }
  },
  async refresh() { await refresh(); emit(); return { ...state }; },
};

window.ThyNeon = api;
export default api;
