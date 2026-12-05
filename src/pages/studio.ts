import type { Page } from '../lib/types';
import { gsap, ScrollTrigger, ease, standardReveals, magnetic } from '../lib/motion';
import { $, $$, esc, pad, ph } from '../lib/dom';
import { icon } from '../lib/icons';
import { prefersReduced } from '../lib/env';
import { stopScroll, startScroll } from '../lib/scroll';
import { team, timeline, process, awards, studio, projects, articles } from '../data';

const groupShot: [string, [string, string]] = ['The whole studio at the long table on Strandgade', ['#6E6A62', '#CFC8BA']];
const fromProject = (slug: string): [string, [string, string]] => { const p = projects.find((x) => x.slug === slug)!; return [p.shots.full, p.tones]; };
const fromArticle = (slug: string): [string, [string, string]] => { const a = articles.find((x) => x.slug === slug)!; return [a.image, a.tones]; };
/* One photograph per year, drawn from the site's shared set. 2014 is the only picture used just here. */
const timelineShot: [string, [string, string]][] = [
  fromArticle('why-we-still-draw-by-hand'),
  ['The summer house on Møn, finished in 2014', ['#5E6B58', '#D3CFBF']],
  fromArticle('fourteen-at-one-table'),
  fromProject('the-reading-room'),
  fromProject('pavilion-for-still-water'),
  groupShot,
];


function render() {
  return `
  <section class="st-head wrap">
    <h1 class="display d-l st-title" data-reveal="lines" data-now>Fourteen people at one long table in Copenhagen.</h1>
    <p class="lede" data-fade data-now data-delay="0.5">Halvard Studio was founded in 2011 by Ingrid Halvard and Tomas Rehn. We design private houses, rooms for the public, small hotels and restorations, mostly in Denmark and southern Sweden.</p>
  </section>
  <figure class="st-group">
    <div class="st-group-in" data-parallax="0.08">${ph(...groupShot, '21/9', '', 'data-reveal-img="center" data-now')}</div>
  </figure>

  <section class="how section wrap" id="how" aria-labelledby="how-h">
    <h2 class="display d-m" id="how-h" data-reveal="lines">How we work</h2>
    <div class="how-line" aria-hidden="true"><i id="how-fill"></i></div>
    <ol class="how-steps" id="how-steps">
      ${process.map((s, i) => `<li class="how-step" style="--i:${i}"><span class="how-dot" aria-hidden="true"></span><p class="mono">Step ${i + 1}</p><h3 class="display d-s">${s.verb}</h3><p>${esc(s.text)}</p></li>`).join('')}
    </ol>
  </section>

  <section class="tl" id="tl" aria-labelledby="tl-h">
    <div class="tl-pin wrap">
      <h2 class="sr" id="tl-h">Since 2011</h2>
      <div class="tl-year" aria-hidden="true">${[0, 1, 2, 3].map((d) => `<span class="odo"><span class="odo-in" data-d="${d}">${'0123456789'.split('').map((n) => `<span>${n}</span>`).join('')}</span></span>`).join('')}</div>
      <div class="tl-stage">
        ${timeline.map((t, i) => `
        <article class="tl-item${i === 0 ? ' is-on' : ''}" data-i="${i}">
          ${ph(...timelineShot[i], '4/5')}
          <div class="tl-txt"><p class="mono">${t.year}</p><h3 class="display d-s">${esc(t.title)}</h3><p>${esc(t.text)}</p></div>
        </article>`).join('')}
      </div>
      <div class="tl-ticks" aria-hidden="true">${timeline.map((t) => `<span>${t.year}</span>`).join('')}</div>
    </div>
  </section>

  <section class="team section wrap" aria-labelledby="team-h">
    <div class="team-head"><h2 class="display d-m" id="team-h" data-reveal="lines">The people</h2><p class="lede" data-fade>Architects, interior architects, a model maker and the person who keeps it all running.</p></div>
    <ul class="team-grid" id="team-grid">
      ${team.map((m, i) => `
      <li><button class="person" data-i="${i}" data-cursor="open" aria-haspopup="dialog">
        <span class="mono person-n">${pad(i + 1)}</span>
        <strong class="person-name">${esc(m.name)}</strong>
        <span class="person-role">${esc(m.role)}</span>
        <span class="mono person-since">Since ${m.since}</span>
        <span class="person-arrow" aria-hidden="true">${icon.arrowRight}</span>
      </button></li>`).join('')}
    </ul>
    <button class="team-more" id="team-more" type="button" aria-expanded="false" aria-controls="team-grid">Show all ${team.length} people</button>
  </section>

  <section class="awards section wrap" aria-labelledby="aw-h">
    <h2 class="display d-m" id="aw-h" data-reveal="lines">Awards</h2>
    <ul class="aw-list">
      ${awards.map((a) => `<li class="aw-row" data-fade><span class="mono">${a.year}</span><span class="aw-name">${esc(a.name)}</span><span class="aw-res">${esc(a.result)}</span><span class="aw-proj">${esc(a.project)}</span>${icon.arrowUpRight}</li>`).join('')}
    </ul>
  </section>

  <section class="careers section wrap" aria-labelledby="car-h">
    <div class="car-box">
      <h2 class="display d-l" id="car-h" data-reveal="lines">Work with us</h2>
      <p class="lede" data-fade>We hire one or two architects a year, usually in spring. Send a short letter and ten pages of work you made yourself, drawings included.</p>
      <a class="btn big" href="mailto:${studio.jobs}" data-magnetic>Send your portfolio ${icon.arrowRight}</a>
    </div>
  </section>

  <div class="scrim" id="scrim" hidden></div>
  <aside class="panel" id="panel" role="dialog" aria-modal="true" aria-labelledby="panel-name" hidden>
    <button class="panel-close" id="panel-close" aria-label="Close">${icon.close}</button>
    <div class="panel-body" id="panel-body"></div>
  </aside>`;
}

function howLine(root: HTMLElement) {
  const fill = $('#how-fill', root)!, steps = $$('.how-step', root);
  if (prefersReduced()) { gsap.set(fill, { scaleX: 1 }); return; }
  gsap.fromTo(fill, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '#how-steps', start: 'top 80%', end: 'bottom 50%', scrub: true } });
  steps.forEach((s, i) => {
    ScrollTrigger.create({ trigger: '#how-steps', start: () => `top+=${i * 8}% 75%`, onEnter: () => s.classList.add('is-on'), onLeaveBack: () => s.classList.remove('is-on') });
    gsap.from(s.querySelectorAll('h3, p'), { y: 30, opacity: 0, duration: 1, stagger: 0.08, ease: ease.settle, scrollTrigger: { trigger: '#how-steps', start: 'top 80%' }, delay: i * 0.12 });
  });
}

function timelineScene(root: HTMLElement) {
  const sec = $('#tl', root)!, items = $$('.tl-item', sec), odos = $$('.odo-in', sec), ticks = $$('.tl-ticks span', sec);
  let cur = -1;
  const setYear = (i: number) => {
    if (i === cur) return;
    const prev = cur;
    cur = i;
    const y = timeline[i].year.padStart(4, '0');
    odos.forEach((o, d) => gsap.to(o, { yPercent: -10 * Number(y[d]), duration: prefersReduced() ? 0 : 0.9, ease: ease.architect, delay: d * 0.05 }));
    ticks.forEach((t, k) => t.classList.toggle('is-on', k === i));
    items.forEach((it, k) => it.classList.toggle('is-on', k === i));
    if (prefersReduced() || prev < 0) return;
    const dir = i > prev ? 1 : -1;
    gsap.fromTo(items[i].querySelectorAll('.tl-txt > *'), { y: 24 * dir, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.06, ease: ease.settle });
    gsap.fromTo(items[i].querySelector('.ph'), { clipPath: dir > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: ease.architect });
  };
  setYear(0);
  const mm = gsap.matchMedia();
  mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
    ScrollTrigger.create({
      trigger: sec, start: 'top top', end: () => `+=${innerHeight * (timeline.length - 0.5)}`, pin: '.tl-pin', scrub: true,
      onUpdate: (st) => setYear(Math.min(timeline.length - 1, Math.floor(st.progress * timeline.length))),
    });
  });
  mm.add('(max-width: 767px), (prefers-reduced-motion: reduce)', () => { sec.classList.add('tl-static'); return () => sec.classList.remove('tl-static'); });
}

function teamPanel(root: HTMLElement) {
  const panel = $('#panel', root)!, scrim = $('#scrim', root)!, body = $('#panel-body', root)!, closeBtn = $('#panel-close', root)!;
  let opener: HTMLElement | null = null;
  const close = () => {
    const done = () => { panel.hidden = true; scrim.hidden = true; startScroll(); opener?.focus(); };
    if (prefersReduced()) return done();
    gsap.timeline({ onComplete: done }).to(panel, { xPercent: 100, duration: 0.65, ease: ease.architect }).to(scrim, { opacity: 0, duration: 0.4 }, 0);
  };
  const open = (i: number, from: HTMLElement) => {
    opener = from;
    const m = team[i];
    body.innerHTML = `<p class="mono panel-n">${pad(i + 1)} / ${pad(team.length)}</p><p class="mono">${esc(m.role)}, since ${m.since}</p><h2 class="display d-m" id="panel-name">${esc(m.name)}</h2><p class="body-l">${esc(m.bio)}</p>`;
    panel.hidden = false; scrim.hidden = false; stopScroll();
    closeBtn.focus();
    if (prefersReduced()) return;
    gsap.timeline()
      .fromTo(panel, { xPercent: 100 }, { xPercent: 0, duration: 0.9, ease: ease.architect })
      .fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0)
      .from(body.children, { y: 30, opacity: 0, stagger: 0.07, duration: 0.8, ease: ease.settle }, 0.35);
  };
  $$('.person', root).forEach((b) => b.addEventListener('click', () => open(Number(b.dataset.i), b)));
  closeBtn.addEventListener('click', close);
  scrim.addEventListener('click', close);
  const key = (e: KeyboardEvent) => {
    if (panel.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { e.preventDefault(); closeBtn.focus(); }
  };
  document.addEventListener('keydown', key);
  const more = $('#team-more', root), grid = $('#team-grid', root);
  if (more && grid) {
    grid.classList.add('is-short');
    more.addEventListener('click', () => {
      const on = grid.classList.toggle('is-short');
      more.setAttribute('aria-expanded', String(!on));
      more.textContent = on ? `Show all ${team.length} people` : 'Show fewer';
      ScrollTrigger.refresh();
    });
  }
  if (!prefersReduced()) gsap.from($$('#team-grid > li', root), { y: 60, opacity: 0, duration: 1, stagger: 0.06, ease: ease.settle, clearProps: 'transform,opacity', scrollTrigger: { trigger: '#team-grid', start: 'top 80%' } });
  return () => document.removeEventListener('keydown', key);
}

export function studioPage(): Page {
  return {
    title: 'Studio | Halvard Studio',
    description: 'Halvard Studio is fourteen architects and interior architects at one long table on Strandgade, Copenhagen. Founded in 2011 by Ingrid Halvard and Tomas Rehn.',
    label: 'Studio',
    render,
    mount(root) {
      standardReveals(root);
      howLine(root);
      timelineScene(root);
      const a = teamPanel(root), b = magnetic(root);
      if (location.hash === '#how') requestAnimationFrame(() => $('#how', root)?.scrollIntoView());
      return () => { a(); b(); };
    },
  };
}
