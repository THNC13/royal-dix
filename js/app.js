(function () {
  "use strict";
  var D = window.RD, K = window.RDK;
  var esc = K.esc, $ = K.$, fmtDate = K.fmtDate, ball = K.ball, pct = K.pct, statsFor = K.statsFor;
  var today = K.today, dayMs = K.dayMs, dateOf = K.dateOf, playable = K.playable;
  var ordinal = K.ordinal, rowOf = K.rowOf, plural = K.plural;
  var us = rowOf(D.team);
  // Our own player (squad entry) for a name from the league ranking, so it can link to their profile
  var plNorm = function (x) { return String(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); };
  var ourPlayer = function (name) {
    var n = plNorm(name), f = n.split(/\s+/)[0], hit = null;
    D.players.forEach(function (p) {
      if (hit) return;
      if ((p.full && plNorm(p.full) === n) || plNorm(p.name) === n) hit = p;
    });
    if (!hit) D.players.forEach(function (p) { if (!hit && plNorm(p.name) === f) hit = p; });
    return hit;
  };
  var nameCell = function (r) {
    var p = r.team === D.team ? ourPlayer(r.name) : null;
    return p ? '<a class="pl-link" href="player.html?b=' + p.ball + '">' + esc(r.name) + "</a>" : esc(r.name);
  };

// ---------- Where teams sit ----------

  // ---------- Scoreboard (next match, their position, ours) ----------
  var upcoming = D.fixtures.filter(function (f) { return dateOf(f) >= today && f.venue !== "tbc" && !f.result; })[0];
  var nextPlay = D.fixtures.filter(function (f) { return dateOf(f) >= today && playable(f) && !f.result; })[0];
  var cell = function (k, big, sub) {
    return '<div class="sb-cell"><div class="k">' + k + '</div><div class="big">' + big + '</div><div class="s">' + sub + "</div></div>";
  };
  var whenTxt = function (f) {
    var d = Math.round((dateOf(f) - today) / dayMs);
    return d === 0 ? "Tonight" : d === 1 ? "Tomorrow" : fmtDate(f.date) + " · in " + d + " days";
  };
  var cells = [];
  if (upcoming) {
    var tagHtml = playable(upcoming) ? '<span class="tag ' + upcoming.venue + '">' + upcoming.venue + "</span>" : "";
    cells.push(cell((playable(upcoming) ? "Next match" : "Next up") + " · Week " + esc(upcoming.wk),
      esc(upcoming.opp), tagHtml + "<span>" + esc(whenTxt(upcoming)) + "</span>"));
  } else {
    cells.push(cell("Season " + esc(D.season), "Fixtures to be confirmed", ""));
  }
  var them = nextPlay ? rowOf(nextPlay.opp) : null;
  if (them) {
    cells.push(cell(nextPlay === upcoming ? esc(nextPlay.opp) + " in the table" : "Then " + esc(nextPlay.opp),
      ordinal(them.pos), them.t.pts + " pts · won " + them.t.w + ", lost " + them.t.l));
  }
  if (us) {
    var gap = "";
    if (them) {
      var diff = us.t.pts - them.t.pts;
      gap = diff > 0 ? plural(diff, "pt") + " ahead"
          : diff < 0 ? plural(-diff, "pt") + " behind"
          : "level on points";
    }
    cells.push(cell(esc(D.team), ordinal(us.pos), us.t.pts + " pts" + (gap ? " · " + gap : "")));
  }
  if ($("next")) $("next").innerHTML = cells.join("");

  if ($("players-body")) {
// ---------- Player rankings ----------
  var captions = {
    S: "Singles only. These frames decide the league's player ranking and top player.",
    D: "Doubles frames on their own. They don't count towards the league ranking.",
    A: "Our own Royal Dix table: every singles and doubles frame together."
  };
  var currentView = "S";

  var renderPlayers = function (view) {
    currentView = view;
    var rows = D.players.map(function (pl) {
      var st = statsFor(pl, view);
      return { pl: pl, p: st.p, w: st.w, form: st.form };
    }).sort(function (a, b) {
      var pa = pct(a), pb = pct(b);
      if (pa === null && pb === null) return a.pl.ball - b.pl.ball;
      if (pa === null) return 1;
      if (pb === null) return -1;
      return pb - pa || b.w - a.w || b.p - a.p || a.pl.ball - b.pl.ball;
    });
    var anyPlayed = rows.some(function (r) { return r.p > 0; });
    $("awaiting").hidden = anyPlayed;
    $("players-cap").textContent = captions[view];
    document.querySelectorAll(".seg button").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-view") === view ? "true" : "false");
    });
    $("players-body").innerHTML = rows.map(function (r, i) {
      var pl = r.pl, pc = pct(r);
      var pcTxt = pc === null ? '<span class="na">–</span>' : pc.toFixed(0) + "%";
      var bar = pc === null ? "" : '<span class="mcue" title="' + r.w + " won, " + (r.p - r.w) + ' lost">' + (r.w ? '<i class="y" style="flex:' + r.w + '"></i>' : "") + (r.p - r.w ? '<i class="r" style="flex:' + (r.p - r.w) + '"></i>' : "") + "</span>";
      var form = r.form.slice(-5).map(function (x) {
        return '<span class="pb pb-s ' + (x === "W" ? "pb-y" : "pb-r") + '" title="' + (x === "W" ? "Won" : "Lost") + '"></span>';
      }).join("");
      return '<tr id="pl-' + pl.ball + '" class="' + (i === 0 && pc !== null ? "first" : "") + '">' +
        '<td class="pos c-pos">' + (pc !== null ? i + 1 : "–") + "</td>" +
        '<td class="c-name"><span class="player">' + ball(pl.ball) + "<span>" + esc(pl.name) + "</span>" +
          (pl.captain ? '<span class="cap">Captain</span>' : "") + "</span></td>" +
        "<td>" + r.p + "</td><td>" + r.w + '</td><td class="hide-s">' + (r.p - r.w) + "</td>" +
        '<td class="c-pct"><span class="pct"><b>' + pcTxt + "</b>" + bar + "</span></td>" +
        '<td class="hide-s c-form"><span class="form">' + form + "</span></td></tr>";
    }).join("");
  };
  document.querySelectorAll(".seg button").forEach(function (btn) {
    btn.addEventListener("click", function () { renderPlayers(btn.getAttribute("data-view")); });
  });
  // Arriving from a team list (players.html#pl-N): show every frame and highlight that player
  var hashBall = /^#pl-(\d+)$/.exec(location.hash || "");
  renderPlayers(hashBall ? "A" : "S");
  if (hashBall) {
    var hl = document.getElementById("pl-" + hashBall[1]);
    if (hl) {
      hl.classList.add("pl-focus");
      setTimeout(function () { hl.scrollIntoView({ block: "center", behavior: "smooth" }); }, 100);
    }
  }

  }

  if ($("league-body")) {
// ---------- League table ----------
  // Order follows the official table (tie-breaks are the league's own), so no re-sorting here.
  var league = D.league.slice();
  var leaguePlayed = league.some(function (t) { return t.p > 0; });
  $("league-sub").textContent = D.leagueName + " " + D.season +
    (leaguePlayed ? (D.leaguePartial ? ". " + D.leaguePartial : D.leagueAfterWeek ? ", after week " + D.leagueAfterWeek : "") : ". Points appear after the first results.");
  $("league-body").innerHTML = league.map(function (t, i) {
    var diff = t.f - t.a;
    return '<tr class="' + (t.us ? "us" : "") + '">' +
      '<td class="pos c-pos">' + (i + 1) + '</td><td class="c-name"><button type="button" class="tm-btn" aria-expanded="false" data-team="' + esc(t.team) + '">' + esc(t.team) + '<span class="tm-car" aria-hidden="true"></span></button></td>' +
      "<td>" + t.p + "</td><td>" + t.w + "</td><td>" + t.l + "</td>" +
      '<td class="hide-s">' + t.f + '</td><td class="hide-s">' + t.a + "</td>" +
      "<td>" + (diff > 0 ? "+" : "") + diff + '</td><td class="c-pts">' + t.pts + "</td></tr>";
  }).join("");

  // Tap a team to show its players (singles frames, from the player ranking)
  var teamPlayers = function (team) {
    var rows = ((D.leagueRanking && D.leagueRanking.rows) || []).filter(function (r) { return r.team === team; });
    rows.sort(function (a, b) {
      var pa = a.gp ? a.w / a.gp : 0, pb = b.gp ? b.w / b.gp : 0;
      return pb - pa || b.w - a.w || b.gp - a.gp || (a.name < b.name ? -1 : 1);
    });
    if (!rows.length) return '<p class="tm-none">No player results yet.</p>';
    return '<table class="tm-tbl"><thead><tr><th class="c-name" scope="col">Player</th><th scope="col">Played</th><th scope="col">Wins</th><th scope="col">Win %</th></tr></thead><tbody>' +
      rows.map(function (r) {
        var pc = r.gp > 0 ? Math.round((r.w / r.gp) * 100) + "%" : "–";
        return '<tr><td class="c-name">' + nameCell(r) + "</td><td>" + r.gp + "</td><td>" + r.w + '</td><td class="c-pts">' + pc + "</td></tr>";
      }).join("") + '</tbody></table><p class="tm-note">Singles frames only' + (D.leagueRanking && D.leagueRanking.afterWeek ? ", after week " + D.leagueRanking.afterWeek : "") + ".</p>";
  };
  $("league-body").addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest(".tm-btn") : null;
    if (!b) return;
    var tr = b.closest("tr"), next = tr.nextElementSibling;
    if (next && next.classList.contains("tm-detail")) {
      next.parentNode.removeChild(next);
      b.setAttribute("aria-expanded", "false");
      return;
    }
    var d = document.createElement("tr");
    d.className = "tm-detail";
    d.innerHTML = '<td colspan="9">' + teamPlayers(b.getAttribute("data-team")) + "</td>";
    tr.parentNode.insertBefore(d, tr.nextSibling);
    b.setAttribute("aria-expanded", "true");
  });

  }

  if ($("fixtures-list")) {
// ---------- Fixtures ----------
  var nextKey = upcoming ? upcoming.wk : null;
  var oppSub = function (f) {
    var r = playable(f) ? rowOf(f.opp) : null;
    return r ? "<small>" + ordinal(r.pos) + " in the league · " + r.t.pts + " pts</small>" : "";
  };
  // Per-player results for a played week, built from each player's results (and who they faced, where known)
  var matchDetail = function (wk) {
    var S = [], Dg = [];
    D.players.forEach(function (p) {
      var nm = p.full || p.name;
      (p.results || []).forEach(function (x) {
        var m = /^(\d+)([SD])-([WL])$/.exec(x);
        if (!m || m[1] !== String(wk)) return;
        var vs = p.vs && p.vs[m[1] + m[2]];
        (m[2] === "S" ? S : Dg).push({ n: nm, r: m[3], vs: vs || "" });
      });
    });
    if (!S.length && !Dg.length) return null;
    // doubles: pair up team-mates who beat/lost to the same opponents
    var pairs = [], lone = [], seen = {};
    Dg.forEach(function (d) {
      if (!d.vs) { lone.push(d); return; }
      var k = d.r + "|" + d.vs;
      if (seen[k] === undefined) { seen[k] = pairs.length; pairs.push({ n: [d.n], r: d.r, vs: d.vs }); }
      else pairs[seen[k]].n.push(d.n);
    });
    return { S: S, P: pairs, L: lone };
  };
  var ball = function (r) { return '<span class="pb pb-s ' + (r === "W" ? "pb-y" : "pb-r") + '"></span>'; };
  var detailHtml = function (wk) {
    var d = matchDetail(wk), row = function (n, r, vs) {
      return '<li><span class="fd-n">' + ball(r) + " " + esc(n) + (vs ? "<small>v " + esc(vs) + "</small>" : "") + '</span><span class="fd-r ' + (r === "W" ? "w" : "l") + '">' + (r === "W" ? "Won" : "Lost") + "</span></li>";
    };
    var sw = d.S.filter(function (x) { return x.r === "W"; }).length;
    var html = '<div class="fd"><h4>Singles <span>' + sw + " won, " + (d.S.length - sw) + " lost</span></h4><ul>" +
      d.S.map(function (x) { return row(x.n, x.r, x.vs); }).join("") + "</ul>";
    if (d.P.length || d.L.length) {
      html += "<h4>Doubles" + (d.L.length ? " <span>Each player's result</span>" : "") + "</h4><ul>" + d.P.map(function (x) { return row(x.n.join(" & "), x.r, x.vs); }).join("") +
        d.L.map(function (x) { return row(x.n, x.r, ""); }).join("") + "</ul>";
    }
    return html + "</div>";
  };
  $("fixtures-list").addEventListener("click", function (e) { toggleFx(e.target.closest ? e.target.closest("li.fx-tap") : null); });
  $("fixtures-list").addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var li = e.target.closest ? e.target.closest("li.fx-tap") : null;
    if (li && e.target === li) { e.preventDefault(); toggleFx(li); }
  });
  function toggleFx(li) {
    if (!li) return;
    var next = li.querySelector(".fx-det");
    if (next) { li.removeChild(next); li.setAttribute("aria-expanded", "false"); return; }
    var box = document.createElement("div");
    box.className = "fx-det"; box.innerHTML = detailHtml(li.getAttribute("data-wk"));
    li.appendChild(box); li.setAttribute("aria-expanded", "true");
  }
  $("fixtures-list").innerHTML = D.fixtures.map(function (f) {
    var cls = ["fx"];
    var special = !playable(f);
    if (special) cls.push(f.venue);
    if (f.wk === nextKey) cls.push("next-up");
    if (dateOf(f) < today && f.venue !== "tbc" && f.venue !== "break") cls.push("past");
    var right = "";
    var hasDet = !!f.result && !!matchDetail(f.wk);
    if (hasDet) cls.push("fx-tap");
    if (f.result) {
      var r = f.result, o = r.us > r.them ? "won" : r.us < r.them ? "lost" : "drew";
      right = '<span class="score ' + o + '">' + r.us + "–" + r.them + "</span>";
    }
    var label = f.venue === "bye" ? "Bye" : f.venue === "break" ? "Break" : f.venue === "tbc" ? "TBC" : f.venue;
    var wkLabel = (f.wk === "17+" ? "Wk 17+" : "Wk " + f.wk);
    var dateTxt = f.venue === "tbc" ? "From " + fmtDate(f.date) : fmtDate(f.date);
    return '<li class="' + cls.join(" ") + '" data-wk="' + esc(f.wk) + '"' + (hasDet ? ' role="button" tabindex="0" aria-expanded="false"' : "") + ">" +
      '<span class="wk">' + esc(wkLabel) + "</span>" +
      '<span class="date">' + esc(dateTxt) + "</span>" +
      '<span class="tag ' + f.venue + '">' + (special ? "" : label) + "</span>" +
      '<span class="opp">' + esc(f.opp) + oppSub(f) + "</span>" + right + (hasDet ? '<span class="fx-car" aria-hidden="true"></span>' : "") + "</li>";
  }).join("");

  }

  if ($("rack")) {
// ---------- Our team: packed rack, 8 in the middle ----------
  var rackRows = [[1, 2, 3, 4], [5, 8, 6], [7, 9, 11, 12]];
  var byBall = {};
  D.players.forEach(function (p) { byBall[p.ball] = p; });
  var placed = {};
  rackRows.forEach(function (r) { r.forEach(function (n) { placed[n] = true; }); });
  var extra = D.players.filter(function (p) { return !placed[p.ball]; }).map(function (p) { return p.ball; });
  if (extra.length) rackRows.push(extra);   // anyone added later (e.g. ball 10) lands on a new row
  $("rack").innerHTML = rackRows.map(function (row) {
    return '<div class="rack-row">' + row.map(function (n) {
      var p = byBall[n]; if (!p) return "";
      var sS = statsFor(p, "S"), sD = statsFor(p, "D");
      var line = (sS.p + sD.p) === 0 ? "Yet to play" :
        "<span>Singles " + sS.w + "/" + sS.p + "</span><span>Doubles " + sD.w + "/" + sD.p + "</span>";
      return '<a class="rb" href="player.html?b=' + n + '" data-b="' + n + '">' + ball(n) +
        '<div class="nm">' + esc(p.name) + (p.captain ? "<small>Captain</small>" : "") + "</div>" +
        '<div class="st">' + line + "</div></a>";
    }).join("") + "</div>";
  }).join("");
  // The pool ball stays until a player adds their own photo
  fetch("/api/avatars", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || !d.avatars) return;
    Object.keys(d.avatars).forEach(function (n) {
      var tile = document.querySelector('.rb[data-b="' + n + '"]'), b = tile && tile.querySelector(".ball");
      if (!b) return;
      var img = document.createElement("img");
      img.className = "rb-photo"; img.alt = ""; img.loading = "lazy";
      img.src = "/api/avatars/" + n + "?v=" + d.avatars[n];
      img.onerror = function () { img.replaceWith(b); };
      b.replaceWith(img);
    });
  }).catch(function () {});

  }

  if ($("lr-body")) {
// ---------- Official league player ranking (shown once the league publishes it) ----------
  var LR = D.leagueRanking || { published: false, rows: [] };
  var lrRows = LR.rows || [];
  if (LR.published && lrRows.length) {
    $("lr-sub").textContent = (LR.computed ? "Every player in the league, singles frames only, worked out from the published results" : "The league's own player ranking, singles frames only") + (LR.afterWeek ? ", after week " + LR.afterWeek : "") + ". Ranked on win %, then frames won." + (LR.computed ? " The league hasn't posted its own ranking yet." : "");
    $("lr-table").hidden = false;
    $("lr-body").innerHTML = lrRows.map(function (r, i) {
      var pc = r.gp > 0 ? Math.round((r.w / r.gp) * 100) + "%" : "–";
      return '<tr class="' + (r.team === D.team ? "us" : "") + '"><td class="pos c-pos">' + (i + 1) + '</td>' +
        '<td class="c-name">' + nameCell(r) + '</td><td class="c-name hide-s">' + esc(r.team || "") + "</td>" +
        "<td>" + r.gp + "</td><td>" + r.w + '</td><td class="c-pts">' + pc + "</td></tr>";
    }).join("");
  } else {
    $("lr-sub").textContent = "The league's own player ranking, singles frames only.";
    $("lr-empty").hidden = false;
    $("lr-empty").textContent = "Not published yet. The league site shows no player ranking so far this season. It will appear here once the league publishes it.";
  }

  }

  })();
