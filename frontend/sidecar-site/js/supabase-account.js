/* Direct, limited Supabase account integration. No logistics permissions or demo roles. */
function mountSupabaseAccount(root) {
  const cfg = window.MAARG_CONFIG;
  let accessToken = null, verified = false, busy = false;
  root.innerHTML = `<hr><h2>Maarg account</h2>
    <p class="leg-sub">Register or sign in with your own email. Your account connects to Supabase; live shipment operations are not yet available.</p>
    <form class="stack" id="sbForm">
      <label class="field">Email<input id="sbEmail" type="email" autocomplete="email" required></label>
      <label class="field">Password<input id="sbPassword" type="password" autocomplete="current-password" minlength="6" required></label>
      <div class="actions"><button class="btn" type="submit" value="signin">Sign in</button><button class="btn soft" type="submit" value="signup">Create account</button></div>
    </form>
    <p id="sbStatus" role="status" aria-live="polite"></p>
    <button id="sbLogout" type="button" class="btn soft" style="display:none" hidden>Sign out of account</button>`;
  const form = root.querySelector("#sbForm"), status = root.querySelector("#sbStatus"), logout = root.querySelector("#sbLogout");
  const email = root.querySelector("#sbEmail"), password = root.querySelector("#sbPassword");
  async function request(path, method, body, token) {
    const headers = { apikey: cfg.SUPABASE_PUBLISHABLE_KEY, Accept: "application/json" };
    if (token) headers.Authorization = "Bearer " + token;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(cfg.SUPABASE_URL + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: controller.signal });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.msg || data?.message || data?.error_description || "Request failed (" + response.status + ")");
      return data;
    } finally { clearTimeout(timer); }
  }
  function setBusy(value) { busy = value; form.querySelectorAll("button").forEach(b => b.disabled = value); logout.disabled = value; }
  async function verify(result) {
    if (!result?.access_token) { status.textContent = "Check your inbox to confirm your email, then return here and sign in."; return; }
    const token = result.access_token;
    accessToken = token;
    const user = await request("/auth/v1/user", "GET", undefined, token);
    const uid = await request("/rest/v1/rpc/maarg_account_status", "POST", {}, token);
    if (!user?.id || uid !== user.id) throw new Error("Database account verification failed.");
    verified = true;
    status.textContent = "Signed in as " + (user.email || "your account") + ". Supabase Auth and database connection verified. Live logistics are not deployed.";
    form.style.display = "none"; logout.hidden = false; logout.style.display = "";
  }
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (busy || verified) return;
    const signup = e.submitter?.value === "signup", credentials = { email: email.value.trim(), password: password.value };
    password.value = ""; setBusy(true); status.textContent = signup ? "Creating account…" : "Signing in…";
    try {
      const result = await request(signup ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password", "POST", credentials);
      await verify(result);
    } catch (error) {
      if (accessToken) { try { await request("/auth/v1/logout?scope=local", "POST", undefined, accessToken); } catch (_) {} }
      accessToken = null; status.textContent = error.name === "AbortError" ? "Connection timed out. Try again." : error.message;
    } finally { setBusy(false); }
  });
  logout.addEventListener("click", async () => {
    if (busy) return;
    setBusy(true);
    try { if (accessToken) await request("/auth/v1/logout?scope=local", "POST", undefined, accessToken); } catch (_) {}
    accessToken = null; verified = false; form.style.display = ""; logout.hidden = true; logout.style.display = "none";
    status.textContent = "Signed out on this page."; setBusy(false);
  });
  // This limited account session is scoped to this page (no refresh token storage).
  window.addEventListener("pagehide", () => { accessToken = null; verified = false; });
  window.addEventListener("pageshow", event => { if (event.persisted) { form.style.display = ""; logout.hidden = true; logout.style.display = "none"; status.textContent = ""; } });
}
