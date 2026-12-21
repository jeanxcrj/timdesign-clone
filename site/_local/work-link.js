// Nav "WORK" scrolls to the work section on the home page (and goes there from other pages).
(() => {
  const NAV_H = 48;
  const go = (smooth) => {
    const el = document.getElementById("mainwork");
    if (!el) return false;
    const y = el.getBoundingClientRect().top + scrollY - NAV_H;
    scrollTo({ top: y, behavior: smooth ? "smooth" : "auto" });
    return true;
  };
  window.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a");
    if (!a || !/^\s*work\s*$/i.test(a.textContent)) return;
    e.preventDefault();
    e.stopPropagation();
    const home = location.pathname === "/" || location.pathname === "/index.html";
    if (home && go(true)) history.replaceState(null, "", "/#work");
    else location.href = "/#work";
  }, true);
  if (location.hash === "#work") {
    let tries = 0;
    const t = setInterval(() => { if (go(false) || ++tries > 50) clearInterval(t); }, 100);
  }
})();

// Framer picks desktop vs. mobile layouts for some sections at load. If the window is
// resized across the 1200px breakpoint, reload so the right layout is used (scroll is kept).
(() => {
  const mq = matchMedia("(min-width: 1200px)");
  let t = 0;
  mq.addEventListener("change", () => { clearTimeout(t); t = setTimeout(() => location.reload(), 250); });
})();
