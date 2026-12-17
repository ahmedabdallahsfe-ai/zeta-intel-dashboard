/**
 * ZETA ENTERPRISE PLATFORM — auth.js
 * =====================================================================
 * PLATFORM ASSET. Exposes window.AUTH.
 *
 * Single app-wide authentication gate (2026-07-29). Previously only the
 * Market Intelligence (IQVIA) workspace required sign-in -- Coverage,
 * Zeta Organogram (SFE), Sales Performance, and the Executive Command
 * Center were all reachable with no login at all. This module lifts
 * that gate to the app shell itself (dashboard.html's boot sequence in
 * app.js) so every workspace requires authentication, and the Market
 * Intelligence workspace no longer needs -- or shows -- its own
 * separate login form (see the IQVIA_APP_STRUCTURE edit in js/iqvia.js
 * that removes the old <div id="iqvia-zeta-login"> login card).
 *
 * This was already the flagged direction, not a new idea: iqvia.js's
 * getBusinessSummary() has carried a comment since the Executive
 * Command Center build calling single-workspace auth "Authentication
 * hardening (Phase 7) is a separate, future concern" -- this file is
 * that phase.
 *
 * SOURCE OF TRUTH FOR CREDENTIALS: Zeta_Dashboard_User_Config.xlsx's
 * "Users" sheet, processed by refresh_iqvia.py into salted SHA256
 * password hashes embedded in cache/iqvia.data.js's IQVIA_CACHE.users.
 * Session: no backend, so there is no signed/opaque token -- this is a
 * client-side gate backed by localStorage's 'zeta_session' key
 * ({email, name, role, expires}, 8h TTL), the exact mechanism the
 * IQVIA workspace already used pre-2026-07-29 for its own
 * getBusinessSummary() auth check. getValidSessionUser()'s rule is
 * UNCHANGED here -- only relocated so every module (not just IQVIA)
 * can reach it without depending on iqvia.js.
 *
 * HONEST LIMITATION (flag to any reviewer, not hidden): every
 * cache/*.data.js file is a static <script> embedded directly in
 * dashboard.html and downloads to the browser in full before this
 * gate ever runs (offline-first architecture, no backend -- see
 * project instructions). This login screen is a real, useful access
 * control for normal internal use, but it is NOT a substitute for
 * server-side authorization: a technically sophisticated user with
 * browser devtools can still read the underlying cached data before,
 * or without, signing in. If this platform is ever exposed to an
 * untrusted audience (today it is an internal GitHub Pages deployment,
 * not public-facing in the adversarial sense), that gap needs a real
 * backend, not a client-side gate.
 * =====================================================================
 */
(function (global) {
  "use strict";

  var SALT = "ZETA2026INTEL";
  var SESSION_KEY = "zeta_session";
  var ACT_AS_KEY = "zeta_act_as";
  var SESSION_TTL_MS = 8 * 3600 * 1000;

  // 2026-10-12 PERF FIX (dashboard stuck on "Loading dashboard..."): users() rebuilds the
  // merged user map and getValidSessionUser() re-reads localStorage/sessionStorage on EVERY
  // call. isLineAllowed()/isBuAllowed() call them once per row (893k sales rows), so the
  // first render took minutes. Both results are now memoised for the current task only
  // (cleared by a setTimeout(0) and immediately by login/actAs/stopActAs/logout), so the
  // logic and the answers are unchanged -- only repeated identical work is skipped.
  var _authMemo = { users: null, vsu: undefined, armed: false };
  function resetAuthMemo() { _authMemo.users = null; _authMemo.vsu = undefined; }
  function armAuthMemo() {
    if (_authMemo.armed) return;
    _authMemo.armed = true;
    setTimeout(function () { _authMemo.armed = false; resetAuthMemo(); }, 0);
  }

  function users() {
    if (_authMemo.users) return _authMemo.users;
    var u1 = (global.IQVIA_CACHE && global.IQVIA_CACHE.users) || {};
    var u2 = global.AUTH_USERS || {};
    var out = {};
    for (var k2 in u2) {
      if (u2.hasOwnProperty(k2)) {
        var rec2 = u2[k2];
        out[k2] = Object.assign({ email: k2 }, rec2);
      }
    }
    for (var k1 in u1) {
      if (u1.hasOwnProperty(k1)) {
        var rec1 = u1[k1];
        out[k1] = Object.assign({ email: k1 }, rec1);
      }
    }
    _authMemo.users = out; armAuthMemo();
    return out;
  }

  async function sha256(str) {
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }

  /**
   * Returns the REAL authenticated session user from localStorage
   * (the actual account that signed in with credentials).
   */
  function getRealSessionUser() {
    try {
      var s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      if (s && s.expires > Date.now()) {
        var u = users()[s.email];
        if (u) return u;
      }
    } catch (e) {}
    return null;
  }

  /**
   * SFE ACT-AS ENTITLEMENT:
   * Only SFE Manager (or Admin) accounts are permitted to "Act As"
   * other titles/users to inspect and verify their dashboards.
   */
  function canActAs() {
    var real = getRealSessionUser();
    if (!real) return false;
    var r = String(real.role || "").trim();
    return r === "SFE Manager" || r === "Admin" || r.toLowerCase().indexOf("sfe") >= 0;
  }

  /**
   * Whether an Act-As impersonation session is currently active.
   */
  function isActingAs() {
    if (!canActAs()) return false;
    try {
      var targetEmail = sessionStorage.getItem(ACT_AS_KEY);
      if (targetEmail) {
        var targetUser = users()[targetEmail.trim().toLowerCase()];
        return !!targetUser;
      }
    } catch (e) {}
    return false;
  }

  /**
   * Returns the user object currently being acted as, if active.
   */
  function getActAsUser() {
    if (!canActAs()) return null;
    try {
      var targetEmail = sessionStorage.getItem(ACT_AS_KEY);
      if (targetEmail) {
        var targetUser = users()[targetEmail.trim().toLowerCase()];
        if (targetUser) return targetUser;
      }
    } catch (e) {}
    return null;
  }

  /**
   * Switch perspective to act as a target user (by email).
   */
  function actAs(email) {
    if (!canActAs()) return false;
    email = String(email || "").trim().toLowerCase();
    var targetUser = users()[email];
    if (!targetUser) return false;
    try {
      sessionStorage.setItem(ACT_AS_KEY, email);
      sessionStorage.removeItem(ACTIVE_SCENARIO_KEY);
    } catch (e) {
      return false;
    }
    resetAuthMemo();
    return true;
  }

  /**
   * Stop acting as another user and revert back to SFE Manager view.
   */
  function stopActAs() {
    try {
      sessionStorage.removeItem(ACT_AS_KEY);
      sessionStorage.removeItem(ACTIVE_SCENARIO_KEY);
    } catch (e) {}
    resetAuthMemo();
    return true;
  }

  /**
   * Pure session check -- no DOM access, no side effects. The single
   * authentication rule for the whole platform: a valid, unexpired
   * zeta_session pointing at a known user.
   *
   * If the authenticated session belongs to an SFE Manager and an
   * "Act As" selection is active, this returns the acted-as user,
   * causing the entire dashboard (scopes, tabs, filters, scenarios)
   * to transparently render that user's view.
   */
  function getValidSessionUser() {
    if (_authMemo.vsu !== undefined) return _authMemo.vsu;
    var v = computeValidSessionUser();
    _authMemo.vsu = v; armAuthMemo();
    return v;
  }
  function computeValidSessionUser() {
    var real = getRealSessionUser();
    if (!real) return null;
    if (canActAs()) {
      var act = getActAsUser();
      if (act) return act;
    }
    return real;
  }

  /**
   * Attempt sign-in. Never throws -- always resolves to
   * { ok:true, user } or { ok:false, error }.
   */
  async function login(email, pwd) {
    email = String(email || "").trim().toLowerCase();
    pwd = String(pwd || "");
    if (!email || !pwd) return { ok: false, error: "Please enter email and password." };
    try {
      var hash = await sha256(email + ":" + pwd + ":" + SALT);
      var user = users()[email];
      if (!user || (user.hash !== hash && user.altHash !== hash)) return { ok: false, error: "Invalid email or password." };
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        email: email,
        name: user.name,
        role: user.role,
        expires: Date.now() + SESSION_TTL_MS
      }));
      resetAuthMemo();
      return { ok: true, user: user };
    } catch (e) {
      return { ok: false, error: "Login error. Try again." };
    }
  }

  function logout() {
    resetAuthMemo();
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(ACTIVE_SCENARIO_KEY);
      sessionStorage.removeItem(ACT_AS_KEY);
      sessionStorage.removeItem("zeta_active_tab");
    } catch (e) {}
    location.reload();
  }

  /**
   * TARGET SCENARIO ENTITLEMENT (2026-08-04)
   * -----------------------------------------------------------------
   * Confirmed by Ahmed (TARGET_SCENARIO_DEPENDENCY_ANALYSIS.md §10):
   * executives/managers default to Official Target and may switch to
   * Working Target to compare; Line Managers are locked to Working
   * Target and must never see Official. Any role not explicitly listed
   * here -- including any future role added to
   * Zeta_Dashboard_User_Config.xlsx's Users sheet before this table is
   * updated for it -- falls back to the safest behavior: Official
   * Target, no toggle. This table never silently grants Working-Target
   * visibility to a role it doesn't recognize.
   *
   * GIT/CLUSTER LINE MANAGER EXCEPTION (2026-08-12, Ahmed): the
   * "Line Managers never see Official" rule above is now scoped, not
   * blanket. Line Managers whose Allowed BU is GIT or Cluster get the
   * same Official/Working toggle as BU Manager and above. Every other
   * Line Manager (DIAB, CHC, ...) stays locked to Working exactly as
   * before -- see SCENARIO_TOGGLE_LINE_MANAGER_BUS and
   * getScenarioConfig() below, which checks user.bu BEFORE falling
   * through to this role table, so the exception can't accidentally
   * widen to other roles or other BUs.
   *
   * IMPORTANT: this module only holds the user's CURRENT UI SELECTION
   * (what they clicked in the scenario selector). It is never read
   * directly by any target-aggregation function -- js/sales.js and
   * js/executive.js read getActiveScenario() ONCE at the top of a
   * render/card-build pass and pass the result down as an explicit
   * `scenario` parameter through the whole call chain, per Ahmed's
   * explicit requirement that scenario resolution stay deterministic
   * and free of ambient/global reads inside the semantic layer itself
   * (so the existing per-argument memoization cache in js/sales.js
   * stays correct -- see that file's heavyFns wrapper).
   */
  var SCENARIO_ROLE_CONFIG = {
    "CEO":                  { canToggleScenario: true,  defaultScenario: "official" },
    "VP":                   { canToggleScenario: true,  defaultScenario: "official" },
    "Commercial Director":  { canToggleScenario: true,  defaultScenario: "official" },
    "BEX":                  { canToggleScenario: true,  defaultScenario: "official" },
    "SFE Manager":          { canToggleScenario: true,  defaultScenario: "official" },
    "Admin":                { canToggleScenario: true,  defaultScenario: "official" },
    "BU Manager":           { canToggleScenario: true,  defaultScenario: "official" },
    "Group Brand Manager":  { canToggleScenario: true,  defaultScenario: "official" },
    "Commercial Manager":   { canToggleScenario: true,  defaultScenario: "official" },
    "Line Manager":         { canToggleScenario: false, defaultScenario: "working" },
    "Brand Manager":        { canToggleScenario: false, defaultScenario: "working" },
    // Not explicitly covered by Ahmed's 2026-08-04 decision list (which
    // named CEO/VP/Commercial Director/BEX/SFE Manager/Admin/BU
    // Manager/Line Manager) but IS a real, currently-active role in the
    // live user roster -- given the safest fallback (Official, no
    // toggle, identical to pre-feature behavior) rather than left
    // undefined. Flag to Ahmed for explicit confirmation.
    "Marketing Consultant": { canToggleScenario: false, defaultScenario: "official" }
  };
  var SCENARIO_ROLE_FALLBACK = { canToggleScenario: false, defaultScenario: "official" };

  // GIT/Cluster Line Manager override (2026-08-12) -- see the doc
  // comment above. Matched against user.bu (the Allowed BU column from
  // Zeta_Dashboard_User_Config.xlsx, e.g. ["GIT"] or ["Cluster"]), not
  // user.lines, so it covers a GIT/Cluster Line Manager regardless of
  // which single line they're restricted to.
  var SCENARIO_TOGGLE_LINE_MANAGER_BUS = ["GIT", "Cluster"];

  // -------------------------------------------------------------------
  // ALL-BUSINESS-UNITS VIEW (2026-08-04, Ahmed)
  // -------------------------------------------------------------------
  // The Executive Command Center's BU filter gains an "All Business
  // Units" option showing whole-company performance. Ahmed scoped its
  // visibility explicitly: "visible for ceo, vp, bex, admin and sfe
  // manager only". Every other role -- including BU Manager and Line
  // Manager, who legitimately use this page -- continues to see only the
  // individual BUs they are entitled to.
  //
  // Gated on TWO conditions, not one: the role must be listed here AND
  // the user must be unrestricted in scope. A BU- or line-restricted
  // account could otherwise use a permitted role to see company-wide
  // totals that include BUs their own scope excludes, which would defeat
  // the platform's access model.
  var ALL_BU_ROLES = ["CEO", "VP", "BEX", "Admin", "SFE Manager", "Commercial Manager"];

  // -------------------------------------------------------------------
  // TOTAL MARKET INTELLIGENCE ACCESS (2026-08-06, expanded 2026-08-16)
  // -------------------------------------------------------------------
  // "make it exclusive to ceo admin vp sfe bex" + 2026-08-16: "let rx and
  // Total Market Intelligence appear to Marketing Consultant".
  var MARKET_INTEL_ROLES = ["CEO", "VP", "BEX", "Admin", "SFE Manager", "Marketing Consultant", "Group Brand Manager", "BU Manager", "Commercial Manager", "Commercial Director", "Line Manager", "Brand Manager"];

  function canViewMarketIntel() {
    var u = getValidSessionUser();
    if (!u) return false;
    return MARKET_INTEL_ROLES.indexOf(u.role) >= 0;
  }

  function canViewMarketNews() {
    var u = getValidSessionUser();
    if (!u) return false;
    if (isListIntelOnly()) return false;
    return true;
  }

  // -------------------------------------------------------------------
  // COMMERCIAL MANAGER TAB & METRIC RESTRICTIONS (2026-09-14)
  // -------------------------------------------------------------------
  // Commercial Manager (yasser.salem@zeta-pharma.com): access to Executive
  // Command Center (without Operational Coverage / Right Frequency), Sales
  // Performance, To-Market vs In-Market, and Market Intelligence ONLY.
  function canViewCoverage() {
    var u = getValidSessionUser();
    if (!u) return false;
    if (isListIntelOnly()) return false;
    return u.role !== "Commercial Manager";
  }

  function canViewSfe() {
    var u = getValidSessionUser();
    if (!u) return false;
    if (isListIntelOnly()) return false;
    return u.role !== "Commercial Manager";
  }

  function canViewCoverageAndRightFreq() {
    var u = getValidSessionUser();
    if (!u) return false;
    if (isListIntelOnly()) return false;
    return u.role !== "Commercial Manager";
  }

  function canViewIqvia() {
    var u = getValidSessionUser();
    if (!u) return false;
    if (isListIntelOnly()) return false;
    return u.role !== "Commercial Manager";
  }

  // -------------------------------------------------------------------
  // REGULATORY & EGYPT REGISTRATION ACCESS (2026-09-11)
  // -------------------------------------------------------------------
  // "Regulatory & Egypt Registration remove it from bu nsm users"
  // Excluded for BU Manager and NSM (Line Manager) users per explicit directive.
  // Gated to CEO, VP, BEX, Admin, SFE Manager, Commercial Director, Marketing Consultant.
  var REGULATORY_ROLES = ["CEO", "VP", "BEX", "Admin", "SFE Manager", "Commercial Director", "Marketing Consultant", "Group Brand Manager"];

  function canViewRegulatory() {
    var u = getValidSessionUser();
    if (!u) return false;
    return REGULATORY_ROLES.indexOf(u.role) >= 0;
  }

  // -------------------------------------------------------------------
  // IMS RX MARKET INTELLIGENCE ACCESS (2026-08-16)
  // -------------------------------------------------------------------
  // "show IMS Rx for only sfe vp ceo admin and bex" + 2026-08-16: "let rx and
  // Total Market Intelligence appear to Marketing Consultant".
  // Gated to CEO, VP, BEX, Admin, SFE Manager, Marketing Consultant, and BU Manager.
  var IMS_RX_ROLES = ["CEO", "VP", "BEX", "Admin", "SFE Manager", "Marketing Consultant", "BU Manager", "Group Brand Manager", "Line Manager", "Brand Manager"];

  function canViewImsRx() {
    var u = getValidSessionUser();
    if (!u) return false;
    return IMS_RX_ROLES.indexOf(u.role) >= 0;
  }

  // -------------------------------------------------------------------
  // ZETA SPRINT 2026 ACCESS (2026-08-20, Ahmed)
  // -------------------------------------------------------------------
  // "push updates to github zeta sprint should show to bu bex vp sfe admin ceo"
  // Gated to CEO, VP, BEX, Admin, SFE Manager, and BU Manager.
  var SPRINT_ROLES = ["CEO", "VP", "BEX", "Admin", "SFE Manager", "BU Manager"];

  function canViewSprint() {
    var u = getValidSessionUser();
    if (!u) return false;
    return SPRINT_ROLES.indexOf(u.role) >= 0;
  }

  // -------------------------------------------------------------------
  // BU BUSINESS REVIEW (2026-09-26, Ahmed: "my challenge notes") -- YTD BU/line
  // review with IQVIA brand/competitor comments and questions for BU heads.
  // SFE Manager only (js/bu-review.js re-checks in init()).
  // -------------------------------------------------------------------
  var BU_REVIEW_ROLES = ["SFE Manager", "SFE", "sfe"];

  function canViewBuReview() {
    var u = getValidSessionUser();
    if (!u) return false;
    return BU_REVIEW_ROLES.indexOf(u.role) >= 0 || (u.role && String(u.role).toLowerCase().indexOf("sfe") >= 0);
  }

  // -------------------------------------------------------------------
  // LOCAL-ONLY & TIMEBEING PUBLISHED PAGES (2026-10-08, updated 2026-10-10)
  // Rep 360° Scorecard remains local-only (shown on local PC runs only).
  // Territory Market Insights is enabled for BEX and SFE roles.
  // -------------------------------------------------------------------
  var LOCAL_PAGE_ROLES = ["SFE Manager", "SFE", "sfe", "Admin"];

  // GIT-S FOCUS PHARMACIES (2026-11-05, Ahmed): Sales Performance sub-tab.
  // SFE / senior roles see every GIT-S pharmacy; GIT BU users see GIT
  // (js/focus-pharmacies.js narrows a GIT-S DM / rep login to their own list).
  var FOCUS_PH_ROLES = ["SFE Manager", "SFE", "sfe", "Admin", "CEO", "VP", "Commercial Director", "Commercial Manager", "BEX", "bex"];
  function canViewFocusPharmacies() {
    var u = getValidSessionUser();
    if (!u) return false;
    if (FOCUS_PH_ROLES.indexOf(u.role) >= 0 || (u.role && String(u.role).toLowerCase().indexOf("sfe") >= 0)) return true;
    if (!u.bu) return true;   // no BU restriction = every BU, GIT included
    var bus = Array.isArray(u.bu) ? u.bu : [u.bu];
    return bus.some(function (b) { return normalizeBuFallback(b) === "GIT"; });
  }

  function isLocalRun() {
    var l = window.location || {};
    return l.protocol === "file:" || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(l.hostname || "");
  }

  function canViewLocalPages() {
    if (!isLocalRun()) return false;
    var u = getValidSessionUser();
    if (!u) return false;
    return LOCAL_PAGE_ROLES.indexOf(u.role) >= 0 || (u.role && String(u.role).toLowerCase().indexOf("sfe") >= 0);
  }

  function canViewRep360() { return canViewLocalPages(); }

  // 2026-10-12 (Ahmed): Territory Market Insights is open to EVERY role, scoped to the user's
  // Allowed BU / Allowed Lines inside the page (js/iqvia-geo.js uses isLineAllowed / isBuAllowed),
  // EXCEPT users whose whole scope is CHC (CHC / CHC_SALES have no IQVIA territory market).
  // Target basis in the page follows getScenarioConfig(): locked roles (e.g. DIAB Line Managers)
  // see Working Target only. Previous rule (BEX / SFE / Admin only) kept below for reference.
  var TERRITORY_MARKET_ROLES = ["BEX", "bex", "SFE Manager", "SFE", "sfe", "Admin"]; // pre-2026-10-12, unused
  var TERRITORY_MARKET_CHC_LINES = ["CHC", "CHC_SALES", "CHCSALES"];
  function canViewTerritoryMarket() {
    var u = getValidSessionUser();
    if (!u) return false;
    var up = function (x) { return String(x || "").trim().toUpperCase().replace(/[\s\-]+/g, "_"); };
    if (Array.isArray(u.lines) && u.lines.length) {
      return !u.lines.every(function (l) { var k = up(l); return TERRITORY_MARKET_CHC_LINES.indexOf(k) >= 0 || TERRITORY_MARKET_CHC_LINES.indexOf(k.replace(/_/g, "")) >= 0; });
    }
    if (Array.isArray(u.bu) && u.bu.length) {
      return !u.bu.every(function (b) { return normalizeBuFallback(b) === "CHC"; });
    }
    return true;
  }

  // -------------------------------------------------------------------
  // MARKET GROWTH FORECAST (2026-10-12, Ahmed): FY next-year market forecast
  // in IQVIA Standard Units (js/market-forecast.js, cache/market_forecast.data.js).
  // 2026-10-12 (Ahmed): published for SFE and BEX roles only (+ Admin). The page
  // also scopes markets with isBuAllowed / isLineAllowed.
  // -------------------------------------------------------------------
  // 2026-10-15 (Ahmed): "share it with CEO and VP" -> CEO and VP added to the Market Growth Forecast only.
  var MARKET_FORECAST_ROLES = ["SFE Manager", "SFE", "sfe", "BEX", "bex", "Admin", "CEO", "VP"];
  var SFE_BEX_ROLES = ["SFE Manager", "SFE", "sfe", "BEX", "bex", "Admin"];
  function roleIn(list) {
    var u = getValidSessionUser();
    if (!u) return false;
    return list.indexOf(u.role) >= 0 || (u.role && String(u.role).toLowerCase().indexOf("sfe") >= 0);
  }
  function canViewMarketForecast() { return roleIn(MARKET_FORECAST_ROLES); }

  // MARKET DYNAMICS & TREATMENT SHIFT (2026-10-13, Ahmed): same audience as the
  // Market Growth Forecast -- SFE and BEX roles only (+ Admin). js/market-dynamics.js.
  function canViewMarketDynamics() {
    return roleIn(SFE_BEX_ROLES);   // unchanged audience (not shared with CEO / VP)
  }

  // Territory Design Lab (2026-12-09, Ahmed): DIAB 148-brick realignment at current headcount -- SFE + BEX only.
  // 2026-12-09 (Ahmed): "show updates to vp and ceo" -> CEO and VP added (same audience as Market Forecast).
  function canViewTerritoryDesign() {
    return roleIn(MARKET_FORECAST_ROLES);
  }

  // Molecule Scores (2026-12-09, Ahmed): IQVIA Egypt molecule scoring simple view -- SFE, BEX, VP, CEO (+ Admin).
  function canViewMoleculeScores() {
    return roleIn(MARKET_FORECAST_ROLES);
  }

  // -------------------------------------------------------------------
  // COACHING INTELLIGENCE ACCESS (2026-08-31, Ahmed)
  // -------------------------------------------------------------------
  // New tab built on cache/coaching.data.js (etl/build_coaching_cache.py,
  // source: "Visits Details S1 DM.xlsx" joint/coached-visit log). Tab
  // visibility is broad -- every management-tier role, PLUS "Line
  // Manager" -- because unlike Sprint/Expense/etc this tab is meant to
  // be opened by the field managers being coached-on, not just by
  // BU-and-above roles. The individual accounts in
  // Zeta_Dashboard_User_Config.xlsx confirm every DM/Sr.DM/NSM/AM/BUM
  // logs in under the single generic "Line Manager" role (there is no
  // separate AUTH role per coaching-file Title1) -- so tab-level gating
  // stops at role; the FINER split the business asked for --
  //   - District Manager / Field force supervisor: own record + own
  //     coached employees only
  //   - Sr. DM / NSM / Area Manager / BUM / Brand Manager / FF Trainer:
  //     their permitted BU/Line scope (the existing isBuAllowed /
  //     isLineAllowed mechanism below -- deliberately NOT a new
  //     hierarchy-walk, so this stays consistent with every other tab)
  //   - SFE Manager / BEX / CEO / VP / Admin: full access within their
  //     (usually unrestricted) BU/Line scope, same as every other tab
  // -- happens in js/coaching.js, by matching the signed-in user's
  // .name against cache/coaching.data.js's manager list and title, not
  // here. This function only answers "can this person open the tab at
  // all".
  var COACHING_ROLES = ["CEO", "VP", "BEX", "Admin", "SFE Manager", "BU Manager",
                         "Commercial Director", "Marketing Consultant", "Line Manager", "Brand Manager", "NSM", "National Sales Manager"];

  function canViewCoaching() {
    var u = getValidSessionUser();
    if (!u) return false;
    return COACHING_ROLES.indexOf(u.role) >= 0;
  }

  // -------------------------------------------------------------------
  // FIELD WORKING DAYS INTELLIGENCE ACCESS (2026-09-11)
  // -------------------------------------------------------------------
  // Visible to management-tier roles, Line Managers, and NSMs.
  var WORKING_DAYS_ROLES = ["CEO", "VP", "BEX", "Admin", "SFE Manager", "BU Manager",
                             "Commercial Director", "Marketing Consultant", "Line Manager", "Brand Manager", "NSM", "National Sales Manager"];

  // -------------------------------------------------------------------
  // LIST INTELLIGENCE ACCESS (2026-09-25, Ahmed)
  // -------------------------------------------------------------------
  // Access by line responsibility (updated 2026-09-25, Ahmed):
  //   CEO, Commercial Lead / VP, Commercial Director, Commercial Manager
  //   (added 2026-09-25, Ahmed), SFE Manager, BEx, Admin -> ALL lines.
  //   BU Manager                  -> only the lines of their own BU.
  //   Group Brand Manager         -> only their own lines / BU.
  //   Line Manager                -> only their own line(s).
  // Scoped users are matched on the "Allowed Lines" of their login
  // (Zeta_Dashboard_User_Config.xlsx via etl/sync_users.py); if Lines is ALL
  // but a BU is set, the BU's lines are used (LIST_INTEL_BU_LINES). A BU
  // Manager / Group Brand Manager whose login says ALL for both BU and Lines sees all lines;
  // a Line Manager with no line sees nothing. Matching is on each rep's
  // ORIGINAL CRM line, so CHC and CHC_Sales stay separate for access even
  // though CHC_Sales is merged into CHC for reporting.
  var LIST_INTEL_ROLES = ["CEO", "VP", "Commercial Director", "Commercial Manager", "SFE Manager", "BEX", "Admin", "Field Intel Trainer"];
  var LIST_INTEL_SCOPED_ROLES = ["BU Manager", "Group Brand Manager", "Line Manager", "Brand Manager"];
  // Login line name (upper-cased) -> CRM list line(s) (upper-cased). Any name
  // not listed maps to itself. Approved by Ahmed 2026-09-25.
  var LIST_INTEL_LINE_MAP = {
    "DERMA": ["DERMA"],
    "CNS": ["NEUROSCIENCE-I", "NEUROSCIENCE-II"],
    "CHC": ["CHC"],
    "CHC_SALES": ["CHC_SALES"]
  };
  // Login BU (upper-cased) -> login lines, mirroring the "BU & Lines" sheet
  // of Zeta_Dashboard_User_Config.xlsx (CHC also owns CHC_Sales, as in the
  // CHC BU Manager's login). Only used when a login's Lines is ALL.
  var LIST_INTEL_BU_LINES = {
    "CHC": ["CHC", "CHC_SALES"],
    "CLUSTER": ["CVM-I", "CVM-II", "ORTHO-I", "ORTHO-II", "PEDIA"],
    "DIAB": ["DIAB-I", "DIAB-II", "DIAB-III", "DIAB-IV"],
    "GIT": ["GIT-I", "GIT-II", "GIT-III", "DERMA", "CNS"]
  };

  /**
   * List Intelligence entitlement for the signed-in user:
   *   null                         -> no access
   *   { all: true }                -> every line
   *   { all: false, lines: [...], basis: "line"|"bu", bu: [...] }
   *                                -> only reps whose ORIGINAL CRM line
   *                                   (upper-cased) is in `lines`
   */
  function listIntelScope() {
    var u = getValidSessionUser();
    if (!u) return null;
    if (LIST_INTEL_ROLES.indexOf(u.role) >= 0) return { all: true };
    if (LIST_INTEL_SCOPED_ROLES.indexOf(u.role) < 0) return null;
    var up = function (x) { return String(x || "").trim().toUpperCase(); };
    var loginLines = (u.lines || []).map(up).filter(Boolean);
    var bus = (u.bu || []).map(up).filter(Boolean);
    var basis = "line";
    if (!loginLines.length && u.role !== "Line Manager" && u.role !== "Brand Manager") {
      if (!bus.length) return { all: true };            // login says ALL / ALL
      basis = "bu";
      bus.forEach(function (b) { (LIST_INTEL_BU_LINES[b] || []).forEach(function (l) { loginLines.push(l); }); });
    }
    var out = [];
    loginLines.forEach(function (k) {
      (LIST_INTEL_LINE_MAP[k] || [k]).forEach(function (m) { if (out.indexOf(m) < 0) out.push(m); });
    });
    return out.length ? { all: false, lines: out, basis: basis, bu: (u.bu || []).slice(), role: u.role } : null;
  }

  function canViewListIntel() {
    return listIntelScope() !== null;
  }

  // -------------------------------------------------------------------
  // LIST-INTELLIGENCE-ONLY ROLES (2026-09-30, Ahmed)
  // -------------------------------------------------------------------
  // "Field Intel Trainer" (abdelrahman.shawky, mostafa.rakha): access ONLY
  // to List Intelligence (all lines, via LIST_INTEL_ROLES). js/app.js hides
  // every other sidebar entry, lands them on List Intelligence and ignores
  // clicks to any other tab; the canView* gates below also return false.
  var LIST_INTEL_ONLY_ROLES = ["Field Intel Trainer"];

  function isListIntelOnly() {
    var u = getValidSessionUser();
    if (!u) return false;
    return LIST_INTEL_ONLY_ROLES.indexOf(u.role) >= 0;
  }

  function canViewWorkingDays() {
    var u = getValidSessionUser();
    if (!u) return false;
    return WORKING_DAYS_ROLES.indexOf(u.role) >= 0;
  }

  // -------------------------------------------------------------------
  // EXPENSE VS SALES ACCESS (2026-08-09, Ahmed)
  // -------------------------------------------------------------------
  // "SFE BEX BU ADMIN CEO VP ONLY CAN SEE IT"
  // Gated to CEO, VP, Commercial Director, BEx, Admin, SFE Manager, and BU Manager.
  var EXPENSE_ROLES = ["CEO", "VP", "Commercial Director", "BEX", "Admin", "SFE Manager", "BU Manager"];

  function canViewExpense() {
    var u = getValidSessionUser();
    if (!u) return false;
    return EXPENSE_ROLES.indexOf(u.role) >= 0;
  }

  // WHO MAY ENTER ACTUAL EXPENSE (2026-08-09).
  //
  // Viewing and editing are deliberately NOT the same right. Actual expense is
  // a number somebody owns and will be held to; the people who see it for
  // decisions are a wider group than the people who report it.
  //
  // CEO / VP / Commercial Director / BEx read it. They do not type it. An
  // executive overtyping a BU's reported spend, with no record of who changed
  // what, is the failure this split exists to prevent.
  //
  // Admin is included because someone must be able to correct a bad import.
  var EXPENSE_EDIT_ROLES = ["SFE Manager", "BU Manager", "Admin"];

  function canEditExpense() {
    var u = getValidSessionUser();
    if (!u) return false;
    return EXPENSE_EDIT_ROLES.indexOf(u.role) >= 0;
  }

  // -------------------------------------------------------------------
  // TARGET BASIS FILTER SHORTAGE ACCESS (2026-08-17, Ahmed)
  // -------------------------------------------------------------------
  // "MAKE TARGET BASIS FILTER SHORTAGE APPEAR ONLY FOR CLUSTER BUSINES
  // UNIT MANAGER AND VP CEO BEX AND SFE" -- narrower than the generic
  // ALL_BU_ROLES/canToggleScenario audience: only VP/CEO/BEX/SFE Manager
  // outright, plus a BU Manager whose bu scope includes "Cluster"
  // specifically (mirrors the GIT/Cluster Line Manager override pattern
  // above for getScenarioConfig() -- role alone is not enough for BU
  // Manager, the BU scope must include Cluster).
  var TARGET_SHORTAGE_ROLES = ["CEO", "VP", "BEX", "SFE Manager"];
  var TARGET_SHORTAGE_BU_MANAGER_BUS = ["Cluster"];

  function canViewTargetShortage() {
    var u = getValidSessionUser();
    if (!u) return false;
    if (TARGET_SHORTAGE_ROLES.indexOf(u.role) >= 0) return true;
    if (u.role === "BU Manager" && Array.isArray(u.bu) &&
        u.bu.some(function (b) { return TARGET_SHORTAGE_BU_MANAGER_BUS.indexOf(b) !== -1; })) {
      return true;
    }
    return false;
  }

  // -------------------------------------------------------------------
  // BUSINESS REVIEW & PPTX DOWNLOAD ACCESS (2026-08-27)
  // -------------------------------------------------------------------
  // CEO / VP / BEX / Admin / SFE Manager (Corporate + all 4 BU decks)
  // BU Manager (own BU deck only)
  // Commercial Director & Marketing Consultant (Configurable flags)
  var BUSINESS_REVIEW_INCLUDE_COMMERCIAL_DIR = false; // Configurable pending confirmation
  var BUSINESS_REVIEW_INCLUDE_MARKETING_CONSULTANT = false; // Configurable pending confirmation

  var BUSINESS_REVIEW_ROLES = ["CEO", "VP", "BEX", "Admin", "SFE Manager", "BU Manager"];
  if (BUSINESS_REVIEW_INCLUDE_COMMERCIAL_DIR) BUSINESS_REVIEW_ROLES.push("Commercial Director");
  if (BUSINESS_REVIEW_INCLUDE_MARKETING_CONSULTANT) BUSINESS_REVIEW_ROLES.push("Marketing Consultant");

  var BUSINESS_REVIEW_TEMPLATE_ROLES = BUSINESS_REVIEW_ROLES.slice();

  function canViewBusinessReview() {
    var u = getValidSessionUser();
    if (!u) return false;
    return BUSINESS_REVIEW_ROLES.indexOf(u.role) >= 0;
  }

  function canDownloadBusinessReviewTemplate() {
    return canViewBusinessReview();
  }

  function canDownloadCorporateBusinessReview() {
    var u = getValidSessionUser();
    if (!u) return false;
    if (!canViewBusinessReview()) return false;
    return canViewAllBUs();
  }

  function canDownloadBuBusinessReview(bu) {
    var u = getValidSessionUser();
    if (!u) return false;
    if (!canViewBusinessReview()) return false;
    if (canViewAllBUs()) return true;
    return isBuAllowed(bu);
  }

  function canViewAllBUs() {
    var u = getValidSessionUser();
    if (!u) return false;
    if (ALL_BU_ROLES.indexOf(u.role) < 0) return false;
    var scope = getScope();
    if (!scope) return false;
    // Any BU or Line restriction disqualifies, regardless of role.
    if (scope.bus !== null && scope.bus !== undefined) return false;
    if (scope.lines !== null && scope.lines !== undefined) return false;
    return true;
  }
  var ACTIVE_SCENARIO_KEY = "zeta_active_scenario";

  function getScenarioConfig() {
    var u = getValidSessionUser();
    if (!u) return SCENARIO_ROLE_FALLBACK;
    // GIT/Cluster Line Manager override (2026-08-12) -- checked before
    // the generic role table so it can grant toggle rights without
    // touching the locked-Working default every other Line Manager
    // keeps. See SCENARIO_TOGGLE_LINE_MANAGER_BUS above.
    if ((u.role === "Line Manager" || u.role === "Brand Manager") && Array.isArray(u.bu) &&
        u.bu.some(function (b) { return SCENARIO_TOGGLE_LINE_MANAGER_BUS.indexOf(b) !== -1; })) {
      return { canToggleScenario: true, defaultScenario: "official" };
    }
    return SCENARIO_ROLE_CONFIG.hasOwnProperty(u.role) ? SCENARIO_ROLE_CONFIG[u.role] : SCENARIO_ROLE_FALLBACK;
  }

  /** Whether the signed-in user is allowed to see a scenario selector
   * control at all. Roles without this render no selector -- not a
   * disabled one -- so a locked role's UI never implies a choice exists. */
  function canToggleScenario() {
    return getScenarioConfig().canToggleScenario;
  }

  /**
   * Current scenario for the signed-in user: their own locked default
   * unless they're toggle-capable AND have made an explicit in-session
   * choice. Uses sessionStorage (not localStorage) deliberately --
   * scenario is a working-session lens on the data, not a saved account
   * preference, so it resets on a fresh sign-in or a new tab rather than
   * silently persisting across logins.
   */
  function getActiveScenario() {
    var cfg = getScenarioConfig();
    if (!cfg.canToggleScenario) return cfg.defaultScenario;
    try {
      var stored = sessionStorage.getItem(ACTIVE_SCENARIO_KEY);
      if (stored && global.SEMANTIC && global.SEMANTIC.isValidScenario(stored)) return stored;
    } catch (e) {}
    return cfg.defaultScenario;
  }

  /** Set the active scenario for this browser session. Re-checks
   * canToggleScenario() itself (not just trusting the UI not to call it)
   * so a locked role can never end up with a Working-Target session
   * value even via a stray call. Returns false (no-op) if disallowed or
   * the scenario key isn't a real one from SEMANTIC.TARGET_SCENARIOS. */
  function setActiveScenario(scenario) {
    var cfg = getScenarioConfig();
    if (!cfg.canToggleScenario) return false;
    if (!global.SEMANTIC || !global.SEMANTIC.isValidScenario(scenario)) return false;
    try { sessionStorage.setItem(ACTIVE_SCENARIO_KEY, scenario); } catch (e) {}
    return true;
  }

  /**
   * ROLE-BASED DATA SCOPE (2026-07-29)
   * -----------------------------------------------------------------
   * Zeta_Dashboard_User_Config.xlsx's "Allowed BU" / "Allowed Lines"
   * columns were always meant to restrict WHAT a signed-in user can
   * see, not just gate whether they can sign in at all (e.g. Kamal
   * Allam is a DIAB-only BU Manager -- he should never see CHC/
   * Cluster/GIT data, in any workspace). getValidSessionUser() already
   * exposes .bu/.lines from that sheet (null = unrestricted/Admin-like,
   * an array = the exact allowed set); these helpers are the one place
   * every workspace (Coverage, SFE, Sales, Executive -- IQVIA already
   * has its own, deliberately different, dm1s/market-based scope, see
   * iqvia.js's applyUserFilter()) turns that into a yes/no decision or
   * a filtered option list, instead of five separate re-implementations.
   *
   * Lines are the authoritative, finer-grained scope -- a user can be
   * restricted to a subset of their own BU's lines (e.g. Amr Khalifa's
   * Allowed Lines is "CHC" only, not "CHC,CHC_SALES", even though both
   * lines belong to his allowed CHC business unit). isLineAllowed()
   * normalizes through SEMANTIC.normalizeLine() first so raw-spelling
   * variants (NEUROSCIENCE/DERMA vs canonical CNS/Derma) still compare
   * correctly, exactly like every other line comparison on this
   * platform.
   */
  function getScope() {
    var u = getValidSessionUser();
    if (!u) return { unrestricted: false, bus: [], lines: [] };
    return {
      unrestricted: !u.bu && !u.lines,
      bus: u.bu || null,       // null = every BU allowed
      lines: u.lines || null   // null = every line allowed
    };
  }

  function normalizeBuFallback(rawBu) {
    if (!rawBu) return null;
    var s = String(rawBu).trim();
    var upper = s.toUpperCase();
    if (upper === "DIABETES" || upper === "DIAB") return "DIAB";
    if (upper === "CLUSTER" || upper === "CARDIOVASCULAR" || upper === "CARDIO" || upper === "CVM") return "Cluster";
    if (upper === "CHC" || upper === "CONSUMER HEALTH" || upper === "CONSUMER HEALTHCARE") return "CHC";
    if (upper === "GIT" || upper === "GASTRO" || upper === "GASTROENTEROLOGY") return "GIT";
    return s;
  }

  function isBuAllowed(bu) {
    var s = getScope();
    if (s.bus === null) return true;
    if (!bu) return false;
    var getNorm = (global.SEMANTIC && global.SEMANTIC.normalizeBu) ? global.SEMANTIC.normalizeBu : normalizeBuFallback;
    var targetCanon = getNorm(bu);
    return s.bus.some(function (userBu) {
      var userCanon = getNorm(userBu);
      return userBu === bu || (userCanon && targetCanon && userCanon === targetCanon) || String(userBu).toUpperCase() === String(bu).toUpperCase();
    });
  }

  function isLineAllowed(rawLine) {
    var s = getScope();
    if (s.lines === null) return true;
    if (!rawLine) return false;
    var parts = String(rawLine).split(/[,/]/).map(function (p) { return p.trim(); });
    var getNormLine = (global.SEMANTIC && global.SEMANTIC.normalizeLine) ? global.SEMANTIC.normalizeLine : function (l) { return l; };
    return parts.some(function (p) {
      var canon = getNormLine(p);
      // 2026-12-17: from Oct-2026 Sales books Neuroscience as NEUROSCIENCE-I / -II;
      // a CNS (= NEUROSCIENCE) login keeps seeing both.
      var neuroSplit = /^NEUROSCIENCE[\s\-]+I{1,2}$/i.test(p);
      return s.lines.some(function (userLine) {
        var userCanon = getNormLine(userLine);
        if (neuroSplit && userCanon === "CNS") return true;
        return userLine === p ||
               (userCanon && canon && userCanon === canon) ||
               userLine.toUpperCase() === p.toUpperCase() ||
               userLine.replace(/[\s\-]/g, "").toUpperCase() === p.replace(/[\s\-]/g, "").toUpperCase();
      });
    });
  }

  /** Filter an array of BU names down to the ones this user may see. */
  function filterAllowedBUs(buArray) {
    var s = getScope();
    if (s.bus === null) return buArray.slice();
    return buArray.filter(function (b) { return isBuAllowed(b); });
  }

  /** Filter an array of (raw or canonical) line names down to the ones
   * this user may see. Returns the ORIGINAL strings, just filtered --
   * does not rewrite spellings. */
  function filterAllowedLines(lineArray) {
    var s = getScope();
    if (s.lines === null) return lineArray.slice();
    return lineArray.filter(function (l) { return isLineAllowed(l); });
  }

  global.AUTH = {
    getValidSessionUser: getValidSessionUser,
    login: login,
    logout: logout,
    getScope: getScope,
    isBuAllowed: isBuAllowed,
    isLineAllowed: isLineAllowed,
    filterAllowedBUs: filterAllowedBUs,
    filterAllowedLines: filterAllowedLines,
    canToggleScenario: canToggleScenario,
    canViewAllBUs: canViewAllBUs,
    ALL_BU_ROLES: ALL_BU_ROLES,
    canViewCoverage: canViewCoverage,
    canViewSfe: canViewSfe,
    canViewCoverageAndRightFreq: canViewCoverageAndRightFreq,
    canViewIqvia: canViewIqvia,
    canViewMarketIntel: canViewMarketIntel,
    MARKET_INTEL_ROLES: MARKET_INTEL_ROLES,
    canViewMarketNews: canViewMarketNews,
    canViewRegulatory: canViewRegulatory,
    REGULATORY_ROLES: REGULATORY_ROLES,
    canViewImsRx: canViewImsRx,
    IMS_RX_ROLES: IMS_RX_ROLES,
    canViewSprint: canViewSprint,
    SPRINT_ROLES: SPRINT_ROLES,
    canViewBuReview: canViewBuReview,
    canViewFocusPharmacies: canViewFocusPharmacies,
    BU_REVIEW_ROLES: BU_REVIEW_ROLES,
    isLocalRun: isLocalRun,
    canViewRep360: canViewRep360,
    canViewTerritoryMarket: canViewTerritoryMarket,
    canViewMarketForecast: canViewMarketForecast,
    canViewMarketDynamics: canViewMarketDynamics,
    canViewTerritoryDesign: canViewTerritoryDesign,
    canViewMoleculeScores: canViewMoleculeScores,
    TERRITORY_MARKET_ROLES: TERRITORY_MARKET_ROLES,
    LOCAL_PAGE_ROLES: LOCAL_PAGE_ROLES,
    canViewListIntel: canViewListIntel,
    isListIntelOnly: isListIntelOnly,
    LIST_INTEL_ONLY_ROLES: LIST_INTEL_ONLY_ROLES,
    listIntelScope: listIntelScope,
    LIST_INTEL_ROLES: LIST_INTEL_ROLES,
    LIST_INTEL_SCOPED_ROLES: LIST_INTEL_SCOPED_ROLES,
    LIST_INTEL_LINE_MAP: LIST_INTEL_LINE_MAP,
    LIST_INTEL_BU_LINES: LIST_INTEL_BU_LINES,
    canViewWorkingDays: canViewWorkingDays,
    WORKING_DAYS_ROLES: WORKING_DAYS_ROLES,
    canViewCoaching: canViewCoaching,
    COACHING_ROLES: COACHING_ROLES,
    canViewExpense: canViewExpense,
    EXPENSE_ROLES: EXPENSE_ROLES,
    canEditExpense: canEditExpense,
    EXPENSE_EDIT_ROLES: EXPENSE_EDIT_ROLES,
    canViewTargetShortage: canViewTargetShortage,
    TARGET_SHORTAGE_ROLES: TARGET_SHORTAGE_ROLES,
    canViewBusinessReview: canViewBusinessReview,
    BUSINESS_REVIEW_ROLES: BUSINESS_REVIEW_ROLES,
    canDownloadBusinessReviewTemplate: canDownloadBusinessReviewTemplate,
    BUSINESS_REVIEW_TEMPLATE_ROLES: BUSINESS_REVIEW_TEMPLATE_ROLES,
    canDownloadCorporateBusinessReview: canDownloadCorporateBusinessReview,
    canDownloadBuBusinessReview: canDownloadBuBusinessReview,
    getActiveScenario: getActiveScenario,
    setActiveScenario: setActiveScenario,
    getRealSessionUser: getRealSessionUser,
    canActAs: canActAs,
    isActingAs: isActingAs,
    getActAsUser: getActAsUser,
    actAs: actAs,
    stopActAs: stopActAs,
    getAllUsers: users
  };
})(window);
