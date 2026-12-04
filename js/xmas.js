/* December theme: fairy lights, gentle snow, a Santa hat on the badge and a festive footer.
   Switches on by itself for the whole of December (Madrid time). Preview any time with ?xmas=1, switch off with ?xmas=0. */
(function () {
  "use strict";
  var root = document.documentElement;
  if (root.classList.contains("xmas-on")) return;
  root.classList.add("xmas-on");

  // ----- fairy lights along the top -----
  var top = document.getElementById("topbar");
  if (top) {
    var lights = document.createElement("div");
    lights.className = "xm-lights"; lights.setAttribute("aria-hidden", "true");
    var cols = ["#e5383b", "#f2c318", "#2fbf71", "#4aa3ff", "#ff8fab"], html = "";
    for (var i = 0; i < 40; i++) html += '<i style="--c:' + cols[i % cols.length] + ";--d:" + ((i * 0.37) % 2.4).toFixed(2) + 's"></i>';
    lights.innerHTML = html;
    top.appendChild(lights);
    var brand = top.querySelector(".brand");
    if (brand) {
      var hat = document.createElement("span");
      hat.className = "xm-hat"; hat.setAttribute("aria-hidden", "true");
      hat.innerHTML = '<svg viewBox="0 0 40 32" width="30" height="24"><path d="M4 26 C6 10 16 3 30 5 C28 9 27 13 29 18 C31 22 34 24 36 26 Z" fill="#d62828"/><rect x="1" y="23" width="38" height="8" rx="4" fill="#fff"/><circle cx="31" cy="5" r="4.5" fill="#fff"/></svg>';
      brand.appendChild(hat);
    }
  }

  // ----- festive footer line -----
  var foot = document.getElementById("foot");
  if (foot) {
    var p = document.createElement("p");
    p.className = "xm-greet";
    p.textContent = "🎄 Merry Christmas from all at Royal Dix 🎄";
    foot.insertBefore(p, foot.firstChild);
  }

  // ----- snow (skipped for people who ask their phone for less motion) -----
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm) return;
  var cv = document.createElement("canvas");
  cv.className = "xm-snow"; cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  var ctx = cv.getContext("2d"), W = 0, H = 0, flakes = [], dpr = Math.min(window.devicePixelRatio || 1, 2);
  var size = function () {
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(70, Math.max(26, W / 20)));
    while (flakes.length < n) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.6, v: 0.35 + Math.random() * 0.9, s: Math.random() * 6.28 });
    flakes.length = n;
  };
  size(); window.addEventListener("resize", size);
  var run = true;
  document.addEventListener("visibilitychange", function () { run = !document.hidden; if (run) tick(); });
  function tick() {
    if (!run) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,.85)";
    flakes.forEach(function (f) {
      f.y += f.v; f.s += 0.012; f.x += Math.sin(f.s) * 0.4;
      if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
    });
    requestAnimationFrame(tick);
  }
  tick();
})();
