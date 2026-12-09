/**
 * CACHE LOADER — fetch a data cache only when something needs it
 * ============================================================================
 *
 * THE PROBLEM
 * ---------------------------------------------------------------------------
 * Every data cache was a `<script defer>` tag in dashboard.html, so all of them
 * downloaded and were JavaScript-parsed on every page load — 38.7 MB — no
 * matter which page the user opened. Opening the Executive Command Center paid
 * for the IQVIA competitor panel, the customer analytics cube and the IMS
 * market data, none of which it reads.
 *
 * Three of those caches are needed by exactly one page each:
 *
 *     customer_analytics   14.3 MB   Customer Health drill only
 *     iqvia                 4.4 MB   IQVIA Market Share page only*
 *     market_intel          1.4 MB   Total Market Intelligence page only
 *     --------------------------------------------------------------
 *                          20.1 MB   off every single page load
 *
 * (*) iqvia was previously unavoidable because `auth.js` read the sign-in
 *     roster from `IQVIA_CACHE.users` — 20 KB of roster holding 4.4 MB of
 *     market data hostage on every load. `etl/build_auth_cache.py` now writes
 *     that roster to its own 6 KB file.
 *
 * WHAT THIS DELIBERATELY DOES NOT CHANGE
 * ---------------------------------------------------------------------------
 * Nothing about the data. Same cache files, same decoders, same globals, same
 * results. The only difference is WHEN the `<script>` element is created.
 * Every consumer still finds `window.X_CACHE` exactly where it always was.
 *
 * That constraint is the whole design: a page that loads faster but computes
 * differently is not an optimisation, it is a regression with a stopwatch.
 *
 * FAILURE BEHAVIOUR
 * ---------------------------------------------------------------------------
 * `ensure()` never rejects. If a cache cannot load, it resolves `false` and the
 * calling page falls back to whatever it already does when the global is
 * absent — every one of these caches was already optional in its consumer,
 * because they had to cope with a user who had never run refresh.bat.
 */
(function (global) {
  "use strict";

  // key -> { file, globalVar, label }
  // `globalVar` is what the consumer actually reads; it is also how we detect
  // a cache that is already present (eagerly loaded, or loaded earlier).
  // NOTE (2026-09-11): iqvia is deliberately NOT in this table. js/iqvia.js
  // reads window.IQVIA_CACHE.b64Data/.lookups/etc into its OWN top-level
  // `var`s the instant that script executes (not inside a function), so
  // cache/iqvia.data.js must still finish loading before js/iqvia.js's
  // <script> tag runs -- lazy-loading the cache without also lazy-loading
  // and restructuring iqvia.js itself would throw on every page load.
  // That is a real fix worth doing (4.85 MB), just a bigger one -- flagged
  // to Ahmed, not done in this pass. See loading_performance_regression.md.
  var CACHES = {
    customer_analytics: {
      file: "cache/customer_analytics.data.js",
      globalVar: "CUSTOMER_ANALYTICS_CACHE",
      label: "Customer analytics",
      version: "20261113_1943_auto",
    },
    market_intel: {
      file: "cache/market_intel.data.js",
      globalVar: "MARKET_INTEL_CACHE",
      label: "Market intelligence",
      version: "20261012_janjun",
    },
    // Total-market defined markets (2026-10-29) -- etl/build_tmi_defined_markets.py from config/tmi_defined_markets.json
    tmi_defined_markets: {
      file: "cache/tmi_defined_markets.data.js",
      globalVar: "TMI_DEFINED_MARKETS",
      label: "Total-market defined markets",
      version: "20261113_1943_auto",
    },
    coaching: {
      file: "cache/coaching.data.js",
      globalVar: "COACHING_CACHE",
      label: "Coaching intelligence",
      version: "20261123_1245_auto",
    },
    business_review: {
      file: "cache/business_review.data.js",
      globalVar: "BUSINESS_REVIEW_CACHE",
      label: "BU business review",
      version: "20261130_2041_auto",
    },
    list_intel: {
      file: "cache/list_intel.data.js",
      globalVar: "LIST_INTEL_CACHE",
      label: "List intelligence",
      version: "20261103_1257_auto",
    },
    // LOCAL-ONLY pages (2026-10-08) -- git-ignored caches, never published.
    rep360: {
      file: "cache/rep360.data.js",
      globalVar: "REP360_CACHE",
      label: "Rep 360 scorecard",
      version: "20261009_exp",
    },
    iqvia_geo: {
      file: "cache/iqvia_geo.data.js",
      globalVar: "IQVIA_GEO_CACHE",
      label: "Territory market insights (IQVIA geo)",
      version: "20261202_1353_auto",
    },
    // Market Growth Forecast (2026-10-12) -- etl/build_market_forecast_v2.py --publish (champion, 2026-10-13)
    market_forecast: {
      file: "cache/market_forecast.data.js",
      globalVar: "MARKET_FORECAST_CACHE",
      label: "Market growth forecast",
      version: "20261202_1353_auto",
    },
    // Market Growth Forecast on ORIGINAL IQVIA (2026-10-26) -- etl/build_market_forecast_raw.py; loaded only when the page switches to "Original IQVIA"
    market_forecast_raw: {
      file: "cache/market_forecast_raw.data.js",
      globalVar: "MARKET_FORECAST_RAW_CACHE",
      label: "Market growth forecast (original IQVIA)",
      version: "20261202_1353_auto",
    },
    // Market Growth Forecast - in-house calibrated tab (2026-10-28) -- etl/build_market_forecast_inhouse.py; loaded when the page switches to "In-house calibrated"
    market_forecast_inhouse: {
      file: "cache/market_forecast_inhouse.data.js",
      globalVar: "MARKET_FORECAST_INHOUSE",
      label: "Market growth forecast (in-house sales)",
      version: "20261202_1353_auto",
    },
    // Territory Design Lab (2026-12-09) -- static snapshot (Structure.xlsx organogram + IQVIA territory Oct-30-2026 + CRM lists 1-Nov-2026)
    territory_design: {
      file: "cache/territory_design.data.js",
      globalVar: "TERRITORY_DESIGN_DATA",
      label: "Territory design lab (DIAB realignment)",
      version: "20261209_tdl2",
    },
    // Market Dynamics & Treatment Shift (2026-10-13) -- etl/build_market_dynamics.py --cache (source: Total Market Intelligence)
    market_dynamics: {
      file: "cache/market_dynamics.data.js",
      globalVar: "MARKET_DYNAMICS_CACHE",
      label: "Market dynamics & treatment shift",
      version: "20261202_1353_auto",
    },
    // ATC4 / DM1 / DM2 filters of Market Dynamics (2026-10-13) -- same ETL; loaded only when a filter is used
    market_dynamics_scopes: {
      file: "cache/market_dynamics_scopes.data.js",
      globalVar: "MARKET_DYNAMICS_SCOPES_CACHE",
      label: "Market dynamics filters (ATC4 / DM1 / DM2)",
      version: "20261130_2041_auto",
    },
    // GIT-S Focus Pharmacies (2026-11-05) -- etl/build_focus_pharmacies_cache.py; Sales Performance sub-tab
    focus_pharmacies: {
      file: "cache/focus_pharmacies.data.js",
      globalVar: "FOCUS_PHARMACIES_CACHE",
      label: "GIT-S focus pharmacies",
      version: "20261113_1943_auto",
    },
    ims_rx: {
      file: "cache/ims_rx.data.js",
      globalVar: "IMS_RX_CACHE",
      label: "IMS Rx",
      version: "20261202_1353_auto",
    },
  };

  // Fallback cache-busting version, used only for an entry that doesn't set
  // its own `version` above. Each cache normally carries its own, matching
  // whatever the ETL/ dashboard.html comment last bumped it to -- keeping
  // them independent means adding a cache here never forces a redundant
  // reload of the other three.
  var VERSION = "20260808_lazy";

  var _promises = {};   // key -> Promise<boolean>, so N callers cause 1 fetch

  function isLoaded(key) {
    var spec = CACHES[key];
    if (!spec) return false;
    return typeof global[spec.globalVar] !== "undefined" && global[spec.globalVar] !== null;
  }

  /**
   * Ensure a cache's script has run. Resolves true if the global is present
   * afterwards, false if it could not be loaded.
   *
   * Idempotent and concurrency-safe: the promise is memoised per key, so a
   * tab switch that fires twice, or two components asking at once, still
   * produce exactly one network request.
   */
  function ensure(key) {
    var spec = CACHES[key];
    if (!spec) return Promise.resolve(false);
    if (isLoaded(key)) return Promise.resolve(true);
    if (_promises[key]) return _promises[key];

    // 2026-11-01: a large cache can fail to transfer on a weak connection (seen on Market Growth Forecast).
    // Retry up to 2 more times with a fresh URL; if it still fails, forget the failed promise so the next
    // visit to the page tries again instead of staying broken until a full reload.
    _promises[key] = new Promise(function (resolve) {
      var t0 = (global.performance && performance.now) ? performance.now() : 0;
      var MAX_TRY = 3;
      function attempt(n) {
        var el = document.createElement("script");
        el.src = spec.file + "?v=" + (spec.version || VERSION) + (n > 1 ? "&retry=" + n + "_" + Date.now() : "");
        el.async = false;   // preserve execution order if several are queued
        function fail(why) {
          if (el.parentNode) el.parentNode.removeChild(el);
          if (n < MAX_TRY) {
            if (global.console) console.warn("[CacheLoader] " + spec.label + " " + why + " - retry " + (n + 1) + "/" + MAX_TRY);
            setTimeout(function () { attempt(n + 1); }, 1200 * n);
            return;
          }
          // Do not reject. A missing optional cache is a degraded page, not a
          // broken one, and every consumer already handles the global's absence.
          if (global.console) console.warn("[CacheLoader] " + spec.label + " could not be loaded from " + spec.file);
          delete _promises[key];
          resolve(false);
        }
        el.onload = function () {
          var ok = isLoaded(key);
          if (global.console && global.performance) {
            console.log("[CacheLoader] " + spec.label + " loaded in " +
              Math.round(performance.now() - t0) + "ms" + (ok ? "" : " (global missing!)"));
          }
          if (ok) resolve(true); else fail("loaded but global missing");
        };
        el.onerror = function () { fail("failed to load"); };
        document.head.appendChild(el);
      }
      attempt(1);
    });

    return _promises[key];
  }

  /**
   * Start loading in the background, without waiting.
   *
   * Used for caches that a page will PROBABLY need soon but does not need to
   * render — Customer Analytics is only read if someone opens the Customer
   * Health drill, so fetching it while they read the page means it is already
   * there when they click, with no cost to first paint.
   *
   * Deliberately scheduled on idle. Kicking off a 14 MB download the instant a
   * page renders competes with the rendering.
   */
  function preload(key, delayMs) {
    if (isLoaded(key) || _promises[key]) return;
    var start = function () { ensure(key); };
    if (typeof global.requestIdleCallback === "function") {
      global.requestIdleCallback(start, { timeout: delayMs || 4000 });
    } else {
      setTimeout(start, delayMs || 1500);
    }
  }

  function status() {
    var out = {};
    Object.keys(CACHES).forEach(function (k) {
      out[k] = { loaded: isLoaded(k), requested: !!_promises[k], file: CACHES[k].file };
    });
    return out;
  }

  global.CacheLoader = {
    ensure: ensure,
    preload: preload,
    isLoaded: isLoaded,
    status: status,
    VERSION: VERSION,
    _caches: CACHES,
  };
})(typeof window !== "undefined" ? window : this);
