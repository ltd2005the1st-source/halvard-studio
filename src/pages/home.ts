import type { Page } from '../lib/types';
import { gsap, ScrollTrigger, Draggable, ease, dur, standardReveals, magnetic } from '../lib/motion';
import { $, $$, esc, pad, ph, clamp } from '../lib/dom';
import { icon } from '../lib/icons';
import { asset } from '../lib/base';
import { prefersReduced, finePointer, isMobile } from '../lib/env';
import { lenis } from '../lib/scroll';
import { blueprint, type Blueprint } from '../components/blueprint';
import { projects, categories, articles, quote } from '../data';

/* The site runs on a fixed set of photographs (three per project, the journal covers, a few studio
   pictures). Home reuses them; this picks one by project and shot. */
type Shot = 'full' | 'pairA' | 'tall';
const shot = (slug: string, k: Shot): [string, [string, string]] => {
  const p = projects.find((x) => x.slug === slug)!;
  return [p.shots[k], p.tones];
};
const cover = (slug: string): [string, [string, string]] => {
  const a = articles.find((x) => x.slug === slug)!;
  return [a.image, a.tones];
};
/* The split-word transition: a small picture between "Drawn" and "built" grows to fill the screen,
   moving from pencil plan to model to concrete to the finished house as it goes. */
const splitShots: [string, [string, string]][] = [
  cover('why-we-still-draw-by-hand'),
  cover('the-north-light-problem'),
  cover('notes-on-board-marked-concrete'),
  shot('villa-naust', 'pairA'),
  shot('villa-naust', 'full'),
];
const typeShot: Record<string, [string, [string, string]]> = {
  Houses: shot('house-on-the-ridge', 'full'),
  Cultural: shot('pavilion-for-still-water', 'pairA'),
  Hospitality: shot('kiln-hotel', 'pairA'),
  Restoration: shot('the-lime-house', 'full'),
  Workspace: shot('studio-ash', 'full'),
};
const wallShots: [string, [string, string]][] = [
  shot('fold-house', 'full'), shot('studio-ash', 'tall'), shot('kiln-hotel', 'full'), shot('the-lime-house', 'tall'),
  shot('house-on-the-ridge', 'full'), cover('lime-is-slow'), cover('fourteen-at-one-table'), shot('villa-naust', 'pairA'),
  shot('pavilion-for-still-water', 'tall'), cover('why-we-still-draw-by-hand'), shot('the-reading-room', 'tall'), cover('the-north-light-problem'),
  shot('kiln-hotel', 'tall'), cover('notes-on-board-marked-concrete'),
];

const featured = ['pavilion-for-still-water', 'kiln-hotel', 'the-lime-house'].map((s) => projects.find((p) => p.slug === s)!);
const principles = [
  { n: '1', h: 'Light', p: 'We plan every house around the shortest day of the year. Windows go where the low winter sun can reach deep into the rooms.', shot: shot('the-reading-room', 'tall') },
  { n: '2', h: 'Material', p: 'Timber, lime, brick and concrete, left as they are and allowed to age. We use few materials and choose them with the people who build.', shot: cover('notes-on-board-marked-concrete') },
  { n: '3', h: 'Time', p: 'We take on six or seven projects a year. A house usually takes three years from first visit to keys, and we come back one year after that.', shot: shot('fold-house', 'full') },
];
const verbs = ['Listen', 'Draw', 'Model', 'Build', 'Return'];

/* Hand-placed layout for the draggable wall: x, y, width (px on a 2600 x 1500 board), ratio */
const wallLayout: [number, number, number, string][] = [
  [120, 140, 420, '4/5'], [620, 60, 520, '3/2'], [1220, 180, 360, '1/1'], [1660, 80, 460, '4/5'], [2200, 220, 320, '3/2'],
  [80, 760, 520, '3/2'], [680, 520, 360, '4/5'], [1120, 640, 560, '16/9'], [1760, 700, 380, '1/1'], [2220, 640, 300, '4/5'],
  [300, 1140, 320, '1/1'], [720, 1060, 300, '3/2'], [1380, 1080, 420, '3/2'], [1940, 1140, 460, '16/9'],
];

const sun = (cls = '') => `<div class="sun ${cls}" aria-hidden="true"><div class="sun-patch"><div class="sun-glow"></div><div class="sun-pane"></div></div></div>`;

function render() {
  const src = (n: string) => `${asset('/hero/')}villa-${n}-1600.webp 1600w, ${asset('/hero/')}villa-${n}-2752.webp 2752w`;
  return `
  <section class="hero" id="hero">
    <div class="hero-stage" id="hero-stage" data-cursor="drag" data-cursor-label="Look">
      <img class="hero-photo" src="${asset('/hero/')}villa-full-1600.webp" srcset="${src('full')}" sizes="100vw" width="2752" height="1536" fetchpriority="high" decoding="async"
        alt="A three-storey villa in pale plaster with arched windows, terracotta roofs, planted terraces and palms, at golden hour">
      <img class="hero-chalk" src="${asset('/hero/')}villa-chalk-1600.webp" srcset="${src('chalk')}" sizes="100vw" width="2752" height="1536" decoding="async" alt="" aria-hidden="true">
      <canvas class="hero-gl" aria-hidden="true"></canvas>
    </div>
    <div class="hero-shade" aria-hidden="true"></div>
    <div class="hero-in">
      <div class="hero-copy">
        <h1 class="display hero-title" id="hero-title" aria-label="Drawn by hand, built to stay."><span class="hl"><span>Drawn by hand,</span></span><span class="hl"><span>built to stay.</span></span></h1>
        <div class="hero-row">
          <p class="lede hero-sub">Architecture and interiors from Copenhagen. Houses, pavilions, small hotels and restorations since 2011.</p>
          <a class="btn btn-light" href="/projects" data-magnetic>See the work ${icon.arrowRight}</a>
        </div>
      </div>
      <div class="hero-cap mono">
        <span class="hero-hint"><i aria-hidden="true"></i><span class="hint-fine">Move across the house to see the drawing under it</span><span class="hint-touch">Drag across the house</span></span>
        <button class="hero-toggle" id="hero-toggle" type="button" aria-pressed="false"><span class="ht-in"><span class="ht-a">Show the drawing</span><span class="ht-b" aria-hidden="true">Show the house</span></span></button>
      </div>
    </div>
  </section>

  <section class="statement section wrap">
    <p class="display d-m st-text" data-slide-words>We draw slowly, build carefully, and leave space for the day to do its work.</p>
    <div class="st-img st-a" data-parallax="-0.12">${ph(...shot('villa-naust', 'pairA'), '4/5', '', 'data-reveal-img')}</div>
    <div class="st-img st-b" data-parallax="0.14">${ph(...shot('the-lime-house', 'tall'), '1/1', 'light', 'data-reveal-img')}</div>
    <p class="st-note body-l" data-fade>Fourteen architects and interior architects at one long table on Strandgade. We take on six or seven projects a year, so each one gets the time it needs.</p>
  </section>

  <section class="split" id="split" aria-labelledby="split-h">
    <div class="split-pin">
      <h2 class="sr" id="split-h">Drawn, then built</h2>
      <div class="split-media" id="split-media" aria-hidden="true">
        ${splitShots.map((s, i) => `<div class="split-frame${i === splitShots.length - 1 ? ' is-last' : ''}" data-i="${i}">${ph(s[0], s[1], 'auto')}</div>`).join('')}
      </div>
      <span class="split-w split-l display" aria-hidden="true">Drawn</span>
      <span class="split-w split-r display" aria-hidden="true">built</span>
      <div class="split-over wrap">
        <p class="mono">Villa Naust, 2021 to 2024</p>
        <p class="display d-m split-line">Three years from the first pencil line to the keys.</p>
      </div>
    </div>
  </section>

  <section class="hgal" id="hgal" aria-label="Selected projects">
    <div class="hgal-head wrap">
      <h2 class="display d-m" data-reveal="lines">Selected projects</h2>
      <a class="link-u" href="/projects">All eight in the index ${icon.arrowRight}</a>
    </div>
    <div class="hgal-track" id="hgal-track">
      ${projects.map((p, i) => `
      <a class="hcard" href="/projects/${p.slug}" data-shared data-cursor="view">
        <div class="hcard-media">${ph(p.shots.full, p.tones, '3/2')}<span class="glint" aria-hidden="true"></span></div>
        <div class="hcard-meta"><span class="mono">${pad(i + 1)}</span><h3>${esc(p.title)}</h3><span class="hcard-loc">${esc(p.location)}, ${p.year}</span></div>
      </a>`).join('')}
    </div>
    <div class="hgal-foot wrap">
      <div class="hgal-bar"><i id="hgal-bar"></i></div>
      <p class="hgal-count mono" aria-hidden="true"><span class="roll"><span class="roll-in" id="hgal-roll">${projects.map((_, i) => `<span>${pad(i + 1)}</span>`).join('')}</span></span><span>/ 08</span></p>
    </div>
  </section>

  <section class="stack" id="stack" aria-label="Recent buildings">
    <h2 class="display d-m wrap stack-h" data-reveal="lines">Three recent buildings</h2>
    ${featured.map((p) => `
    <article class="stack-card">
      <div class="stack-inner">
        <a class="stack-media" href="/projects/${p.slug}" data-shared data-cursor="view" tabindex="-1" aria-hidden="true">${ph(p.shots.pairA, p.tones, '16/9')}</a>
        <div class="stack-text">
          <p class="mono">${esc(p.type)}, ${esc(p.location)}, ${p.year}</p>
          <h3 class="display d-l">${esc(p.title)}</h3>
          <p class="lede">${esc(p.lead)}</p>
          <a class="link-u" href="/projects/${p.slug}" data-shared>Read the project ${icon.arrowRight}</a>
        </div>
      </div>
    </article>`).join('')}
  </section>

  <section class="types section wrap" aria-labelledby="types-h">
    <h2 class="display d-m" id="types-h" data-reveal="lines">What we design</h2>
    <div class="types-row" id="types-row">
      ${categories.map((c, i) => {
        const n = projects.filter((p) => p.category === c.name).length;
        return `<a class="type${i === 0 ? ' is-open' : ''}" href="/projects?type=${c.name.toLowerCase()}" data-cursor="view" data-cursor-label="Filter">
          ${ph(...typeShot[c.name], 'auto')}
          <div class="type-txt"><h3>${c.name}</h3><span class="mono">${n} ${n === 1 ? 'project' : 'projects'}</span><p>${esc(c.line)}</p></div>
        </a>`;
      }).join('')}
    </div>
  </section>

  <div class="night" id="night">
    <section class="principles section wrap" aria-labelledby="pr-h">
      <h2 class="display d-m pr-h" id="pr-h" data-reveal="lines">What every project starts from</h2>
      <div class="pr-cols" id="pr-cols">
        ${principles.map((p) => `
        <div class="pr" tabindex="0">
          <svg class="pr-num" viewBox="0 0 120 150" aria-hidden="true"><text x="4" y="138">${p.n}</text></svg>
          <h3 class="d-s display">${p.h}</h3>
          <p>${esc(p.p)}</p>
          ${ph(p.shot[0], p.shot[1], '3/1')}
        </div>`).join('')}
      </div>
    </section>
    <section class="process" aria-label="How we work">
      <div class="marquee" id="marquee" aria-label="${verbs.join(', ')}">
        <div class="mq-track" aria-hidden="true">${[0, 1, 2].map(() => `<div class="mq-set">${verbs.map((v) => `<span>${v}</span><i></i>`).join('')}</div>`).join('')}</div>
      </div>
      <p class="wrap process-note"><span>Listen, draw, model, build, return. Every project follows the same five steps, including the visit one year after you move in.</span> <a class="link-u" href="/studio#how">How we work ${icon.arrowRight}</a></p>
    </section>
  </div>

  <section class="wall section" aria-labelledby="wall-h">
    <div class="wrap wall-head">
      <h2 class="display d-m" id="wall-h" data-reveal="lines">From the site and the studio</h2>
      <p class="lede" data-fade>Finished rooms, card models, Friday review and a great deal of tracing paper. Drag to look around.</p>
    </div>
    <div class="wall-view" id="wall-view" data-cursor="drag">
      <div class="wall-board" id="wall-board">
        ${wallShots.map((w, i) => { const [x, y, wd, r] = wallLayout[i]; return `<div class="wall-tile" style="left:${x}px;top:${y}px;width:${wd}px" data-depth="${(0.4 + (i % 4) * 0.25).toFixed(2)}">${ph(w[0], w[1], r, i === 3 ? 'light' : '')}</div>`; }).join('')}
      </div>
    </div>
  </section>

  <section class="quote section wrap" aria-label="Client">
    <figure class="quote-fig">
      <div class="quote-img" data-parallax="-0.08">${ph(...shot('kiln-hotel', 'tall'), '4/5', '', 'data-reveal-img')}</div>
      <div class="quote-body">
        <blockquote class="display d-m" data-slide-words>“${esc(quote.text)}”</blockquote>
        <figcaption data-fade><strong>${esc(quote.name)}</strong><span>${esc(quote.role)}</span></figcaption>
      </div>
    </figure>
  </section>

  <section class="jt section wrap" aria-labelledby="jt-h">
    <div class="jt-head"><h2 class="display d-m" id="jt-h" data-reveal="lines">Journal</h2><a class="link-u" href="/journal">All entries ${icon.arrowRight}</a></div>
    <ul class="jt-list" id="jt-list">
      ${articles.slice(0, 3).map((a, i) => `
      <li><a class="jt-row" href="/journal/${a.slug}" data-i="${i}"><span class="mono">${esc(a.date)}</span><h3>${esc(a.title)}</h3><span class="jt-cat">${esc(a.category)}</span>${icon.arrowUpRight}</a><hr class="hairline"></li>`).join('')}
    </ul>
    <div class="jt-float" id="jt-float" aria-hidden="true">${articles.slice(0, 3).map((a) => ph(a.image, a.tones, '4/5')).join('')}</div>
  </section>

  <section class="cta" aria-labelledby="cta-h">
    ${sun('sun-cta')}
    <div class="wrap cta-in">
      <h2 class="display d-xl" id="cta-h" data-reveal="lines">Have a site in mind?</h2>
      <div class="cta-row">
        <p class="lede" data-fade>Tell us where it is and what you hope to build. Ingrid or Tomas will reply within a week.</p>
        <a class="btn big" href="/contact" data-magnetic>Start an enquiry ${icon.arrowRight}</a>
      </div>
    </div>
  </section>
  <div class="progress" aria-hidden="true"><i id="progress"></i></div>`;
}

/* ---------- interactions ---------- */

function sunFollow(section: HTMLElement, skew: number) {
  const patch = $('.sun-patch', section);
  if (!patch || prefersReduced()) return;
  const xTo = gsap.quickTo(patch, 'x', { duration: 1.6, ease: 'power3.out' });
  const yTo = gsap.quickTo(patch, 'y', { duration: 1.6, ease: 'power3.out' });
  const rTo = gsap.quickTo(patch, 'skewX', { duration: 1.6, ease: 'power3.out' });
  let r = section.getBoundingClientRect();
  section.addEventListener('pointerenter', () => { r = section.getBoundingClientRect(); });
  section.addEventListener('pointermove', (e) => {
    const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
    xTo(nx * -90); yTo(ny * -50); rTo(skew + nx * 8);
  });
}

let bp: Blueprint | null = null;

function hero(root: HTMLElement) {
  const sec = $('#hero', root)!, stage = $('#hero-stage', sec)!, toggle = $('#hero-toggle', sec)!;
  bp = blueprint(stage);
  toggle.addEventListener('click', () => {
    const on = toggle.getAttribute('aria-pressed') !== 'true';
    toggle.setAttribute('aria-pressed', String(on));
    bp?.showDrawing(on);
  });
  const cta = $('.cta', root);
  if (cta) sunFollow(cta, 12);
  if (prefersReduced()) return () => { bp?.destroy(); bp = null; };
  const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom top', scrub: true } });
  tl.to(stage, { yPercent: 18, scale: 1.06, ease: 'none' }, 0)
    .to('.hero-copy', { yPercent: -30, opacity: 0.2, ease: 'none' }, 0)
    .to('.hero-shade', { opacity: 1.4, ease: 'none' }, 0);
  return () => { bp?.destroy(); bp = null; };
}

function splitScene(root: HTMLElement) {
  const sec = $('#split', root)!, pin = $('.split-pin', sec)!, media = $('#split-media', sec)!;
  const l = $('.split-l', sec)!, r = $('.split-r', sec)!, over = $('.split-over', sec)!;
  const frames = $$('.split-frame', sec), inners = $$('.split-frame .ph-in', sec);
  let shown = -1;
  const render = (p: number) => {
    const vw = pin.clientWidth, vh = pin.clientHeight;
    const w0 = vw < 768 ? vw * 0.3 : Math.min(vw * 0.16, 280), h0 = w0 * 1.22;
    const g = Math.pow(p, 1.7);                          // grows slowly at first, then opens up
    const w = w0 + (vw - w0) * g, h = h0 + (vh - h0) * g;
    media.style.clipPath = `inset(${(vh - h) / 2}px ${(vw - w) / 2}px)`;
    const gap = clamp(vw * 0.022, 14, 40);
    l.style.transform = `translate(calc(-100% - ${w / 2 + gap}px), -50%)`;
    r.style.transform = `translate(${w / 2 + gap}px, -50%)`;
    const idx = Math.min(frames.length - 1, Math.floor(p * frames.length * 1.2));
    if (idx !== shown) { frames.forEach((f, i) => f.classList.toggle('is-on', i <= idx)); shown = idx; }
    gsap.set(inners, { scale: 1.35 - 0.35 * g });
    const o = clamp((p - 0.84) / 0.12, 0, 1);
    over.style.opacity = String(o);
    over.style.transform = `translateY(${(1 - o) * 24}px)`;
    media.style.setProperty('--shade', String(o * 0.55));
  };
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const st = { p: 0 };
    render(0);
    gsap.to(st, {
      p: 1, ease: 'none', onUpdate: () => render(st.p),
      scrollTrigger: { trigger: sec, start: 'top top', end: () => `+=${innerHeight * (isMobile.matches ? 1.5 : 2.6)}`, pin: pin, scrub: 0.8, invalidateOnRefresh: true, onRefresh: () => render(st.p) },
    });
  });
  mm.add('(prefers-reduced-motion: reduce)', () => { render(1); });
}

function gallery(root: HTMLElement) {
  const sec = $('#hgal', root)!, track = $('#hgal-track', root)!;
  const cards = $$('.hcard', track), bar = $('#hgal-bar', root)!, roll = $('#hgal-roll', root)!;
  let last = -1;
  const setIndex = (i: number) => {
    if (i === last) return;
    last = i;
    gsap.to(roll, { yPercent: (-100 / cards.length) * i, duration: 0.6, ease: ease.architect });
  };
  // Card centres are measured once per refresh; each frame only adds the track offset.
  let centres: number[] = [];
  const measure = () => { const t0 = track.getBoundingClientRect().left; centres = cards.map((c) => { const r = c.getBoundingClientRect(); return r.left - t0 + r.width / 2; }); };
  const setters = cards.map((c) => ({ s: gsap.quickSetter(c, 'scale'), o: gsap.quickSetter(c, 'opacity'), x: gsap.quickSetter(c.querySelector('.ph-in'), 'xPercent') }));
  const update = (left?: number) => {
    const mid = innerWidth / 2;
    if (!centres.length) measure();
    const base = left ?? track.getBoundingClientRect().left;
    let best = 0, bestD = Infinity;
    cards.forEach((_c, i) => {
      const d = (base + centres[i] - mid) / innerWidth;
      if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
      if (!prefersReduced()) {
        const k = clamp(1 - Math.abs(d) * 1.6, 0, 1), st = setters[i];
        st.s(0.9 + 0.1 * k); st.o(0.6 + 0.4 * k); st.x(clamp(d * -14, -10, 10));
      }
    });
    setIndex(best);
  };
  // glint: a patch of light that follows the pointer inside each card image
  cards.forEach((c) => {
    const m = c.querySelector('.hcard-media') as HTMLElement;
    m.addEventListener('pointermove', (e) => { const r = m.getBoundingClientRect(); m.style.setProperty('--mx', `${e.clientX - r.left}px`); m.style.setProperty('--my', `${e.clientY - r.top}px`); });
  });

  const mm = gsap.matchMedia();
  mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
    const distance = () => track.scrollWidth - innerWidth;
    let trackLeft = 0;
    ScrollTrigger.addEventListener('refreshInit', () => { centres = []; });
    gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: {
        trigger: sec, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
        onRefresh: () => { gsap.set(track, { x: 0 }); trackLeft = track.getBoundingClientRect().left; measure(); },
        onUpdate: (st) => { gsap.set(bar, { scaleX: st.progress }); update(trackLeft + Number(gsap.getProperty(track, 'x'))); },
      },
    });
    update();
  });
  mm.add('(max-width: 767px), (prefers-reduced-motion: reduce)', () => {
    const onScroll = () => { const max = track.scrollWidth - track.clientWidth; gsap.set(bar, { scaleX: max > 0 ? track.scrollLeft / max : 0 }); update(); };
    track.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => track.removeEventListener('scroll', onScroll);
  });
  if (!prefersReduced()) gsap.from(cards, { y: 80, autoAlpha: 0, immediateRender: false, duration: 1.2, stagger: 0.12, ease: ease.settle, scrollTrigger: { trigger: sec, start: 'top 70%' } });
}

function stack(root: HTMLElement) {
  if (prefersReduced() || isMobile.matches) return;   // phones get a plain list of cards, no pinned stack
  const cards = $$('.stack-card', root);
  cards.forEach((card, i) => {
    const inner = card.querySelector('.stack-inner')!;
    const media = card.querySelector('.ph-in')!;
    gsap.fromTo(media, { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'top top', scrub: true } });
    gsap.from(card.querySelectorAll('.stack-text > *'), { y: 40, opacity: 0, stagger: 0.08, duration: 1, ease: ease.settle, scrollTrigger: { trigger: card, start: 'top 40%' } });
    const next = cards[i + 1];
    if (!next) return;
    gsap.to(inner, { scale: 0.88, opacity: 0.35, '--dim': 0.3, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true } });
  });
}

function types(root: HTMLElement) {
  const row = $('#types-row', root)!;
  const items = $$('.type', row);
  const open = (el: HTMLElement) => items.forEach((x) => x.classList.toggle('is-open', x === el));
  items.forEach((el) => { el.addEventListener('pointerenter', () => open(el)); el.addEventListener('focus', () => open(el)); });
  if (prefersReduced()) return;
  gsap.from(items, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.2, stagger: 0.1, ease: ease.architect, scrollTrigger: { trigger: row, start: 'top 80%' } });
}

function night(root: HTMLElement) {
  const block = $('#night', root)!;
  ScrollTrigger.create({ trigger: block, start: 'top 55%', end: 'bottom 45%', onToggle: (st) => document.body.classList.toggle('inverted', st.isActive) });
  const cols = $$('.pr', root);
  if (prefersReduced()) return;
  cols.forEach((c, i) => {
    const text = c.querySelector('text')!;
    gsap.timeline({ scrollTrigger: { trigger: c, start: 'top 80%' }, delay: i * 0.15 })
      .fromTo(text, { strokeDashoffset: 700 }, { strokeDashoffset: 0, duration: 1.4, ease: ease.quiet })
      .from(c.querySelectorAll('h3, p'), { y: 30, opacity: 0, duration: 1, stagger: 0.1, ease: ease.settle }, 0.3)
      .from(c.querySelector('.ph'), { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.2, ease: ease.architect }, 0.4);
  });
}

function marquee(root: HTMLElement) {
  const mq = $('#marquee', root)!, track = $('.mq-track', mq)!;
  if (prefersReduced()) return;
  let x = 0, dir = 1, boost = 0, hoverK = 1, hoverTarget = 1, setW = 0, visible = false;
  const measure = () => { setW = (track.firstElementChild as HTMLElement).offsetWidth; };
  measure();
  window.addEventListener('resize', measure);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  io.observe(mq);
  mq.addEventListener('pointerenter', () => { hoverTarget = 0.2; });
  mq.addEventListener('pointerleave', () => { hoverTarget = 1; });
  const onLenis = (l: { velocity: number; direction: number }) => {
    if (l.direction) dir = l.direction;
    boost = Math.max(boost, Math.min(3, Math.abs(l.velocity) * 0.12));
  };
  lenis?.on('scroll', onLenis);
  const tick = (_t: number, dt: number) => {
    if (!visible || document.hidden || !setW) return;
    hoverK += (hoverTarget - hoverK) * 0.08;
    boost += (0 - boost) * 0.05;
    const speed = 60 * (1 + boost) * hoverK;
    x -= dir * speed * (dt / 1000);
    x = ((x % setW) - setW) % setW;
    track.style.transform = `translate3d(${x}px,0,0)`;
  };
  gsap.ticker.add(tick);
  return () => { gsap.ticker.remove(tick); io.disconnect(); window.removeEventListener('resize', measure); lenis?.off('scroll', onLenis); };
}

function photoWall(root: HTMLElement) {
  const view = $('#wall-view', root)!, board = $('#wall-board', root)!;
  const tiles = $$('.wall-tile', board);
  const center = () => isMobile.matches ? undefined : gsap.set(board, { x: -(board.offsetWidth - view.offsetWidth) / 2, y: -(board.offsetHeight - view.offsetHeight) / 2 });
  center();
  if (isMobile.matches) {
    // Phones: the wall becomes a swipe strip (native scrolling, snap), no drag physics.
    if (!prefersReduced()) gsap.from(tiles, { opacity: 0, y: 24, duration: 0.9, ease: ease.settle, stagger: 0.06, scrollTrigger: { trigger: view, start: 'top 85%' } });
    return;
  }
  const d = Draggable.create(board, { type: 'x,y', bounds: view, inertia: true, edgeResistance: 0.85, dragResistance: 0.05, zIndexBoost: false, cursor: 'grab', activeCursor: 'grabbing' })[0];
  if (!prefersReduced()) {
    gsap.from(tiles, { scale: 0.7, opacity: 0, duration: 1.2, ease: ease.settle, stagger: { each: 0.05, from: 'center' }, scrollTrigger: { trigger: view, start: 'top 75%' } });
    if (finePointer.matches) {
      const movers = tiles.map((t) => ({ x: gsap.quickTo(t, 'x', { duration: 1.2, ease: 'power3.out' }), y: gsap.quickTo(t, 'y', { duration: 1.2, ease: 'power3.out' }), k: Number(t.dataset.depth) }));
      let r = view.getBoundingClientRect();
      view.addEventListener('pointerenter', () => { r = view.getBoundingClientRect(); });
      view.addEventListener('pointermove', (e) => {
        if (d.isDragging || d.isThrowing) return;
        const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        movers.forEach((m) => { m.x(nx * -40 * m.k); m.y(ny * -30 * m.k); });
      });
    }
  }
  return () => d.kill();
}

function journalFloat(root: HTMLElement) {
  const list = $('#jt-list', root)!, float = $('#jt-float', root)!;
  const thumbs = $$('.ph', float);
  if (!finePointer.matches || prefersReduced()) return;
  let tx = 0, ty = 0, x = 0, y = 0, rot = 0, active = false;
  const tick = () => {
    const vx = tx - x;
    if (!active && Math.abs(vx) < 0.2 && Math.abs(ty - y) < 0.2 && Math.abs(rot) < 0.01) return;
    x += vx * 0.12; y += (ty - y) * 0.12;
    rot += (clamp(vx * 0.15, -6, 6) - rot) * 0.15;
    float.style.transform = `translate3d(${x}px,${y}px,0) rotate(${rot}deg)`;
  };
  gsap.ticker.add(tick);
  list.addEventListener('pointermove', (e) => { const r = root.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; });
  $$('.jt-row', list).forEach((row) => {
    row.addEventListener('pointerenter', (e) => {
      const r = root.getBoundingClientRect();
      if (!active) { x = tx = e.clientX - r.left; y = ty = e.clientY - r.top; }
      active = true;
      const i = Number(row.dataset.i);
      thumbs.forEach((t, j) => { t.style.zIndex = j === i ? '2' : '1'; });
      gsap.fromTo(thumbs[i], { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5, ease: ease.architect });
      gsap.to(float, { opacity: 1, scale: 1, duration: 0.5, ease: ease.settle });
    });
  });
  list.addEventListener('pointerleave', () => { active = false; gsap.to(float, { opacity: 0, scale: 0.8, duration: 0.4, ease: ease.quiet }); });
  return () => gsap.ticker.remove(tick);
}

function progress(root: HTMLElement) {
  const bar = $('#progress', root)!;
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (st) => gsap.set(bar, { scaleY: st.progress }) });
}

function setHeroInitial(root: HTMLElement) {
  if (prefersReduced()) return;
  gsap.set($$('.hero-title .hl > span', root), { yPercent: 110 });
  gsap.set('.hero-stage', { scale: 1.08 });
  gsap.set(['.hero-sub', '.hero-row .btn', '.hero-cap'], { opacity: 0, y: 20 });
}

export function homePage(): Page {
  return {
    title: 'Halvard Studio, architecture and interiors in Copenhagen',
    description: 'Halvard Studio is a 14-person architecture and interiors practice in Copenhagen. Private houses, cultural pavilions, small hotels and restorations since 2011.',
    label: 'Halvard Studio',
    render,
    mount(root) {
      setHeroInitial(root);
      const c0 = hero(root);
      standardReveals(root);
      splitScene(root);
      gallery(root);
      stack(root);
      types(root);
      night(root);
      progress(root);
      const c1 = marquee(root), c2 = photoWall(root), c3 = journalFloat(root), c4 = magnetic(root);
      return () => { c0(); c1?.(); c2?.(); c3?.(); c4(); document.body.classList.remove('inverted'); };
    },
    intro(root) {
      const tl = gsap.timeline()
        .to('.hero-stage', { scale: 1, duration: 3, ease: ease.settle }, 0);
      const reveal = bp?.intro(2.8);
      if (reveal) tl.add(reveal, 0.15);
      return tl
        .to($$('.hero-title .hl > span', root), { yPercent: 0, duration: dur.large, stagger: 0.08, ease: ease.settle }, 0.6)
        .to(['.hero-sub', '.hero-row .btn', '.hero-cap'], { opacity: 1, y: 0, duration: 1, stagger: 0.1, ease: ease.settle }, 0.9);
    },
  };
}

