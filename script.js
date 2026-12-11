/* =========================================================
   WIRELESS — script.js
   Renders every section from data.js and runs all interactions.
   No libraries needed (the GSAP <script> tags in index.html can be removed).
   ========================================================= */
(function () {
    'use strict';

    /* ---------- helpers ---------- */
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeInOut = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const debounce = (fn, ms = 150) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
    const safe = (name, fn) => { try { fn(); } catch (err) { console.error('[WIRELESS] ' + name + ' failed:', err); } };
    const hasIO = 'IntersectionObserver' in window;

    const MOTION = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (MOTION) document.documentElement.classList.add('motion-ok');

    const C = {
        amber: '#E8913C', teal: '#2E6B72', tealInk: '#5A9AA2', ink: '#EDE7DC',
        sec: '#9EA5A8', muted: '#6C7378', hair: 'rgba(237,231,220,0.13)'
    };
    const MONO = '10px "JetBrains Mono", monospace';

    const isFuture = g => g.status !== 'ESTABLISHED';
    const tealCls = g => (isFuture(g) ? ' teal' : '');
    const genByName = n => GENERATIONS.find(g => g.name === n);

    /* Numeric peak rates (bits/s) used for calculations. 6G is a research target; 7G undefined. */
    const PEAKS = { '1G': 2.4e3, '2G': 384e3, '3G': 42e6, '4G': 1e9, '5G': 20e9, '6G': 1e12 };

    /* Short labels for compact UI (cards, roster, corners). Full text lives in data.js. */
    const SHORT = {
        '1G': { freq: '800–900 MHz', rate: '~2.4 kbps (voice)', lat: 'n/a (analog)', access: 'FDMA' },
        '2G': { freq: '900 / 1800 MHz', rate: '9.6 → 384 kbps (EDGE)', lat: '100s of ms (data)', access: 'TDMA / CDMA' },
        '3G': { freq: '~2.1 GHz', rate: '2 → 42 Mbps (HSPA+)', lat: '~100 ms+', access: 'WCDMA / CDMA2000' },
        '4G': { freq: '700 MHz–2.6 GHz', rate: '100 Mbps–1 Gbps', lat: '~30–50 ms', access: 'OFDMA / SC-FDMA' },
        '5G': { freq: 'Sub-7 GHz + mmWave', rate: '20 Gbps (peak target)', lat: '1 ms (target)', access: 'CP-OFDM' },
        '6G': { freq: '7–24 GHz, 100+ GHz (study)', rate: '~1 Tbps (research target)', lat: '<1 ms (target)', access: 'Not yet defined' },
        '7G': { freq: 'Not defined', rate: 'Not defined', lat: 'Not defined', access: 'Not defined' }
    };

    const TITLES = {
        '1G': 'The analog era',
        '2G': 'Voice goes digital',
        '3G': 'The mobile internet',
        '4G': 'All-IP broadband',
        '5G': 'Beams, slices and millimetre waves',
        '6G': 'Sensing, AI and sub-terahertz',
        '7G': 'Still a question'
    };

    const ROSTER_NAMES = { '1G': 'Analog', '2G': 'GSM', '3G': 'UMTS', '4G': 'LTE', '5G': 'NR', '6G': 'IMT-2030', '7G': 'Undefined' };

    function fmtRate(bps) {
        if (bps >= 1e12) return +(bps / 1e12).toFixed(1) + ' Tbps';
        if (bps >= 1e9) return +(bps / 1e9).toFixed(1) + ' Gbps';
        if (bps >= 1e6) return +(bps / 1e6).toFixed(1) + ' Mbps';
        return +(bps / 1e3).toFixed(1) + ' kbps';
    }
    function fmtTime(s) {
        if (s < 1e-3) return Math.max(1, Math.round(s * 1e6)) + ' µs';
        if (s < 1) return (s * 1e3).toFixed(s < 0.01 ? 2 : 0) + ' ms';
        if (s < 60) return s.toFixed(1) + ' s';
        if (s < 3600) return (s / 60).toFixed(1) + ' min';
        if (s < 86400) return (s / 3600).toFixed(1) + ' h';
        if (s < 86400 * 365) return (s / 86400).toFixed(1) + ' days';
        return (s / (86400 * 365)).toFixed(1) + ' years';
    }
    function fmtSize(mb) {
        if (mb < 1000) return (mb < 10 ? mb.toFixed(1) : Math.round(mb)) + ' MB';
        const gb = mb / 1000;
        return (gb < 10 ? gb.toFixed(1) : Math.round(gb)) + ' GB';
    }

    /* ---------- canvas helpers ---------- */
    const redrawers = [];
    function fitCanvas(c) {
        const d = Math.min(window.devicePixelRatio || 1, 2);
        const w = c.clientWidth || 300, h = c.clientHeight || 200;
        const W = Math.round(w * d), H = Math.round(h * d);
        if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
        const ctx = c.getContext('2d');
        ctx.setTransform(d, 0, 0, d, 0, 0);
        return { ctx, w, h };
    }
    /* Runs frame(t) every animation frame while el is on screen; static frame if reduced motion. */
    function runWhenVisible(el, frame) {
        if (!MOTION || !hasIO) {
            frame(0);
            redrawers.push(() => frame(0));
            return;
        }
        let on = false, raf = 0;
        const tick = ts => { frame(ts / 1000); if (on) raf = requestAnimationFrame(tick); };
        new IntersectionObserver(entries => entries.forEach(e => {
            if (e.isIntersecting && !on) { on = true; raf = requestAnimationFrame(tick); }
            else if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf); }
        })).observe(el);
        frame(0);
        redrawers.push(() => { if (!on) frame(performance.now() / 1000); });
    }
    function scrollToId(id) {
        const t = document.getElementById(id);
        if (t) t.scrollIntoView({ behavior: MOTION ? 'smooth' : 'auto', block: 'start' });
    }

    /* =========================================================
       NAVIGATION
       ========================================================= */
    function initNav() {
        const btn = $('#navMenuBtn'), ov = $('#navOverlay');
        if (btn && ov) {
            const set = open => {
                btn.setAttribute('aria-expanded', String(open));
                btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
                ov.setAttribute('aria-hidden', String(!open));
                document.body.style.overflow = open ? 'hidden' : '';
            };
            btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
            $$('a', ov).forEach(a => a.addEventListener('click', () => set(false)));
            document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
        }

        const links = $$('.nav-link');
        const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
        if (hasIO) {
            const io = new IntersectionObserver(entries => entries.forEach(e => {
                if (!e.isIntersecting) return;
                links.forEach(l => l.classList.remove('active'));
                const a = map.get(e.target.id);
                if (a) a.classList.add('active');
            }), { rootMargin: '-45% 0px -50% 0px' });
            map.forEach((a, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
        }

        $$('.gen-label').forEach(b => b.addEventListener('click', () => scrollToId('chapter-' + b.dataset.gen)));
    }

    function initGenPillTracking() {
        if (!hasIO) return;
        const pills = $$('.gen-label');
        const io = new IntersectionObserver(entries => entries.forEach(e => {
            if (!e.isIntersecting) return;
            const n = e.target.id.replace('chapter-', '');
            pills.forEach(p => p.classList.toggle('active', p.dataset.gen === n));
        }), { rootMargin: '-45% 0px -50% 0px' });
        $$('.chapter').forEach(c => io.observe(c));
    }

    /* =========================================================
       PORTAL HERO
       ========================================================= */
    const portal = { p: 0, lastIdx: -1 };

    function initPortal() {
        const hero = $('#portal');
        if (!hero) return;
        Object.assign(portal, {
            hero,
            stage: $('.portal-stage', hero),
            canvas: $('#signalFieldCanvas'),
            left: $('.portal-panel-left', hero),
            right: $('.portal-panel-right', hero),
            duo: $('.portal-duotone', hero),
            dA: $('.portal-dot-amber', hero),
            dT: $('.portal-dot-teal', hero),
            title: $('#portalTitle'),
            wire: $('[data-part="wire"]', hero),
            less: $('[data-part="less"]', hero),
            gen: $('#portalCurrentGen'),
            era: $('#portalCurrentEra'),
            br: $('.portal-metadata-br', hero),
            hint: $('.portal-scroll-hint', hero),
            parts: Array.from({ length: 70 }, () => ({
                x: Math.random(), y: Math.random(),
                vx: (Math.random() - 0.5) * 0.02, vy: (Math.random() - 0.5) * 0.02
            }))
        });
        if (portal.br) portal.br.setAttribute('aria-live', 'off');

        if (!MOTION) {
            portal.p = 1;
            applyPortal(1);
            drawField(0.85, 0);
            redrawers.push(() => drawField(0.85, 0));
            return;
        }
        runWhenVisible(portal.stage, t => drawField(portal.p, t));
        updatePortal();
    }

    function portalProgress() {
        const r = portal.hero.getBoundingClientRect();
        const range = portal.hero.offsetHeight - window.innerHeight;
        return range > 0 ? clamp(-r.top / range) : 0;
    }

    function updatePortal() {
        if (!portal.hero || !MOTION) return;
        portal.p = portalProgress();
        applyPortal(portal.p);
    }

    function applyPortal(p) {
        const open = easeInOut(clamp(p / 0.6));
        const tp = easeOut(clamp(p / 0.75));

        portal.left.style.transform = `translateX(${(-101 * open).toFixed(2)}%)`;
        portal.right.style.transform = `translateX(${(101 * open).toFixed(2)}%)`;
        portal.canvas.style.transform = `scale(${lerp(1.12, 1, open).toFixed(4)})`;
        portal.duo.style.opacity = (0.25 * open).toFixed(3);

        // The title grows AND tightens at the same time, while its halves part.
        portal.title.style.transform = `scale(${lerp(1, 1.15, tp).toFixed(4)})`;
        portal.title.style.letterSpacing = `${lerp(0.02, -0.03, tp).toFixed(4)}em`;
        portal.wire.style.transform = `translateX(${(-50 * tp).toFixed(2)}%)`;
        portal.less.style.transform = `translateX(${(50 * tp).toFixed(2)}%)`;

        const w = portal.stage.clientWidth, h = portal.stage.clientHeight;
        const dx = (w / 2 - 48) * open, dy = (h / 2 - 120) * open;
        portal.dA.style.transform = `translate(${-dx}px, ${-dy}px)`;
        portal.dT.style.transform = `translate(${dx}px, ${dy}px)`;
        if (portal.hint) portal.hint.style.visibility = p > 0.08 ? 'hidden' : 'visible';

        const idx = Math.min(GENERATIONS.length - 1, Math.floor(p * GENERATIONS.length));
        if (idx !== portal.lastIdx) {
            portal.lastIdx = idx;
            const g = GENERATIONS[idx];
            portal.gen.textContent = `${g.name} · ${g.status}`;
            portal.era.textContent = g.era;
            portal.br.classList.toggle('teal', isFuture(g));
        }
    }

    /* Signal field: one slow analog sine (1G) → square pulses (2G) → dense mixed waves (3G–5G)
       → teal particle mesh (6G/7G). The middle line is the accent. */
    function drawField(p, t) {
        const c = portal.canvas;
        if (!c) return;
        const { ctx, w, h } = fitCanvas(c);
        ctx.clearRect(0, 0, w, h);

        const gi = p * 6;
        const k = clamp(p / 0.8);
        const lines = Math.round(lerp(3, 18, k));
        const amp = h * lerp(0.07, 0.025, k);
        const freq = lerp(0.006, 0.06, k);
        const speed = lerp(0.6, 3, p);
        const digital = gi >= 0.8 && gi < 1.8;
        const meshA = clamp((p - 0.7) / 0.3);
        const waveA = 1 - meshA * 0.75;
        const midLine = Math.floor(lines / 2);

        for (let i = 0; i < lines; i++) {
            const y0 = h * (0.18 + 0.64 * (lines === 1 ? 0.5 : i / (lines - 1)));
            const mid = i === midLine;
            ctx.beginPath();
            for (let x = 0; x <= w; x += 3) {
                const ph = x * freq * (1 + i * 0.03) - t * speed + i * 0.7;
                let y = Math.sin(ph);
                if (digital) y = y >= 0 ? 1 : -1;
                else if (gi >= 1.8) y = 0.6 * Math.sin(ph) + 0.4 * Math.sin(ph * 2.7 + i);
                const env = 0.55 + 0.45 * Math.sin((x / w) * Math.PI);
                const py = y0 + y * amp * env;
                if (x === 0) ctx.moveTo(x, py); else ctx.lineTo(x, py);
            }
            if (mid) {
                ctx.strokeStyle = p > 0.75 ? C.tealInk : C.amber;
                ctx.globalAlpha = waveA;
                ctx.lineWidth = 1.6;
            } else {
                ctx.strokeStyle = `rgba(237,231,220,${(0.22 * waveA).toFixed(3)})`;
                ctx.globalAlpha = 1;
                ctx.lineWidth = 1;
            }
            ctx.stroke();
            ctx.globalAlpha = 1;
        }

        if (meshA > 0) {
            const pts = portal.parts.map(q => ({
                x: ((((q.x + q.vx * t) % 1) + 1) % 1) * w,
                y: ((((q.y + q.vy * t) % 1) + 1) % 1) * h
            }));
            ctx.lineWidth = 1;
            for (let i = 0; i < pts.length; i++) {
                for (let j = i + 1; j < pts.length; j++) {
                    const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
                    if (d < 120) {
                        ctx.strokeStyle = `rgba(90,154,162,${(meshA * 0.35 * (1 - d / 120)).toFixed(3)})`;
                        ctx.beginPath();
                        ctx.moveTo(pts[i].x, pts[i].y);
                        ctx.lineTo(pts[j].x, pts[j].y);
                        ctx.stroke();
                    }
                }
            }
            ctx.fillStyle = `rgba(90,154,162,${(meshA * 0.9).toFixed(3)})`;
            pts.forEach(q => { ctx.beginPath(); ctx.arc(q.x, q.y, 1.6, 0, Math.PI * 2); ctx.fill(); });
        }
    }

    /* =========================================================
       STATEMENT FOLD
       ========================================================= */
    function initStatement() {
        const vals = $$('.stat-value[data-stat]');
        const parse = raw => {
            const m = String(raw).match(/^([^\d]*)([\d,.]+)(.*)$/);
            if (!m) return { pre: '', n: 0, suf: String(raw) };
            const suf = /[a-z]/i.test(m[3]) ? '' : m[3]; // keep symbols like ×, drop words
            return { pre: m[1], n: parseFloat(m[2].replace(/,/g, '')), suf };
        };
        const fmt = n => Math.round(n).toLocaleString('en-US');
        const finalText = el => { const d = parse(STATS[el.dataset.stat]); return d.pre + fmt(d.n) + d.suf; };

        if (!MOTION || !hasIO) { vals.forEach(el => { el.textContent = finalText(el); }); return; }

        vals.forEach(el => { const d = parse(STATS[el.dataset.stat]); el.textContent = d.pre + '0' + d.suf; });
        const io = new IntersectionObserver(entries => entries.forEach(e => {
            if (!e.isIntersecting) return;
            io.unobserve(e.target);
            const el = e.target, d = parse(STATS[el.dataset.stat]);
            const t0 = performance.now(), dur = 1600;
            const step = now => {
                const k = easeOut(clamp((now - t0) / dur));
                el.textContent = d.pre + fmt(d.n * k) + d.suf;
                if (k < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        }), { threshold: 0.4 });
        vals.forEach(v => io.observe(v));
    }

    function updateStatement() {
        if (!MOTION) return;
        const s = $('.statement-spectrum'), sec = $('#statement');
        if (!s || !sec) return;
        const r = sec.getBoundingClientRect();
        const k = clamp((window.innerHeight - r.top) / (window.innerHeight + r.height));
        s.style.transform = `translateY(${lerp(60, -60, k).toFixed(1)}px) rotate(${lerp(-40, 80, k).toFixed(1)}deg)`;
    }

    /* =========================================================
       DECK
       ========================================================= */
    const kp = (x0, y0, cols, rows, dx, dy) => {
        let s = '';
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) s += `<circle cx="${x0 + c * dx}" cy="${y0 + r * dy}" r="1"/>`;
        return s;
    };
    const grid5G = (() => {
        let s = '';
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) s += `<rect x="${18 + c * 7}" y="${38 + r * 7}" width="4" height="4"/>`;
        return s;
    })();
    const ART = {
        '1G': `<svg viewBox="0 0 120 70"><rect x="50" y="16" width="20" height="50" rx="3"/><line x1="65" y1="16" x2="65" y2="3"/><rect x="54" y="22" width="12" height="7"/>${kp(55, 36, 3, 4, 5, 6)}</svg>`,
        '2G': `<svg viewBox="0 0 120 70"><rect x="47" y="6" width="26" height="60" rx="9"/><rect x="51" y="13" width="18" height="15" rx="2"/>${kp(54, 38, 3, 4, 6, 6)}</svg>`,
        '3G': `<svg viewBox="0 0 120 70"><rect x="45" y="4" width="30" height="62" rx="6"/><rect x="49" y="10" width="22" height="32" rx="1"/>${kp(52, 50, 3, 2, 8, 7)}</svg>`,
        '4G': `<svg viewBox="0 0 120 70"><rect x="44" y="3" width="32" height="64" rx="6"/><rect x="47" y="9" width="26" height="50" rx="1"/><circle cx="60" cy="63" r="1.5"/><path d="M84 29a10 10 0 0 1 0 12M89 24a17 17 0 0 1 0 22M94 19a24 24 0 0 1 0 32"/></svg>`,
        '5G': `<svg viewBox="0 0 120 70">${grid5G}<path d="M32 36 L96 10 M32 36 L102 22 M32 36 L99 16"/><rect x="98" y="4" width="10" height="16" rx="2"/></svg>`,
        '6G': `<svg viewBox="0 0 120 70"><rect x="54" y="6" width="12" height="10"/><rect x="34" y="8" width="16" height="6"/><rect x="70" y="8" width="16" height="6"/><line x1="50" y1="11" x2="54" y2="11"/><line x1="66" y1="11" x2="70" y2="11"/><g stroke-dasharray="2 3"><line x1="60" y1="16" x2="20" y2="58"/><line x1="60" y1="16" x2="46" y2="54"/><line x1="60" y1="16" x2="72" y2="62"/><line x1="60" y1="16" x2="100" y2="56"/></g><path d="M20 58 L46 54 L72 62 L100 56"/><circle cx="20" cy="58" r="2"/><circle cx="46" cy="54" r="2"/><circle cx="72" cy="62" r="2"/><circle cx="100" cy="56" r="2"/></svg>`,
        '7G': `<svg viewBox="0 0 120 70"><circle cx="60" cy="35" r="26" stroke-dasharray="3 4"/><g stroke-dasharray="2 3"><line x1="38" y1="20" x2="60" y2="35"/><line x1="84" y1="24" x2="60" y2="35"/><line x1="42" y1="54" x2="60" y2="35"/><line x1="80" y1="52" x2="60" y2="35"/></g><circle cx="38" cy="20" r="2"/><circle cx="84" cy="24" r="2"/><circle cx="42" cy="54" r="2"/><circle cx="80" cy="52" r="2"/><circle cx="60" cy="35" r="3"/></svg>`
    };

    function initDeck() {
        const stack = $('#deckStack'), dotsEl = $('#deckDots'), live = $('#deckLive');
        if (!stack) return;

        const cards = GENERATIONS.map((g, i) => {
            const s = SHORT[g.name] || {};
            let art = ART[g.name] || '';
            if (isFuture(g)) art = art.replace('<svg ', '<svg style="stroke:#5A9AA2" ');
            const el = document.createElement('article');
            el.className = 'deck-card' + tealCls(g);
            el.dataset.index = i;
            el.setAttribute('aria-label', `${g.name}, ${g.era}, ${g.status.toLowerCase()}`);
            el.innerHTML = `
        <div class="deck-card-top">
          <div class="deck-card-gen${tealCls(g)}">${esc(g.name)}</div>
          <div class="deck-card-status${tealCls(g)}">${esc(g.status)}</div>
        </div>
        <div class="deck-card-era">${esc(g.era)}</div>
        <div class="deck-card-art" aria-hidden="true">${art}</div>
        <div class="deck-card-tech">${esc(g.specs.tech)}</div>
        <div class="deck-card-spec">
          ${[['Frequency', s.freq], ['Data rate', s.rate], ['Latency', s.lat], ['Access', s.access]].map(([l, v]) =>
                `<div class="deck-card-spec-item"><span class="deck-card-spec-label">${l}</span><span class="deck-card-spec-value">${esc(v)}</span></div>`).join('')}
        </div>
        <p class="deck-card-note"><strong>+</strong> ${esc(g.facts.advantages[0] || '')}<br><strong>−</strong> ${esc(g.facts.limitations[0] || '')}</p>
        <a class="deck-card-link" href="#chapter-${g.name}">Read chapter →</a>`;
            stack.appendChild(el);
            return el;
        });

        if (dotsEl) {
            dotsEl.innerHTML = GENERATIONS.map((g, i) =>
                `<button class="deck-dot${isFuture(g) ? ' gen-future' : ''}" role="tab" aria-label="Show ${g.name}" data-i="${i}"></button>`).join('');
        }
        const dots = dotsEl ? $$('.deck-dot', dotsEl) : [];

        let order = GENERATIONS.map((_, i) => i);
        let busy = false;
        const TRANS = 'transform .5s cubic-bezier(.2,.8,.2,1), opacity .35s ease';
        cards.forEach(c => { c.style.transition = MOTION ? TRANS : 'none'; });

        function layout() {
            order.forEach((ci, k) => {
                const c = cards[ci];
                c.style.zIndex = String(100 - k);
                c.style.opacity = k < 4 ? '1' : '0';
                c.style.pointerEvents = k === 0 ? 'auto' : 'none';
                c.style.transform = `translate(${k * 10}px, ${-k * 10}px) scale(${(1 - k * 0.045).toFixed(3)}) rotate(${k * 2}deg)`;
                c.setAttribute('aria-hidden', k === 0 ? 'false' : 'true');
                const link = $('.deck-card-link', c);
                if (link) link.tabIndex = k === 0 ? 0 : -1;
            });
            const top = order[0];
            dots.forEach((d, i) => { d.classList.toggle('active', i === top); d.setAttribute('aria-selected', String(i === top)); });
            const g = GENERATIONS[top];
            if (live) live.textContent = `${g.name}: ${g.era}, ${g.status.toLowerCase()}. ${g.specs.tech}.`;
        }

        function next(dir = 1) {
            if (busy) return;
            const top = cards[order[0]];
            if (!MOTION) { order.push(order.shift()); layout(); return; }
            busy = true;
            const w = stack.clientWidth;
            top.style.transition = 'transform .42s cubic-bezier(.4,0,.9,.6), opacity .42s ease';
            top.style.transform = `translate(${dir * w * 1.15}px, -40px) rotate(${dir * 24}deg)`;
            top.style.opacity = '0';
            setTimeout(() => {
                order.push(order.shift());
                top.style.transition = 'none';
                layout();
                void top.offsetWidth; // commit the back-of-stack position before re-enabling transitions
                top.style.transition = TRANS;
                busy = false;
            }, 420);
        }
        function prev() { if (busy) return; order.unshift(order.pop()); layout(); }
        function goTo(i) { if (busy) return; while (order[0] !== i) order.push(order.shift()); layout(); }

        dots.forEach(d => d.addEventListener('click', () => goTo(+d.dataset.i)));
        const startBtn = $('#deckStartBtn'), sixBtn = $('#deckJump6GBtn');
        if (startBtn) startBtn.addEventListener('click', () => { goTo(0); stack.focus({ preventScroll: true }); });
        if (sixBtn) sixBtn.addEventListener('click', () => { goTo(GENERATIONS.findIndex(g => g.name === '6G')); stack.focus({ preventScroll: true }); });
        stack.addEventListener('keydown', e => {
            if (e.key === 'ArrowRight') { e.preventDefault(); next(1); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
        });

        // Drag + throw
        let drag = null;
        stack.addEventListener('pointerdown', e => {
            if (busy || e.button > 0 || e.target.closest('a, button')) return;
            const top = cards[order[0]];
            if (!top.contains(e.target)) return;
            drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, el: top, id: e.pointerId };
            top.setPointerCapture(e.pointerId);
            top.style.transition = 'none';
        });
        stack.addEventListener('pointermove', e => {
            if (!drag || e.pointerId !== drag.id) return;
            drag.dx = e.clientX - drag.x;
            drag.dy = e.clientY - drag.y;
            drag.el.style.transform = `translate(${drag.dx}px, ${drag.dy * 0.35}px) rotate(${drag.dx * 0.06}deg) scale(1.02)`;
        });
        const end = e => {
            if (!drag || e.pointerId !== drag.id) return;
            const d = drag;
            drag = null;
            d.el.style.transition = MOTION ? TRANS : 'none';
            if (Math.abs(d.dx) > stack.clientWidth * 0.1) next(Math.sign(d.dx));
            else layout();
        };
        stack.addEventListener('pointerup', end);
        stack.addEventListener('pointercancel', end);

        layout();
    }

    /* =========================================================
       CHAPTERS + DEMOS
       ========================================================= */
    function scaffold(root, { title, caption, controls = '', readout = true, stageHeight = 260 }) {
        root.innerHTML = `
      <div class="demo-title">${title}</div>
      <p class="demo-caption">${caption}</p>
      <div class="demo-stage"></div>
      <div class="demo-controls">${controls}</div>
      ${readout ? '<div class="demo-readout" aria-live="polite"></div>' : ''}`;
        const stage = $('.demo-stage', root);
        stage.style.flex = 'none';
        stage.style.height = stageHeight + 'px';
        return { stage, controls: $('.demo-controls', root), readout: $('.demo-readout', root) };
    }
    function addCanvas(stage, label) {
        const c = document.createElement('canvas');
        c.setAttribute('role', 'img');
        c.setAttribute('aria-label', label);
        stage.appendChild(c);
        return c;
    }
    function pressGroup(container, sel, onPick) {
        const btns = $$(sel, container);
        btns.forEach(b => b.addEventListener('click', () => {
            btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
            onPick(b);
        }));
        return btns;
    }

    const DEMOS = {
        /* ---------- 1G: analog voice is readable ---------- */
        eavesdrop(root) {
            const { stage, controls, readout } = scaffold(root, {
                title: 'Demo · Eavesdrop',
                caption: '1G carried your voice as an analog FM signal. Anyone with a radio scanner tuned to the channel could listen. Switch to 2G to see what digital encryption changed.',
                controls: '<button class="demo-btn" data-mode="analog" aria-pressed="true">Analog · 1G</button><button class="demo-btn" data-mode="digital" aria-pressed="false">Digital · 2G</button>'
            });
            const c = addCanvas(stage, 'Signal view');
            const bits = Array.from({ length: 400 }, () => (Math.random() > 0.5 ? 1 : 0));
            let mode = 'analog';

            const setText = () => {
                c.setAttribute('aria-label', mode === 'analog' ? 'Smooth analog voice waveform' : 'Random-looking stream of encrypted bits');
                readout.innerHTML = mode === 'analog'
                    ? 'Scanner output: <strong>“…meet me at the station at six…”</strong>, fully readable'
                    : 'Scanner output: <strong>01101001 11010010 00111…</strong>, ciphertext, unreadable without the key';
            };

            function draw(t) {
                const { ctx, w, h } = fitCanvas(c);
                ctx.clearRect(0, 0, w, h);
                ctx.font = MONO;
                ctx.fillStyle = C.sec;
                ctx.fillText(mode === 'analog' ? 'FM VOICE · READABLE BY ANY SCANNER' : 'ENCRYPTED BITSTREAM · GSM A5 CIPHER', 12, 20);
                const mid = h / 2 + 8;
                ctx.strokeStyle = C.hair;
                ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(w, mid); ctx.stroke();

                if (mode === 'analog') {
                    ctx.strokeStyle = C.amber;
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    for (let x = 0; x <= w; x += 2) {
                        const env = 0.5 + 0.5 * Math.sin(x * 0.012 - t * 1.3);
                        const y = mid + Math.sin(x * 0.09 - t * 6) * h * 0.28 * env + Math.sin(x * 0.23 - t * 9) * h * 0.05;
                        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                    }
                    ctx.stroke();
                } else {
                    const bw = 8, shift = t * 12, off = Math.floor(shift), frac = shift - off;
                    ctx.strokeStyle = C.ink;
                    ctx.lineWidth = 1.4;
                    ctx.beginPath();
                    let prevY = null;
                    for (let k = 0; k * bw <= w + bw; k++) {
                        const b = bits[(k + off) % bits.length];
                        const y = b ? mid - h * 0.22 : mid + h * 0.22;
                        const x = k * bw - frac * bw;
                        if (prevY === null) ctx.moveTo(x, y); else { ctx.lineTo(x, prevY); ctx.lineTo(x, y); }
                        ctx.lineTo(x + bw, y);
                        prevY = y;
                    }
                    ctx.stroke();
                }
                ctx.lineWidth = 1;
            }

            pressGroup(controls, '.demo-btn', b => { mode = b.dataset.mode; setText(); if (!MOTION) draw(0); });
            setText();
            runWhenVisible(c, draw);
        },

        /* ---------- 2G: SMS segmentation + GSM/GPRS/EDGE ---------- */
        sms(root) {
            root.innerHTML = `
        <div class="demo-title">Demo · 160 characters</div>
        <p class="demo-caption">The first SMS, sent in December 1992, read “Merry Christmas”. One GSM text holds 160 characters (7-bit alphabet). Longer texts are split into 153-character parts; characters outside the GSM alphabet, such as emoji, cut that to 70 / 67.</p>
        <label class="visually-hidden" for="smsInput">Type an SMS</label>
        <textarea class="demo-sms-input" id="smsInput" maxlength="1000">Merry Christmas</textarea>
        <div class="demo-sms-counter" aria-live="polite"></div>
        <div class="demo-sms-segments"></div>
        <div class="demo-controls">
          <button class="demo-btn" data-bps="9600" aria-pressed="true">GSM · 9.6 kbps</button>
          <button class="demo-btn" data-bps="114000" aria-pressed="false">GPRS · ~114 kbps</button>
          <button class="demo-btn" data-bps="384000" aria-pressed="false">EDGE · ~384 kbps</button>
        </div>
        <div class="demo-readout" aria-live="polite"></div>`;
            const ta = $('.demo-sms-input', root), cnt = $('.demo-sms-counter', root);
            const segs = $('.demo-sms-segments', root), ro = $('.demo-readout', root);

            const update = () => {
                const chars = Array.from(ta.value);
                const uni = /[^\x00-\x7F]/.test(ta.value);
                const single = uni ? 70 : 160, part = uni ? 67 : 153;
                const n = chars.length;
                const size = n <= single ? single : part;
                const parts = [];
                for (let i = 0; i < n; i += size) parts.push(chars.slice(i, i + size).join(''));
                if (!parts.length) parts.push('');
                cnt.textContent = `${n} characters · ${parts.length} SMS · ${uni ? 'Unicode (UCS-2)' : 'GSM 7-bit'} · single-SMS limit ${single}`;
                segs.innerHTML = parts.slice(0, 6).map((p, i) =>
                    `<div class="demo-sms-segment">Part ${i + 1}/${parts.length} · ${esc(p) || '—'}</div>`).join('') +
                    (parts.length > 6 ? `<div class="demo-sms-segment">+ ${parts.length - 6} more parts</div>` : '');
            };
            const rate = bps => { ro.innerHTML = `Theoretical time to move 1 KB at ${fmtRate(bps)}: <strong>${fmtTime(8000 / bps)}</strong>`; };

            ta.addEventListener('input', update);
            pressGroup(root, '.demo-btn', b => rate(+b.dataset.bps));
            update();
            rate(9600);
        },

        /* ---------- 3G: page load at 3G / HSPA / HSPA+ ---------- */
        loading(root) {
            const { stage, controls, readout } = scaffold(root, {
                title: 'Demo · Loading the web',
                caption: 'The same 2 MB web page loaded at 3G’s original peak rate and after the HSPA and HSPA+ upgrades. Theoretical peak rates; real networks were slower.',
                controls: '<button class="demo-btn" data-bps="2e6" aria-pressed="true">3G · 2 Mbps</button><button class="demo-btn" data-bps="14.4e6" aria-pressed="false">HSPA · 14.4 Mbps</button><button class="demo-btn" data-bps="42e6" aria-pressed="false">HSPA+ · 42 Mbps</button><button class="demo-btn" data-reload>Reload ↻</button>'
            });
            readout.setAttribute('aria-live', 'off');
            const c = addCanvas(stage, 'Mock web page loading progressively');
            const PAGE_MB = 2;
            let bps = 2e6, start = performance.now();
            const total = () => (PAGE_MB * 8e6) / bps;
            const blocks = [
                [0, 0, 1, 0.1, 'bar'], [0.06, 0.16, 0.55, 0.07, 'text'], [0.06, 0.27, 0.88, 0.3, 'img'],
                [0.06, 0.62, 0.88, 0.035, 'text'], [0.06, 0.68, 0.8, 0.035, 'text'], [0.06, 0.74, 0.84, 0.035, 'text'],
                [0.06, 0.82, 0.4, 0.08, 'btn']
            ];

            function draw() {
                const { ctx, w, h } = fitCanvas(c);
                ctx.clearRect(0, 0, w, h);
                const el = (performance.now() - start) / 1000;
                const p = MOTION ? clamp(el / total()) : 1;
                const pw = Math.min(w - 24, 320), ph = h - 40, px = (w - pw) / 2, py = 12;
                ctx.strokeStyle = C.hair;
                ctx.strokeRect(px + 0.5, py + 0.5, pw, ph);

                blocks.forEach((b, i) => {
                    const loaded = p >= (i + 1) / blocks.length;
                    const x = px + b[0] * pw, y = py + b[1] * ph, bw = b[2] * pw, bh = b[3] * ph;
                    if (loaded) {
                        ctx.fillStyle = b[4] === 'img' ? 'rgba(232,145,60,0.25)' : b[4] === 'bar' ? 'rgba(237,231,220,0.12)' : 'rgba(237,231,220,0.35)';
                        ctx.fillRect(x, y, bw, bh);
                        if (b[4] === 'img') {
                            ctx.strokeStyle = C.amber;
                            ctx.beginPath();
                            ctx.moveTo(x, y + bh); ctx.lineTo(x + bw * 0.35, y + bh * 0.45); ctx.lineTo(x + bw * 0.6, y + bh * 0.75);
                            ctx.lineTo(x + bw * 0.8, y + bh * 0.35); ctx.lineTo(x + bw, y + bh);
                            ctx.stroke();
                        }
                    } else {
                        ctx.setLineDash([3, 4]);
                        ctx.strokeStyle = C.hair;
                        ctx.strokeRect(x + 0.5, y + 0.5, bw, bh);
                        ctx.setLineDash([]);
                    }
                });

                ctx.fillStyle = C.hair; ctx.fillRect(px, h - 18, pw, 2);
                ctx.fillStyle = C.amber; ctx.fillRect(px, h - 18, pw * p, 2);
                readout.innerHTML = `${(PAGE_MB * p).toFixed(2)} / ${PAGE_MB} MB · ${p < 1 ? 'loading…' : 'loaded in'} <strong>${fmtTime(p < 1 ? el : total())}</strong> at ${fmtRate(bps)}`;
            }

            pressGroup(controls, '.demo-btn[data-bps]', b => { bps = +b.dataset.bps; start = performance.now(); if (!MOTION) draw(); });
            $('[data-reload]', controls).addEventListener('click', () => { start = performance.now(); if (!MOTION) draw(); });
            runWhenVisible(c, draw);
        },

        /* ---------- 4G: OFDM subcarriers + MIMO streams ---------- */
        ofdm(root) {
            const { stage, controls, readout } = scaffold(root, {
                title: 'Demo · OFDM + MIMO',
                caption: 'OFDMA splits a channel into many narrow subcarriers. They overlap yet don’t interfere: each one peaks exactly where every other one crosses zero (orthogonality). MIMO adds parallel spatial streams on top.',
                controls: '<label class="visually-hidden" for="ofdmRange">Number of subcarriers</label><input class="demo-range" id="ofdmRange" type="range" min="4" max="32" step="1" value="8"><button class="demo-btn" data-m="1" aria-pressed="true">MIMO 1×1</button><button class="demo-btn" data-m="2" aria-pressed="false">2×2</button><button class="demo-btn" data-m="4" aria-pressed="false">4×4</button>'
            });
            const c = addCanvas(stage, 'Overlapping OFDM subcarriers and MIMO streams');
            let n = 8, m = 1;

            function draw() {
                const { ctx, w, h } = fitCanvas(c);
                ctx.clearRect(0, 0, w, h);
                const base = h * 0.58, amp = h * 0.42, x0 = 20, x1 = w - 20;
                ctx.strokeStyle = C.hair;
                ctx.beginPath(); ctx.moveTo(x0, base); ctx.lineTo(x1, base); ctx.stroke();

                const df = (x1 - x0) / (n + 3);
                for (let k = 0; k < n; k++) {
                    const fc = x0 + df * (k + 2);
                    ctx.beginPath();
                    for (let x = x0; x <= x1; x += 1.5) {
                        const u = (x - fc) / df;
                        const s = Math.abs(u) < 1e-6 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u);
                        const y = base - s * amp;
                        if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                    }
                    ctx.strokeStyle = k % 2 ? 'rgba(237,231,220,0.5)' : C.amber;
                    ctx.lineWidth = 1.2;
                    ctx.stroke();
                    ctx.fillStyle = C.ink;
                    ctx.beginPath(); ctx.arc(fc, base - amp, 2, 0, Math.PI * 2); ctx.fill();
                }

                const sy = h * 0.74, sh = h * 0.2;
                ctx.font = MONO;
                ctx.lineWidth = 1.2;
                for (let s = 0; s < m; s++) {
                    const y = sy + (m === 1 ? sh / 2 : (s * sh) / (m - 1));
                    ctx.strokeStyle = s === 0 ? C.amber : 'rgba(237,231,220,0.6)';
                    ctx.beginPath(); ctx.moveTo(50, y); ctx.lineTo(w - 50, y); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(w - 56, y - 4); ctx.lineTo(w - 50, y); ctx.lineTo(w - 56, y + 4); ctx.stroke();
                }
                ctx.fillStyle = C.sec;
                ctx.fillText('TX', 18, sy + sh / 2 + 4);
                ctx.fillText('RX', w - 40, sy + sh / 2 + 4);
                ctx.lineWidth = 1;
                readout.innerHTML = `<strong>${n}</strong> subcarriers × <strong>${m}</strong> spatial stream${m > 1 ? 's' : ''} → up to <strong>${m}×</strong> the 1×1 data rate (ideal conditions)`;
            }

            $('#ofdmRange', root).addEventListener('input', e => { n = +e.target.value; draw(); });
            pressGroup(controls, '.demo-btn', b => { m = +b.dataset.m; draw(); });
            draw();
            redrawers.push(draw);
        },

        /* ---------- 5G: beamforming + eMBB / URLLC / mMTC ---------- */
        beamforming(root) {
            const { stage, controls, readout } = scaffold(root, {
                title: 'Demo · Beamforming',
                caption: 'A massive MIMO array shifts the timing of each antenna element so the signals add up in one direction. Drag the device (or focus the field and use the arrow keys): the beam follows it.',
                controls: '<button class="demo-btn" data-mode="embb" aria-pressed="true">eMBB</button><button class="demo-btn" data-mode="urllc" aria-pressed="false">URLLC</button><button class="demo-btn" data-mode="mmtc" aria-pressed="false">mMTC</button>',
                stageHeight: 280
            });
            const c = addCanvas(stage, 'Beamforming field. Use the arrow keys to move the device.');
            c.tabIndex = 0;
            c.style.touchAction = 'none';
            c.style.cursor = 'grab';

            const pos = { x: 0.72, y: 0.3 };
            let mode = 'embb';
            const sensors = Array.from({ length: 40 }, () => ({ x: 0.06 + Math.random() * 0.88, y: 0.08 + Math.random() * 0.6 }));
            const INFO = {
                embb: 'eMBB, enhanced mobile broadband. IMT-2020 targets: <strong>20 Gbps</strong> peak downlink, <strong>100 Mbps</strong> user-experienced.',
                urllc: 'URLLC, ultra-reliable low latency. IMT-2020 target: <strong>1 ms</strong> user-plane latency, for vehicles, robots and remote control.',
                mmtc: 'mMTC, massive machine-type communication. IMT-2020 target: <strong>1,000,000 devices/km²</strong> of low-power sensors.'
            };

            function draw(t) {
                const { ctx, w, h } = fitCanvas(c);
                ctx.clearRect(0, 0, w, h);
                const ax = w / 2, ay = h - 30, N = 8, sp = 10;
                ctx.font = MONO;

                ctx.fillStyle = C.ink;
                for (let i = 0; i < N; i++) ctx.fillRect(ax - ((N - 1) * sp) / 2 + i * sp - 2, ay, 4, 10);
                ctx.fillStyle = C.sec;
                ctx.textAlign = 'center';
                ctx.fillText('MASSIVE MIMO ARRAY', ax, h - 6);
                ctx.textAlign = 'left';

                if (mode === 'mmtc') {
                    sensors.forEach((s, i) => {
                        const sx = s.x * w, sy = s.y * h;
                        ctx.strokeStyle = 'rgba(237,231,220,0.08)';
                        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(sx, sy); ctx.stroke();
                        ctx.fillStyle = Math.sin(t * 3 + i) > 0.6 ? C.amber : C.sec;
                        ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fill();
                    });
                    ctx.fillStyle = C.sec;
                    ctx.fillText(`${sensors.length} SENSORS SHOWN`, 12, 18);
                    return;
                }

                const tx = pos.x * w, ty = pos.y * h;
                const ang = Math.atan2(tx - ax, ay - ty); // 0 = straight up
                const len = Math.hypot(tx - ax, ty - ay) + 30;
                const half = 0.11;
                const dir = a => [ax + Math.sin(a) * len, ay - Math.cos(a) * len];

                // main lobe
                ctx.fillStyle = 'rgba(232,145,60,0.10)';
                ctx.beginPath();
                ctx.moveTo(ax, ay);
                ctx.lineTo(...dir(ang - half));
                ctx.lineTo(...dir(ang + half));
                ctx.closePath();
                ctx.fill();

                // travelling wavefronts
                ctx.strokeStyle = C.amber;
                for (let k = 0; k < 5; k++) {
                    const r = (t * 70 + (k * len) / 5) % len;
                    if (r < 8) continue;
                    ctx.globalAlpha = 1 - r / len;
                    ctx.beginPath();
                    ctx.arc(ax, ay, r, ang - Math.PI / 2 - half, ang - Math.PI / 2 + half);
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;

                // faint side lobes
                ctx.strokeStyle = 'rgba(237,231,220,0.12)';
                [-0.7, 0.7].forEach(o => {
                    const a = ang + o;
                    ctx.beginPath(); ctx.moveTo(ax, ay);
                    ctx.lineTo(ax + Math.sin(a) * len * 0.35, ay - Math.cos(a) * len * 0.35);
                    ctx.stroke();
                });

                // device
                ctx.strokeStyle = C.ink;
                ctx.lineWidth = 1.4;
                if (mode === 'urllc') {
                    ctx.strokeRect(tx - 16, ty - 8, 32, 14);
                    ctx.beginPath(); ctx.arc(tx - 9, ty + 9, 3, 0, Math.PI * 2); ctx.stroke();
                    ctx.beginPath(); ctx.arc(tx + 9, ty + 9, 3, 0, Math.PI * 2); ctx.stroke();
                } else {
                    ctx.strokeRect(tx - 7, ty - 12, 14, 24);
                }
                ctx.lineWidth = 1;
                ctx.fillStyle = C.sec;
                ctx.fillText(`${mode === 'urllc' ? 'VEHICLE' : 'PHONE'} · BEAM ${Math.round((ang * 180) / Math.PI)}°`, 12, 18);
            }

            const setFromEvent = e => {
                const r = c.getBoundingClientRect();
                pos.x = clamp((e.clientX - r.left) / r.width, 0.05, 0.95);
                pos.y = clamp((e.clientY - r.top) / r.height, 0.08, 0.75);
                if (!MOTION) draw(0);
            };
            let dragging = false;
            c.addEventListener('pointerdown', e => { dragging = true; c.setPointerCapture(e.pointerId); c.style.cursor = 'grabbing'; setFromEvent(e); });
            c.addEventListener('pointermove', e => { if (dragging) setFromEvent(e); });
            const stop = () => { dragging = false; c.style.cursor = 'grab'; };
            c.addEventListener('pointerup', stop);
            c.addEventListener('pointercancel', stop);
            c.addEventListener('keydown', e => {
                const s = 0.04;
                const k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
                if (!k) return;
                e.preventDefault();
                pos.x = clamp(pos.x + k[0], 0.05, 0.95);
                pos.y = clamp(pos.y + k[1], 0.08, 0.75);
                if (!MOTION) draw(0);
            });

            pressGroup(controls, '.demo-btn', b => { mode = b.dataset.mode; readout.innerHTML = INFO[mode]; if (!MOTION) draw(0); });
            readout.innerHTML = INFO.embb;
            runWhenVisible(c, draw);
        },

        /* ---------- 6G: spectrum ruler ---------- */
        spectrum(root) {
            const { stage, controls, readout } = scaffold(root, {
                title: 'Demo · Spectrum ruler',
                caption: 'Each generation climbed higher up the radio spectrum to find wider channels. Solid amber bands are in use; dashed teal bands are 6G candidates still under study. Log scale, 0.5–300 GHz.',
                controls: '<label class="visually-hidden" for="specRange">Frequency</label><input class="demo-range" id="specRange" type="range" min="0" max="1000" value="560">',
                stageHeight: 300
            });
            const c = addCanvas(stage, 'Radio spectrum from 0.5 to 300 GHz with bands used by each generation');
            const FMIN = 0.5, FMAX = 300, L = Math.log10(FMAX / FMIN);
            const BANDS = [
                ['1G', [[0.8, 0.9]], 'analog cellular'],
                ['2G', [[0.85, 0.96], [1.71, 1.99]], 'GSM 850/900/1800/1900'],
                ['3G', [[1.9, 2.2]], 'UMTS core band'],
                ['4G', [[0.7, 2.6]], 'LTE bands, approx.'],
                ['5G', [[0.5, 7.125], [24.25, 52.6]], 'FR1 sub-7 GHz · FR2 mmWave'],
                ['6G', [[7, 24], [100, 300]], 'candidate, under study']
            ];
            let v = 560;
            const fOf = val => FMIN * Math.pow(10, (L * val) / 1000);
            const range = $('#specRange', root);

            function draw() {
                const { ctx, w, h } = fitCanvas(c);
                ctx.clearRect(0, 0, w, h);
                const x0 = 40, x1 = w - 14;
                const X = f => x0 + ((x1 - x0) * Math.log10(f / FMIN)) / L;
                const rowH = (h - 50) / BANDS.length;
                ctx.font = MONO;

                const ticks = w < 420 ? [0.5, 1, 5, 10, 50, 100, 300] : [0.5, 1, 2, 5, 10, 20, 50, 100, 300];
                ctx.textAlign = 'center';
                ticks.forEach(f => {
                    const x = X(f);
                    ctx.strokeStyle = C.hair;
                    ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x, h - 30); ctx.stroke();
                    ctx.fillStyle = C.sec;
                    ctx.fillText(f === 300 ? '300 GHz' : String(f), x, h - 14);
                });
                ctx.textAlign = 'left';

                BANDS.forEach(([name, ranges], i) => {
                    const y = 14 + i * rowH, bh = Math.max(6, rowH * 0.45);
                    const fut = name === '6G';
                    ctx.fillStyle = fut ? C.tealInk : C.ink;
                    ctx.fillText(name, 6, y + bh / 2 + 4);
                    ranges.forEach(([a, b]) => {
                        const xa = X(Math.max(a, FMIN)), xb = X(Math.min(b, FMAX));
                        if (fut) {
                            ctx.setLineDash([4, 3]);
                            ctx.strokeStyle = C.tealInk;
                            ctx.strokeRect(xa + 0.5, y + 0.5, Math.max(2, xb - xa), bh);
                            ctx.setLineDash([]);
                        } else {
                            ctx.fillStyle = 'rgba(232,145,60,0.55)';
                            ctx.fillRect(xa, y, Math.max(2, xb - xa), bh);
                        }
                    });
                });

                const f = fOf(v), xc = X(f);
                ctx.strokeStyle = C.ink;
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(xc, 6); ctx.lineTo(xc, h - 30); ctx.stroke();
                ctx.lineWidth = 1;

                const hits = BANDS.filter(b => b[1].some(([a, bb]) => f >= a && f <= bb));
                const fs = f < 1 ? `${Math.round(f * 1000)} MHz` : `${f < 10 ? f.toFixed(2) : f.toFixed(1)} GHz`;
                range.setAttribute('aria-valuetext', fs);
                readout.innerHTML = `At <strong>${fs}</strong>: ${hits.length ? hits.map(b => `${b[0]} (${b[2]})`).join(', ') : 'no generation in this chart uses this range'}`;
            }

            range.addEventListener('input', e => { v = +e.target.value; draw(); });
            draw();
            redrawers.push(draw);
        },

        /* ---------- 7G: speculation board ---------- */
        speculation(root) {
            const { stage } = scaffold(root, {
                title: 'Demo · Speculation board',
                caption: 'No standard, framework or timeline exists for 7G. These ideas come from research and futurist discussion. Select one to read why it is still speculation.',
                readout: false,
                stageHeight: 300
            });
            root.querySelector('.demo-controls').remove();
            const NODES = [
                { x: 25, y: 18, label: 'Space-air-ground-sea networks', note: 'Speculative: one network spanning satellites, high-altitude platforms, ground cells and maritime links. 6G research on non-terrestrial networks is only a first step.' },
                { x: 75, y: 18, label: 'Quantum communication', note: 'Speculative: quantum key distribution can make eavesdropping detectable. Scaling it to a mobile network is an open research problem.' },
                { x: 25, y: 82, label: 'Brain–computer interfaces', note: 'Speculative: brain–computer interfaces exist in labs and medical trials. Connecting them to public networks raises major safety, ethics and privacy questions.' },
                { x: 75, y: 82, label: 'Ambient intelligence', note: 'Speculative: everyday surfaces that sense and communicate. Low-power “ambient IoT” is being studied today, but a world built from it is decades of guesswork away.' }
            ];
            stage.innerHTML =
                `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style="position:absolute;inset:0">
          ${NODES.map(n => `<line x1="50" y1="50" x2="${n.x}" y2="${n.y}" stroke="${C.tealInk}" stroke-width="1" stroke-dasharray="3 4" vector-effect="non-scaling-stroke" opacity="0.6"/>`).join('')}
        </svg>
        <div class="spec-node" aria-hidden="true" style="left:50%;top:50%;transform:translate(-50%,-50%)">7G ?</div>
        ${NODES.map((n, i) => `<button class="spec-node" data-i="${i}" style="left:${n.x}%;top:${n.y}%;transform:translate(-50%,-50%);max-width:44%;white-space:normal;text-align:center">${esc(n.label)}</button>`).join('')}`;
            const note = document.createElement('p');
            note.className = 'spec-note';
            note.setAttribute('aria-live', 'polite');
            note.textContent = 'Select an idea above. Remember: anything you read about 7G speeds or launch dates is guesswork.';
            root.appendChild(note);
            const btns = $$('button.spec-node', stage);
            btns.forEach(b => b.addEventListener('click', () => {
                btns.forEach(x => x.classList.toggle('active', x === b));
                note.textContent = NODES[+b.dataset.i].note;
            }));
        }
    };

    function initChapters() {
        const wrap = $('#chapters');
        if (!wrap) return;

        GENERATIONS.forEach((g, i) => {
            const tc = tealCls(g), s = SHORT[g.name] || {};
            const src = (g.chapterContent.sources || []).map(n => `<a class="src" href="#source-${n}">[${n}]</a>`).join(' ');
            const heads = g.status === 'ESTABLISHED'
                ? ['Advantages', 'Limitations', 'Applications']
                : g.status === 'PROJECTION'
                    ? ['Envisioned benefits', 'Open challenges', 'Envisioned uses']
                    : ['Speculative ideas', 'Why it stays speculative', 'Speculative uses'];
            const lists = [g.facts.advantages, g.facts.limitations, g.facts.applications].map((arr, k) =>
                `<div class="chapter-list"><h3 class="chapter-list-heading">${heads[k]}</h3><ul>${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('');
            const strip = [['Frequency', g.specs.frequency], ['Data rate', g.specs.dataRate], ['Latency', g.specs.latency], ['Access', g.specs.access], ['Core tech', g.specs.tech]]
                .map(([l, v]) => `<div class="spec-strip-item"><span class="spec-strip-label">${l}</span><span class="spec-strip-value">${esc(v)}</span></div>`).join('');
            const launch = g.launch.year
                ? `First launch ${g.launch.year}<br>${esc(g.launch.place)}<br>${esc(g.launch.who)}`
                : `${esc(g.launch.place)}<br>${esc(g.launch.who)}`;

            const art = document.createElement('article');
            art.className = 'chapter' + tc;
            art.id = 'chapter-' + g.name;
            art.setAttribute('aria-labelledby', 'chapter-title-' + g.name);
            art.innerHTML = `
        <div class="chapter-corners">
          <div class="chapter-corner chapter-corner-tl">Exhibit 0${i + 1} / 0${GENERATIONS.length}<br><span class="chapter-era">${esc(g.era)}</span></div>
          <div class="chapter-corner chapter-corner-tr">${launch}</div>
          <div class="chapter-corner chapter-corner-bl">${esc(s.freq)} · ${esc(s.rate)} · ${esc(s.lat)}</div>
          <div class="chapter-corner chapter-corner-br"><div><span class="status-tag${tc}">${esc(g.status)}</span></div><div>Sources ${src}</div></div>
        </div>
        <div class="chapter-content">
          <div class="chapter-left">
            <div class="chapter-gen-numeral${tc}" aria-hidden="true">${g.name}</div>
            <h2 class="chapter-title" id="chapter-title-${g.name}">${g.name}: ${esc(TITLES[g.name])}</h2>
            <p class="chapter-what-changed">${esc(g.chapterContent.whatChanged)}</p>
            <div class="chapter-lists">${lists}</div>
            <div class="chapter-spec-strip">${strip}</div>
          </div>
          <div class="chapter-right">
            <div class="chapter-demo${tc}" data-demo="${g.demo}"></div>
          </div>
        </div>`;
            wrap.appendChild(art);

            const fn = DEMOS[g.demo];
            if (fn) safe('demo ' + g.demo, () => fn($('.chapter-demo', art), g));
        });
    }

    /* =========================================================
       ROSTER
       ========================================================= */
    function initRoster() {
        const fWrap = $('#rosterFilters'), rows = $('#rosterRows');
        if (!rows) return;

        rows.innerHTML = GENERATIONS.map(g => {
            const s = SHORT[g.name] || {};
            const id = 'roster-acc-' + g.name;
            const pairs = [
                ['Frequency', g.specs.frequency],
                ['Latency', g.specs.latency],
                ['Access', g.specs.access],
                [g.launch.year ? 'First launch' : 'Status', g.launch.year ? `${g.launch.year} · ${g.launch.place} · ${g.launch.who}` : `${g.launch.place} · ${g.launch.who}`],
                ['Iconic handset', g.iconicHandset],
                [isFuture(g) ? 'Envisioned uses' : 'Applications', g.facts.applications.slice(0, 3).join(', ')]
            ];
            return `
        <div class="roster-item${tealCls(g)}" data-cat="${esc(g.category)}">
          <button class="roster-row" aria-expanded="false" aria-controls="${id}">
            <span class="roster-row-tech${tealCls(g)}">${esc(g.category)} · ${esc(g.status)}</span>
            <span class="roster-row-name">${g.name} — ${ROSTER_NAMES[g.name]}</span>
            <span class="roster-row-rate">${esc(s.rate)}</span>
            <span class="roster-row-toggle" aria-hidden="true">+</span>
          </button>
          <div class="roster-accordion" id="${id}">
            <div><div class="roster-accordion-content">
              ${pairs.map(([l, v]) => `<div><div class="roster-accordion-label">${l}</div><div class="roster-accordion-value">${esc(v)}</div></div>`).join('')}
            </div></div>
          </div>
        </div>`;
        }).join('');

        $$('.roster-row', rows).forEach(b => b.addEventListener('click', () => {
            const open = b.getAttribute('aria-expanded') !== 'true';
            b.setAttribute('aria-expanded', String(open));
            b.nextElementSibling.classList.toggle('open', open);
        }));

        if (fWrap) {
            fWrap.innerHTML = FILTERS.map((f, i) =>
                `<button class="roster-filter-btn${i === 0 ? ' active' : ''}" data-f="${f}" aria-pressed="${i === 0}">${f}</button>`).join('');
            const fbtns = $$('.roster-filter-btn', fWrap);
            fbtns.forEach(b => b.addEventListener('click', () => {
                fbtns.forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', String(x === b)); });
                const f = b.dataset.f;
                $$('.roster-item', rows).forEach(it => { it.hidden = f !== 'ALL' && it.dataset.cat !== f; });
            }));
        }
    }

    /* =========================================================
       COMPARE: milestones, matrix, duel, race, chart
       ========================================================= */
    function initMilestones() {
        const body = $('#milestonesBody');
        if (!body) return;
        let key = 'year', dir = 'asc';
        const gnum = g => parseInt(g, 10);
        const sortBtns = $$('#milestonesTable .sort-btn');

        function render() {
            const rows = [...MILESTONES].sort((a, b) => {
                const va = key === 'year' ? a.year : gnum(a.generation) * 10000 + a.year;
                const vb = key === 'year' ? b.year : gnum(b.generation) * 10000 + b.year;
                return dir === 'asc' ? va - vb : vb - va;
            });
            body.innerHTML = rows.map(m => {
                const fut = gnum(m.generation) >= 6 ? ' class="teal"' : '';
                return `<tr><td${fut}>${m.year}</td><td>${esc(m.event)}</td><td>${esc(m.place)}</td><td${fut}>${esc(m.generation)}</td></tr>`;
            }).join('');
            sortBtns.forEach(b => { if (b.dataset.sort === key) b.dataset.dir = dir; else delete b.dataset.dir; });
        }
        sortBtns.forEach(b => b.addEventListener('click', () => {
            if (key === b.dataset.sort) dir = dir === 'asc' ? 'desc' : 'asc';
            else { key = b.dataset.sort; dir = 'asc'; }
            render();
        }));
        render();
    }

    function initMatrix() {
        const table = $('#matrixTable'), tg = $('#matrixToggles');
        if (!table) return;
        const ROWS = [
            ['Status', g => g.status],
            ['Core tech', g => g.specs.tech],
            ['Access', g => g.specs.access],
            ['Frequency', g => g.specs.frequency],
            ['Data rate', g => g.specs.dataRate],
            ['Latency', g => g.specs.latency],
            ['Key use', g => g.facts.applications[0]]
        ];
        table.insertAdjacentHTML('beforeend',
            `<thead><tr><th scope="col">Attribute</th>${GENERATIONS.map(g => `<th scope="col" data-col="${g.name}"${isFuture(g) ? ' class="teal"' : ''}>${g.name}</th>`).join('')}</tr></thead>
       <tbody>${ROWS.map(([l, fn]) => `<tr><th scope="row">${l}</th>${GENERATIONS.map(g => `<td data-col="${g.name}"${isFuture(g) ? ' class="teal"' : ''}>${esc(fn(g))}</td>`).join('')}</tr>`).join('')}</tbody>`);

        if (!tg) return;
        tg.innerHTML = GENERATIONS.map(g =>
            `<button class="matrix-toggle-btn active${isFuture(g) ? ' gen-future' : ''}" data-col="${g.name}" aria-pressed="true">${g.name}</button>`).join('');
        const tbtns = $$('.matrix-toggle-btn', tg);
        tbtns.forEach(b => b.addEventListener('click', () => {
            const on = !b.classList.contains('active');
            if (!on && tbtns.filter(x => x.classList.contains('active')).length <= 1) return; // keep at least one
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
            $$(`[data-col="${b.dataset.col}"]`, table).forEach(cell => { cell.style.display = on ? '' : 'none'; });
        }));
    }

    function initDuel() {
        const a = $('#duelGen1'), b = $('#duelGen2'), view = $('#duelView');
        if (!a || !b || !view) return;
        const opts = GENERATIONS.map(g => `<option value="${g.name}">${g.name} · ${g.status.toLowerCase()}</option>`).join('');
        a.innerHTML = opts;
        b.innerHTML = opts;
        a.value = '4G';
        b.value = '5G';

        const panel = g => `
      <div class="duel-panel${tealCls(g)}">
        <div class="duel-panel-name">${g.name}</div>
        ${[['Era', g.era], ['Status', g.status], ['Core tech', g.specs.tech], ['Access', g.specs.access], ['Frequency', g.specs.frequency], ['Data rate', g.specs.dataRate], ['Latency', g.specs.latency]]
                .map(([l, v]) => `<div class="duel-panel-item"><span class="duel-panel-label">${l}</span><span class="duel-panel-value">${esc(v)}</span></div>`).join('')}
      </div>`;

        function render() {
            const ga = genByName(a.value), gb = genByName(b.value);
            const [lo, hi] = ga.id <= gb.id ? [ga, gb] : [gb, ga];
            let msg;
            if (ga === gb) msg = 'Pick two different generations to compare.';
            else if (!PEAKS[lo.name] || !PEAKS[hi.name]) msg = '7G has no defined data rate, so no speed comparison is possible.';
            else {
                const x = PEAKS[hi.name] / PEAKS[lo.name];
                const xs = x >= 100 ? Math.round(x).toLocaleString('en-US') : x >= 10 ? x.toFixed(0) : x.toFixed(1);
                msg = `${lo.name} → ${hi.name}: up to <strong>${xs}×</strong> peak data rate (${fmtRate(PEAKS[lo.name])} → ${fmtRate(PEAKS[hi.name])})` +
                    (hi.name === '6G' ? '. The 6G figure is a research target, not a standard.' : '');
            }
            view.innerHTML = panel(ga) + panel(gb) + `<div class="duel-multiplier">${msg}</div>`;
        }
        a.addEventListener('change', render);
        b.addEventListener('change', render);
        render();
    }

    function initRace() {
        const sl = $('#fileSizeSlider'), ro = $('#fileSizeReadout'), bars = $('#downloadRaceBars');
        if (!sl || !bars) return;
        sl.step = 'any';
        const MIN = 5, MAX = 100000, R = Math.log10(MAX / MIN);
        const mbOf = v => MIN * Math.pow(10, (R * v) / 100);
        const vOf = mb => (100 * Math.log10(mb / MIN)) / R;
        const gens = GENERATIONS.filter(g => PEAKS[g.name]);

        bars.innerHTML = gens.map(g => `
      <div class="race-bar${tealCls(g)}">
        <span class="race-bar-label">${g.name}</span>
        <div class="race-bar-visual"><div class="race-bar-fill${isFuture(g) ? ' projected' : ''}"></div></div>
        <span class="race-bar-time"></span>
      </div>`).join('') + `
      <div class="race-bar">
        <span class="race-bar-label" style="color:var(--muted)">7G</span>
        <div class="race-bar-visual"></div>
        <span class="race-bar-time" style="color:var(--muted)">not defined</span>
      </div>`;
        const fills = $$('.race-bar-fill', bars), times = $$('.race-bar-time', bars);
        const TMIN = -5, TMAX = 9; // log10 seconds shown across the bar width

        function update() {
            const mb = mbOf(+sl.value);
            const label = fmtSize(mb);
            if (ro) ro.textContent = label;
            sl.setAttribute('aria-valuetext', label);
            gens.forEach((g, i) => {
                const t = (mb * 8e6) / PEAKS[g.name];
                const k = clamp((Math.log10(t) - TMIN) / (TMAX - TMIN), 0.015, 1);
                fills[i].style.width = (k * 100).toFixed(2) + '%';
                times[i].textContent = fmtTime(t) + (isFuture(g) ? ' (projected)' : '');
            });
        }
        sl.addEventListener('input', update);
        $$('[data-preset-mb]').forEach(btn => btn.addEventListener('click', () => {
            sl.value = String(vOf(+btn.dataset.presetMb));
            update();
        }));
        sl.value = String(vOf(50));
        update();
    }

    function initChart() {
        const svg = $('#dataRateChart');
        if (!svg) return;
        const W = 1000, H = 400, m = { l: 96, r: 40, t: 34, b: 60 };
        const yMin = 3, yMax = 12; // log10 bits/s: 1 kbps … 1 Tbps
        const cw = (W - m.l - m.r) / (GENERATIONS.length - 1);
        const X = i => m.l + i * cw;
        const Y = v => m.t + (H - m.t - m.b) * (1 - (Math.log10(v) - yMin) / (yMax - yMin));
        const UNITS = ['1 kbps', '10 kbps', '100 kbps', '1 Mbps', '10 Mbps', '100 Mbps', '1 Gbps', '10 Gbps', '100 Gbps', '1 Tbps'];

        let s = '';
        for (let e = yMin; e <= yMax; e++) {
            const y = Y(Math.pow(10, e)).toFixed(1);
            s += `<line class="chart-grid" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/>`;
            s += `<text class="chart-axis-label" x="${m.l - 12}" y="${+y + 4}" text-anchor="end">${UNITS[e - yMin]}</text>`;
        }
        const pts = GENERATIONS.map((g, i) => (PEAKS[g.name] ? { g, i, x: X(i), y: Y(PEAKS[g.name]) } : null));
        const est = pts.filter(p => p && !isFuture(p.g));
        s += `<path class="chart-line" d="${est.map((p, k) => (k ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ')}"/>`;
        const p5 = pts.find(p => p && p.g.name === '5G'), p6 = pts.find(p => p && p.g.name === '6G');
        if (p5 && p6) s += `<path class="chart-line-projected" d="M${p5.x.toFixed(1)} ${p5.y.toFixed(1)} L${p6.x.toFixed(1)} ${p6.y.toFixed(1)}"/>`;
        pts.forEach(p => {
            if (!p) return;
            const f = isFuture(p.g);
            s += `<circle class="chart-point${f ? ' teal' : ''}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5"/>`;
            s += `<text class="chart-axis-label" x="${(f ? p.x + 4 : p.x).toFixed(1)}" y="${(p.y - 14).toFixed(1)}" text-anchor="${f ? 'end' : 'middle'}">${fmtRate(PEAKS[p.g.name])}${f ? ' (target)' : ''}</text>`;
        });
        GENERATIONS.forEach((g, i) => {
            s += `<text class="chart-gen-label" x="${X(i).toFixed(1)}" y="${H - m.b + 30}" text-anchor="middle"${isFuture(g) ? ' style="fill:#5A9AA2"' : ''}>${g.name}</text>`;
        });
        s += `<text class="chart-axis-label" x="${X(GENERATIONS.length - 1).toFixed(1)}" y="${Y(1e7).toFixed(1)}" text-anchor="middle">not defined</text>`;
        svg.innerHTML = s;

        const line = $('.chart-line', svg), proj = $('.chart-line-projected', svg);
        if (MOTION && hasIO && line && line.getTotalLength) {
            const len = line.getTotalLength();
            line.style.strokeDasharray = String(len);
            line.style.strokeDashoffset = String(len);
            if (proj) proj.style.opacity = '0';
            const io = new IntersectionObserver(entries => {
                if (!entries[0].isIntersecting) return;
                io.disconnect();
                line.style.transition = 'stroke-dashoffset 1.6s ease';
                line.style.strokeDashoffset = '0';
                if (proj) { proj.style.transition = 'opacity .6s ease 1.5s'; proj.style.opacity = '1'; }
            }, { threshold: 0.35 });
            io.observe(svg);
        }
    }

    /* =========================================================
       FUTURES + QUIZ
       ========================================================= */
    function initFutures() {
        const fill = (id, arr) => { const el = document.getElementById(id); if (el) el.innerHTML = arr.map(x => `<li>${esc(x)}</li>`).join(''); };
        const g6 = genByName('6G'), g7 = genByName('7G');
        if (g6) {
            fill('futures6GEnvisioned', g6.facts.applications);
            fill('futures6GBodies', [
                'ITU-R: IMT-2030 framework (Recommendation M.2160, 2023)',
                '3GPP: 6G studies from Release 20, with specifications in later releases',
                'National programmes, e.g. India’s Bharat 6G Vision (2023)'
            ]);
            fill('futures6GTargets', [
                `Peak data rate: ${g6.specs.dataRate}`,
                `Latency: ${g6.specs.latency}`,
                `Spectrum: ${g6.specs.frequency}`
            ]);
            fill('futures6GChallenges', g6.facts.limitations);
        }
        if (g7) {
            fill('futures7GIdeas', g7.facts.advantages);
            fill('futures7GLimits', g7.facts.limitations);
        }
    }

    const QUIZ = [
        ['5G’s ITU target peak downlink rate is 20 Gbps.', 'FACT', 'ITU’s IMT-2020 requirements set 20 Gbps as the 5G peak downlink target.'],
        ['6G will deliver 1 Tbps peak speeds.', 'PROJECTION', '~1 Tbps is a research target. No 6G standard has fixed it yet.'],
        ['The first GSM network launched in Finland in 1991.', 'FACT', 'Radiolinja opened the first GSM network in Finland in 1991.'],
        ['7G will use brain–computer interfaces.', 'PROJECTION', 'Pure speculation: no 7G standard, framework or timeline exists.'],
        ['LTE uses OFDMA on the downlink.', 'FACT', 'LTE uses OFDMA on the downlink and SC-FDMA on the uplink.'],
        ['6G commercial networks will launch in 2030.', 'PROJECTION', 'Around 2030 is widely expected, not guaranteed. The standards are still being written.']
    ];

    function initQuiz() {
        const wrap = $('#quizItems'), score = $('#quizScore');
        if (!wrap) return;
        let answered = 0, right = 0;
        wrap.innerHTML = QUIZ.map((q, i) => `
      <div class="quiz-item" data-i="${i}">
        <p class="quiz-item-text">${i + 1}. ${esc(q[0])}</p>
        <div class="quiz-item-controls" role="group" aria-label="Answer for statement ${i + 1}">
          <button class="quiz-btn" data-a="FACT">Fact</button>
          <button class="quiz-btn" data-a="PROJECTION">Projection</button>
        </div>
        <p class="quiz-result" aria-live="polite"></p>
      </div>`).join('');

        $$('.quiz-item', wrap).forEach(item => {
            const q = QUIZ[+item.dataset.i];
            const btns = $$('.quiz-btn', item);
            btns.forEach(b => b.addEventListener('click', () => {
                const ok = b.dataset.a === q[1];
                btns.forEach(x => {
                    x.disabled = true;
                    if (x.dataset.a === q[1]) x.classList.add('correct');
                    else if (x === b) x.classList.add('wrong');
                });
                item.classList.add('answered');
                $('.quiz-result', item).innerHTML = `<strong>${ok ? 'Correct' : 'Not quite'}: ${q[1] === 'FACT' ? 'Fact' : 'Projection'}.</strong> ${esc(q[2])}`;
                answered++;
                if (ok) right++;
                if (score) score.textContent = `Score: ${right} / ${answered}` + (answered === QUIZ.length ? `, all ${QUIZ.length} answered` : '');
            }));
        });
    }

    /* =========================================================
       SOURCES + CLOSE
       ========================================================= */
    function initSources() {
        const ol = $('#sourcesList');
        if (!ol) return;
        ol.innerHTML = SOURCES.map(s => `
      <li id="source-${s.id}">
        <span class="sources-list-num">${s.id}</span>
        <span class="sources-list-text">${esc(s.text)}</span>
        <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.url.replace(/^https?:\/\/(www\.)?/, ''))} ↗</a>
      </li>`).join('');
    }

    function initClose() {
        const back = $('#closeBackBtn'), srcBtn = $('#closeSourcesBtn');
        if (back) back.addEventListener('click', () => scrollToId('chapter-1G'));
        if (srcBtn) srcBtn.addEventListener('click', () => scrollToId('sources'));
    }

    /* =========================================================
       REVEALS (fire once, only when motion is allowed)
       ========================================================= */
    function initReveals() {
        if (!MOTION || !hasIO) return;
        const els = $$('.statement-heading, .statement-stats, .deck-left, .deck-right, .chapter-left, .chapter-right, .roster-item, .compare-subsection, .futures-panel, .futures-quiz, .sources-list li, .close-inner');
        const io = new IntersectionObserver(entries => entries.forEach(e => {
            if (!e.isIntersecting) return;
            e.target.classList.add('is-visible');
            io.unobserve(e.target);
        }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
        els.forEach(el => { el.classList.add('reveal'); io.observe(el); });
    }

    /* =========================================================
       SCROLL + RESIZE + BOOT
       ========================================================= */
    let ticking = false;
    let progressBar = null;
    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            ticking = false;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            if (progressBar) progressBar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0).toFixed(2) + '%';
            safe('portal', updatePortal);
            safe('statement', updateStatement);
        });
    }

    function init() {
        if (typeof GENERATIONS === 'undefined') {
            console.error('[WIRELESS] data.js did not load. Check that it is included before script.js.');
            return;
        }
        progressBar = $('#navProgress');

        safe('nav', initNav);
        safe('portal', initPortal);
        safe('statement', initStatement);
        safe('deck', initDeck);
        safe('chapters', initChapters);
        safe('gen pill', initGenPillTracking);
        safe('roster', initRoster);
        safe('milestones', initMilestones);
        safe('matrix', initMatrix);
        safe('duel', initDuel);
        safe('race', initRace);
        safe('chart', initChart);
        safe('futures', initFutures);
        safe('quiz', initQuiz);
        safe('sources', initSources);
        safe('close', initClose);
        safe('reveals', initReveals);

        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        window.addEventListener('resize', debounce(() => {
            safe('portal', updatePortal);
            redrawers.forEach(fn => safe('redraw', fn));
        }, 150));
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => redrawers.forEach(fn => safe('redraw', fn)));
        }
        // Chapters are rendered by JS, so re-apply a #chapter-… hash after rendering.
        if (location.hash) {
            const t = document.getElementById(location.hash.slice(1));
            if (t) setTimeout(() => t.scrollIntoView(), 60);
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();