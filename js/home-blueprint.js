/* ASTRO home hero: animated engineering blueprint layer. */
(() => {
  'use strict';
  const HERO_MARKUP = `
    <div class="abp-overlay" aria-hidden="true">
      <div class="abp-grid"></div>
      <div class="abp-scan"></div>
      <div class="abp-crosshair abp-crosshair-a"></div>
      <div class="abp-crosshair abp-crosshair-b"></div>
      <div class="abp-kicker"><span class="abp-live-dot"></span> ASTRO ENGINEERING ARCHIVE <i> / 51</i></div>
      <div class="abp-drawing">
        <svg class="abp-rocket" viewBox="0 0 440 720" role="presentation">
          <defs>
            <linearGradient id="abpBody" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stop-color="#d9efff" stop-opacity=".22"/>
              <stop offset=".5" stop-color="#83c8ff" stop-opacity=".06"/>
              <stop offset="1" stop-color="#d9efff" stop-opacity=".18"/>
            </linearGradient>
            <filter id="abpGlow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          </defs>
          <g class="abp-orbits" fill="none" stroke="#a9d9ff" stroke-width="1" opacity=".24">
            <ellipse cx="220" cy="355" rx="164" ry="285" transform="rotate(17 220 355)"/>
            <ellipse cx="220" cy="355" rx="190" ry="315" transform="rotate(-18 220 355)" stroke-dasharray="4 10"/>
            <circle cx="220" cy="355" r="205" stroke-dasharray="2 8"/>
          </g>
          <g class="abp-centerline" stroke="#c9e9ff" stroke-width="1" opacity=".55" stroke-dasharray="5 8"><path d="M220 22V690"/></g>
          <g class="abp-measure" fill="none" stroke="#9bd3ff" stroke-width="1.2" opacity=".78">
            <path d="M103 98H78V612H103M92 98h22m-22 514h22"/>
            <path d="M78 98l-5 8m5-8 5 8M78 612l-5-8m5 8 5-8"/>
            <path d="M132 640H308m-176-8v16m176-16v16"/>
          </g>
          <g class="abp-body" stroke="#d2edff" stroke-width="2" fill="url(#abpBody)" filter="url(#abpGlow)">
            <path d="M220 55 C196 88 171 131 165 198 L165 490 L143 578 L190 560 L220 580 L250 560 L297 578 L275 490 L275 198 C269 131 244 88 220 55Z"/>
            <path d="M165 420L124 525L143 578L190 560L190 420Z" fill="#83c8ff" fill-opacity=".09"/>
            <path d="M275 420L316 525L297 578L250 560L250 420Z" fill="#83c8ff" fill-opacity=".09"/>
            <path d="M165 490H275M174 212H266M174 228H266" fill="none" opacity=".65"/>
            <path d="M181 258H259V380H181Z" fill="#9bd3ff" fill-opacity=".08"/>
            <path d="M181 392H259M181 405H259" fill="none" opacity=".55"/>
            <path d="M196 560L196 600L220 625L244 600L244 560" fill="#9bd3ff" fill-opacity=".12"/>
          </g>
          <g fill="none" stroke="#d5efff" stroke-width="1.4" opacity=".8">
            <path d="M220 55V25m-9 16h18M165 198h-28m138 0h28M165 490h-35m145 0h35"/>
            <path d="M181 274h78M181 286h78M181 298h78" stroke-dasharray="2 5"/>
            <circle cx="220" cy="355" r="8"/><circle cx="220" cy="355" r="17" stroke-dasharray="3 5"/>
          </g>
          <g class="abp-node" fill="#d8f0ff"><circle cx="165" cy="198" r="3"/><circle cx="275" cy="490" r="3"/><circle cx="220" cy="55" r="3"/></g>
          <g class="abp-labels" fill="#d5efff" font-family="monospace" font-size="11" letter-spacing="1.5">
            <text x="24" y="91">NOSE CONE</text><path d="M104 88L174 126" stroke="#a9d9ff" opacity=".7"/>
            <text x="300" y="207">AIRFRAME</text><path d="M294 211L269 238" stroke="#a9d9ff" opacity=".7"/>
            <text x="306" y="505">FIN SET</text><path d="M300 500L285 520" stroke="#a9d9ff" opacity=".7"/>
            <text x="156" y="672">AST-51 / SCHEMATIC</text>
            <text x="48" y="360" transform="rotate(-90 48 360)">REFERENCE AXIS</text>
          </g>
        </svg>
        <div class="abp-drawing-tag"><span>FIG. 051</span><b>AST-51</b><small>FLIGHT SYSTEM STUDY</small></div>
      </div>
      <div class="abp-data">
        <div class="abp-data-head"><span>TEST DATA / 02</span><span>ARCHIVED</span></div>
        <div class="abp-data-main"><strong>342.9</strong><span>N·s</span></div>
        <div class="abp-data-caption">TOTAL IMPULSE · AST-51 2ND TEST</div>
        <div class="abp-data-rule"><i></i></div>
        <div class="abp-data-foot"><span>PEAK THRUST <b>151.6 N</b></span><span>FUEL MASS <b>400 g</b></span></div>
        <a class="abp-detail" href="programs/rocket3d/ast51.html" tabindex="-1">OPEN FLIGHT STUDY <span>↗</span></a>
      </div>
      <div class="abp-coord">37° NORTH <span>·</span> 127° EAST <span>·</span> BUGIL ACADEMY</div>
    </div>`;

  function mount() {
    const hero = document.querySelector('#app .hero');
    if (!hero || hero.querySelector('.abp-overlay')) return;
    hero.insertAdjacentHTML('beforeend', HERO_MARKUP);
    hero.classList.add('abp-ready');
    const overlay = hero.querySelector('.abp-overlay');
    if (!overlay) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion && window.matchMedia('(pointer:fine)').matches) {
      let frame = 0;
      hero.addEventListener('pointermove', event => {
        if (frame) cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const rect = hero.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width - .5;
          const y = (event.clientY - rect.top) / rect.height - .5;
          overlay.style.setProperty('--abp-x', `${(x * 12).toFixed(2)}px`);
          overlay.style.setProperty('--abp-y', `${(y * 9).toFixed(2)}px`);
        });
      }, { passive: true });
      hero.addEventListener('pointerleave', () => {
        overlay.style.setProperty('--abp-x', '0px');
        overlay.style.setProperty('--abp-y', '0px');
      }, { passive: true });
    }
  }

  const app = document.getElementById('app');
  if (!app) return;
  const observer = new MutationObserver(mount);
  observer.observe(app, { childList: true, subtree: true });
  mount();
})();
