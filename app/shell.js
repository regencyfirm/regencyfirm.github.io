/* Regency phone link (owner 23 Dec): opens the app without Google's own page, so several Google accounts on one phone do not matter.
   The screens are fetched once from the app (?shell=html) and kept on the phone (Cache Storage): the next open shows them at once while
   a quick check (?shell=build) fetches a newer version in the background. Server calls go as plain JSON with no Google sign-ins (doPost). */
(function () {
  var APP = "https://script.google.com/macros/s/AKfycbwoCvLVjMpwo2BGd6uI_JyBPwTSpCSXsK3ePJZ4EWqN51uE-QhdabSFTRNRWLPjGd0Jbw/exec";
  var VAR = document.documentElement.getAttribute("data-p") || "", qs = new URLSearchParams(location.search), fresh = qs.has("fresh");
  var KEY = "/rg-shell/" + (VAR || "main"), CN = "rg-shell-v1";
  function url(extra) { var p = new URLSearchParams(location.search); p.delete("fresh"); p.delete("v"); if (VAR) p.set("p", VAR); for (var k in extra) p.set(k, extra[k]); return APP + "?" + p.toString(); }
  function get(u) { return fetch(u, { credentials: "omit", cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }); }
  function store(d) { if (!window.caches) return; caches.open(CN).then(function (c) { return c.put(KEY, new Response(JSON.stringify(d), { headers: { "Content-Type": "application/json" } })); }).catch(function () {}); }
  function cached() { if (!window.caches) return Promise.resolve(null); return caches.open(CN).then(function (c) { return c.match(KEY); }).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; }); }
  function say(t, btn) { var w = document.getElementById("w"); if (!w) return; w.querySelector("p").textContent = t; if (btn) { var a = w.querySelector("a"); a.style.display = "inline-block"; } }
  var SHIM = "(" + function (APP, FRESH) {
    window.RG_SHELL = { fresh: FRESH };
    function run(h) {
      return new Proxy({}, { get: function (_, k) {
        if (k === "withSuccessHandler") return function (f) { return run({ ok: f, no: h.no }); };
        if (k === "withFailureHandler") return function (f) { return run({ ok: h.ok, no: f }); };
        if (k === "withUserObject") return function () { return run(h); };
        return function () { var a = Array.prototype.slice.call(arguments);
          fetch(APP, { method: "POST", credentials: "omit", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ fn: k, args: a }) })
            .then(function (r) { return r.json(); })
            .then(function (j) { if (j && j.err != null) { if (h.no) h.no(new Error(j.err)); } else if (h.ok) h.ok(j ? j.ok : null); })
            .catch(function (e) { if (h.no) h.no(new Error("No connection. Check the internet and try again.")); }); };
      } });
    }
    var loc = function (cb) { var p = {}; new URLSearchParams(location.search).forEach(function (v, k) { p[k] = v; }); cb({ parameter: p, parameters: {}, hash: location.hash.slice(1) }); };
    window.google = { script: { run: run({}), url: { getLocation: loc }, host: { close: function () {}, setHeight: function () {}, setWidth: function () {} } } };
  }.toString() + ")(" + JSON.stringify(APP) + "," + JSON.stringify(location.pathname + "?fresh=1") + ");";
  function show(d) {
    var h = String(d.html), tag = "<script>" + SHIM + "<\/script>";
    h = /<head[^>]*>/i.test(h) ? h.replace(/<head[^>]*>/i, function (m) { return m + tag; }) : tag + h;
    if (fresh) history.replaceState(null, "", location.pathname + location.search.replace(/[?&]fresh=1/, "").replace(/^&/, "?"));
    var title = document.title; document.open(); document.write(h); document.close(); if (!document.title) document.title = title;
  }
  function full() { return get(url({ shell: "html" })).then(function (d) { if (!d || !d.html) throw new Error("empty"); store(d); return d; }); }
  cached().then(function (c) {
    if (c && c.html && !fresh) {
      show(c);
      get(url({ shell: "build" })).then(function (b) { if (b && b.build && b.build !== c.build) full(); }).catch(function () {});   // newer screens: ready for the next open
    } else {
      say("Opening Regency… (the first time takes a few seconds)");
      full().then(show).catch(function () { if (c && c.html) return show(c); say("Could not reach the app. Check the internet and try again.", true); });
    }
  });
})();
