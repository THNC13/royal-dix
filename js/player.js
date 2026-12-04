/* Player profile: photo (uploaded from the phone), write-up, stats and match-by-match results. */
(function () {
  "use strict";
  var D = window.RD, K = window.RDK, $ = K.$, esc = K.esc;
  var m = /[?&]b=(\d+)/.exec(location.search || "");
  var pl = null;
  D.players.forEach(function (p) { if (m && String(p.ball) === m[1]) pl = p; });
  if (!pl) { $("pf-h").textContent = "Player not found"; $("pf-bio").innerHTML = '<a href="team.html">Back to Our team</a>'; return; }
  document.title = pl.name + " · Royal Dix";

  $("pf-ball").innerHTML = K.ball(pl.ball);
  $("pf-h").textContent = pl.full || pl.name;
  $("pf-role").textContent = pl.captain ? "Captain" : "Royal Dix";
  $("pf-bio").textContent = pl.bio || "";
  $("pf-bio").hidden = !pl.bio;

  // ---- stats: yellow ball = won, red ball = lost, black 8 ball = the headline ----
  var sA = K.statsFor(pl, "A"), sS = K.statsFor(pl, "S"), sD = K.statsFor(pl, "D");
  var pc = function (st) { return st.p ? Math.round(st.w / st.p * 100) : 0; };
  var pb = function (r, cls) { return '<span class="pb ' + (r === "W" ? "pb-y" : "pb-r") + (cls ? " " + cls : "") + '" title="' + (r === "W" ? "Won" : "Lost") + '"></span>'; };
  var key = function (extra) {
    return '<p class="g-key"><span class="g-k">' + pb("W", "pb-s") + " Won</span><span class=\"g-k\">" + pb("L", "pb-s") + " Lost</span>" + (extra ? '<span class="g-k">' + extra + "</span>" : "") + "</p>";
  };
  var cue = function (label, st) {
    if (!st.p) return '<div class="cue-row"><div class="cue-h"><b>' + label + '</b><span>No frames yet</span></div><div class="cue"><i class="cue-tip"></i><div class="cue-body"><em class="cue-empty"></em></div></div></div>';
    var lost = st.p - st.w, w = pc(st);
    return '<div class="cue-row"><div class="cue-h"><b>' + label + '</b><span>' + st.w + " won out of " + st.p + "</span></div>" +
      '<div class="cue"><i class="cue-tip"></i><div class="cue-body">' +
      (st.w ? '<em class="cue-y" style="flex:' + st.w + '">' + st.w + "</em>" : "") +
      (lost ? '<em class="cue-r" style="flex:' + lost + '">' + lost + "</em>" : "") +
      '</div></div></div>';
  };
  if (!sA.p) {
    $("pf-stats").innerHTML = '<p class="sub">Yet to play.</p>';
  } else {
    var rack = sA.form.map(function (r) { return pb(r); }).join("");
    $("pf-stats").innerHTML =
      '<div class="g-head"><div class="g-8"><span class="g-8n"><b>' + pc(sA) + '%</b></span></div>' +
      '<div class="g-8t"><b>' + sA.w + " won out of " + sA.p + '</b><span>frames played this season. The higher the better.</span></div></div>' +
      '<div class="g-card"><h3 class="g-t">Every frame, oldest to newest</h3><div class="g-rack">' + rack + '</div>' +
      key() + "</div>" +
      '<div class="g-card"><h3 class="g-t">Singles and doubles</h3>' + cue("Singles", sS) + cue("Doubles", sD) +
      key("The longer the yellow, the better.") + "</div>";
  }

  // ---- match by match ----
  var fx = {};
  D.fixtures.forEach(function (f) { fx[f.wk] = f; });
  var rows = (pl.results || []).map(function (s) {
    var r = /^(\d+)([SD])-([WL])$/.exec(s); return r ? { wk: r[1], t: r[2], r: r[3] } : null;
  }).filter(Boolean).reverse();
  $("pf-hist").innerHTML = rows.map(function (r) {
    var f = fx[r.wk], vs = pl.vs && pl.vs[r.wk + r.t];
    var opp = f ? esc(f.opp) + (f.venue === "home" ? " (home)" : f.venue === "away" ? " (away)" : "") : "";
    return '<tr><td class="c-name">Week ' + r.wk + '</td><td class="c-name">' + opp + (vs ? "<small>v " + esc(vs) + "</small>" : "") + "</td>" +
      "<td>" + (r.t === "S" ? "Singles" : "Doubles") + '</td><td class="' + (r.r === "W" ? "pf-w" : "pf-l") + '">' + pb(r.r, "pb-s") + " " + (r.r === "W" ? "Won" : "Lost") + "</td></tr>";
  }).join("");
  $("pf-hist-note").textContent = rows.length ? "Who each player beat or lost to is filled in from the score sheets, starting with week 8." : "";

  // ---- photo ----
  var say = function (t, bad) { $("pf-msg").textContent = t || ""; $("pf-msg").className = "up-msg" + (bad ? " bad" : ""); };
  var key = "rd-av-" + pl.ball, tok = "", teamCode = "", has = false;
  try { tok = localStorage.getItem(key) || ""; } catch (e) {}
  var show = function (ts) {
    has = !!ts;
    $("pf-photo").innerHTML = ts ? '<img alt="' + esc(pl.name) + '" src="/api/avatars/' + pl.ball + "?v=" + ts + '">' : '<div class="pf-none">' + K.ball(pl.ball) + "</div>";
    $("pf-btn-t").textContent = ts ? "Change photo" : "Add photo";
  };
  show(0);
  fetch("/api/avatars", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { if (d && d.avatars && d.avatars[pl.ball]) show(d.avatars[pl.ball]); }, function () {});

  function shrink(f) {
    return new Promise(function (resolve, reject) {
      var done = function (img, w, h) {
        var side = Math.min(w, h), max = 700, sc = Math.min(1, max / side);   // centred square crop
        var c = document.createElement("canvas"); c.width = c.height = Math.round(side * sc);
        c.getContext("2d").drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, c.width, c.height);
        c.toBlob(function (b) { b ? resolve(b) : reject(new Error("shrink")); }, "image/jpeg", 0.85);
      };
      var fallback = function () {
        var img = new Image(), u = URL.createObjectURL(f);
        img.onload = function () { URL.revokeObjectURL(u); done(img, img.naturalWidth, img.naturalHeight); };
        img.onerror = function () { reject(new Error("read")); };
        img.src = u;
      };
      if (window.createImageBitmap) createImageBitmap(f, { imageOrientation: "from-image" }).then(function (bm) { done(bm, bm.width, bm.height); }, fallback);
      else fallback();
    });
  }
  var pending = null;
  function send(f) {
    say("Adding photo…");
    shrink(f).then(function (blob) {
      var fd = new FormData(); fd.append("photo", blob, "photo.jpg");
      var h = {}; if (tok) h["x-edit-token"] = tok; if (teamCode) h["x-team-code"] = teamCode;
      return fetch("/api/avatars/" + pl.ball, { method: "POST", body: fd, headers: h });
    }).then(function (r) {
      if (r.status === 503) throw new Error("Profile photos aren't switched on yet.");
      if (r.status === 401) { $("pf-code").hidden = false; pending = f; throw new Error("This player already has a photo. Enter the team code to change it."); }
      if (!r.ok) return r.json().then(function (j) { throw new Error(j.error || "Upload failed."); });
      return r.json().then(function (j) {
        if (j.token) { tok = j.token; try { localStorage.setItem(key, tok); } catch (e) {} }
        $("pf-code").hidden = true; pending = null; show(j.ts); say("Looking good!");
      });
    }).catch(function (e) { say(e.message || "That didn't work. Try again.", true); });
  }
  $("pf-file").addEventListener("change", function () { var f = this.files[0]; this.value = ""; if (f) send(f); });
  $("pf-codego").addEventListener("click", function () {
    var v = $("pf-codein").value.trim(); if (!v) { say("Type the team code first.", true); return; }
    teamCode = v; if (pending) send(pending);
  });
})();
