(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const boot = $('#bootScreen');
  const menuButton = $('.menu-toggle');
  const nav = $('.desktop-nav');
  const progress = $('#scrollProgress');
  const navLinks = $$('.desktop-nav a');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger && window.ScrollSmoother);

  /* ---------- boot screen ---------- */
  let booted = false;
  const finishBoot = () => {
    if (booted) return; booted = true;
    if (boot) boot.classList.add('done');
    window.__portfolioReady = true;
    window.dispatchEvent(new Event('portfolio:ready'));
  };
  window.addEventListener('load', () => setTimeout(finishBoot, 1250), { once: true });
  setTimeout(finishBoot, 4500);

  /* ---------- mobile menu ---------- */
  const closeMenu = () => {
    if (!nav || !menuButton) return;
    nav.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
  };
  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menuButton.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach(l => l.addEventListener('click', closeMenu));
    document.addEventListener('click', e => { if (!nav.contains(e.target) && !menuButton.contains(e.target)) closeMenu(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMenu(); menuButton.focus(); } });
  }

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  const setActive = id => navLinks.forEach(l => {
    if (l.getAttribute('href') === '#' + id) l.setAttribute('aria-current', 'location');
    else l.removeAttribute('aria-current');
  });

  /* ---------- finale video: respect reduced motion ---------- */
  const vid = $('.finale-video');
  const media = $('.finale-media');
  if (vid && media) {
    const ok = () => media.classList.add('ready');   // tint only once the video frames exist
    if (vid.readyState >= 2) ok(); else vid.addEventListener('loadeddata', ok, { once: true });
  }
  if (vid && reduced) { vid.removeAttribute('autoplay'); vid.pause(); }

  /* ---------- no GSAP (offline / blocked CDN) or reduced motion: simple fallback ---------- */
  if (!hasGsap || reduced) {
    if (!reduced) {
      root.classList.add('reveal-fallback');
      const io = new IntersectionObserver(es => es.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
      }), { threshold: 0.12 });
      $$('.reveal, .skill-card').forEach(el => { el.classList.add('reveal'); io.observe(el); });
    }
    const upd = () => {
      const max = root.scrollHeight - innerHeight;
      if (progress) progress.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    };
    addEventListener('scroll', upd, { passive: true }); upd();
    const secs = $$('main section[id]');
    const ao = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) setActive(en.target.id); }),
      { rootMargin: '-35% 0px -55% 0px' });
    secs.forEach(s => ao.observe(s));
    return;
  }

  /* =====================================================
     GSAP + ScrollSmoother experience
     ===================================================== */
  gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
  root.classList.add('smooth-on');

  $$('.section-note, .about-meta').forEach(el => el.setAttribute('data-lag', '0.18'));

  const smoother = ScrollSmoother.create({
    wrapper: '#smooth-wrapper',
    content: '#smooth-content',
    smooth: 1.3,
    effects: true,
    smoothTouch: 0.1
  });

  /* anchors scroll through the smoother */
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const href = a.getAttribute('href');
    if (!href || href === '#') return;
    const target = $(href);
    if (!target) return;
    e.preventDefault();
    if (href === '#home') smoother.scrollTo(0, true);
    else smoother.scrollTo(target, true, 'top 76px');
    history.replaceState(null, '', href);
  }));

  /* split headlines into masked lines */
  const splitLines = el => {
    const parts = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = parts.map(p => `<span class="ln"><span class="ln-in">${p}</span></span>`).join('');
    return $$('.ln-in', el);
  };

  /* ----- hero intro (runs when boot screen finishes) ----- */
  const heroLines = splitLines($('.hero h1'));
  const heroSmall = ['.hero .eyebrow', '.hero-lede', '.hero-actions', '.hero-aside', '.hero-bottom'];
  gsap.set(heroLines, { yPercent: 115 });
  gsap.set(heroSmall, { autoAlpha: 0, y: 26 });
  const heroIntro = () => {
    gsap.timeline({ defaults: { ease: 'power4.out' } })
      .to('.hero .eyebrow', { autoAlpha: 1, y: 0, duration: .8 })
      .to(heroLines, { yPercent: 0, duration: 1.15, stagger: .12 }, '-=.5')
      .to(['.hero-lede', '.hero-actions'], { autoAlpha: 1, y: 0, duration: .9, stagger: .12 }, '-=.75')
      .to('.hero-aside', { autoAlpha: 1, y: 0, duration: 1.3 }, '-=1')
      .to('.hero-bottom', { autoAlpha: 1, y: 0, duration: .8 }, '-=.7');
  };
  if (window.__portfolioReady) heroIntro(); else addEventListener('portfolio:ready', heroIntro, { once: true });

  /* hero scroll: text drifts away, sculpture dissolves into particles */
  gsap.to('.hero-content', { yPercent: -14, opacity: 0.05, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 25%', scrub: true } });
  gsap.to('.hero-aside', { yPercent: 6, scale: 0.94, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  ScrollTrigger.create({
    trigger: '.hero', start: 'top top', end: 'bottom 15%', scrub: true,
    onUpdate: self => { if (window.sculpture) window.sculpture.uniforms.uScroll.value = self.progress; }
  });

  /* marquee driven by scroll */
  $$('.mq-row').forEach(row => {
    const dir = Number(row.dataset.dir) || -1;
    gsap.fromTo($('.mq-track', row), { xPercent: dir < 0 ? 0 : -16.6 }, {
      xPercent: dir < 0 ? -16.6 : 0, ease: 'none',
      scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: .6 }
    });
  });

  /* section titles: line-by-line reveal */
  $$('.section-title, .finale h2').forEach(t => {
    const lines = splitLines(t);
    gsap.from(lines, { yPercent: 115, duration: 1.1, stagger: .12, ease: 'power4.out',
      scrollTrigger: { trigger: t, start: 'top 86%', once: true } });
  });

  /* generic reveal */
  $$('.reveal').forEach(el => {
    if (el.matches('.skill-card, .project-card, .section-title')) return;
    gsap.from(el, { y: 46, autoAlpha: 0, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });

  /* kicker lines + section notes */
  $$('.section-kicker').forEach(k => gsap.from(k, { x: -30, autoAlpha: 0, duration: .9, ease: 'power3.out',
    scrollTrigger: { trigger: k, start: 'top 90%', once: true } }));

  /* skill cards */
  gsap.set('.skill-card', { autoAlpha: 0, y: 60 });
  ScrollTrigger.batch('.skill-card', {
    start: 'top 90%', once: true,
    onEnter: batch => {
      gsap.to(batch, { autoAlpha: 1, y: 0, stagger: .13, duration: .95, ease: 'power3.out' });
      batch.forEach((card, i) => gsap.from($$('.tags span', card), { y: 12, autoAlpha: 0, scale: .9, stagger: .035, duration: .5, delay: .35 + i * .1, ease: 'back.out(2)' }));
    }
  });

  /* project cards */
  $$('.project-card').forEach(card => {
    const vis = $('.project-visual', card);
    const info = $$('.project-info > *', card);
    const mock = $('.finance-ui, .companion-ui, .pg-ui', card);
    gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 82%', once: true } })
      .from(card, { autoAlpha: 0, y: 70, duration: .9, ease: 'power3.out' })
      .fromTo(vis, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.1, ease: 'power4.inOut' }, '<.1')
      .from(info, { y: 30, autoAlpha: 0, stagger: .08, duration: .8, ease: 'power3.out' }, '-=.65');
    if (mock) gsap.fromTo(mock, { yPercent: 9 }, { yPercent: -9, ease: 'none',
      scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* education + certifications: lines draw as you scroll */
  $$('.timeline-item, .certifications article').forEach(item => {
    gsap.fromTo(item, { '--p': 0 }, { '--p': 1, ease: 'none',
      scrollTrigger: { trigger: item, start: 'top 92%', end: 'bottom 72%', scrub: true } });
    gsap.from([...item.children], { x: -28, autoAlpha: 0, stagger: .1, duration: .8, ease: 'power3.out',
      scrollTrigger: { trigger: item, start: 'top 90%', once: true } });
  });

  /* finale: sculpture-like rise of the video art, then contact chips */
  gsap.fromTo('.finale-media', { yPercent: 14, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, ease: 'none',
    scrollTrigger: { trigger: '.finale', start: 'top 85%', end: 'top 15%', scrub: true } });
  gsap.from('.finale .eyebrow, .finale .button', { y: 28, autoAlpha: 0, stagger: .15, duration: .9, ease: 'power3.out',
    scrollTrigger: { trigger: '.finale .contact-inner', start: 'top 70%', once: true } });
  gsap.from('.contact-chip', { y: 34, autoAlpha: 0, stagger: .1, duration: .8, ease: 'power3.out',
    scrollTrigger: { trigger: '.contact-links', start: 'top 95%', once: true } });
  gsap.from('.finale-foot > *', { y: 20, autoAlpha: 0, stagger: .1, duration: .8, ease: 'power3.out',
    scrollTrigger: { trigger: '.finale-foot', start: 'top 100%', once: true } });

  /* progress bar + active nav */
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => { if (progress) progress.style.transform = `scaleX(${s.progress})`; } });
  $$('main section[id]').forEach(sec => ScrollTrigger.create({
    trigger: sec, start: 'top 45%', end: 'bottom 45%',
    onToggle: self => { if (self.isActive) setActive(sec.id); }
  }));
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom 45%', onToggle: s => { if (s.isActive) navLinks.forEach(l => l.removeAttribute('aria-current')); } });

  /* desktop-only polish: cursor glow, magnetic buttons, card spotlight */
  if (matchMedia('(pointer: fine)').matches) {
    const glow = $('.cursor-glow');
    if (glow) {
      const gx = gsap.quickTo(glow, 'x', { duration: .7, ease: 'power3' });
      const gy = gsap.quickTo(glow, 'y', { duration: .7, ease: 'power3' });
      addEventListener('pointermove', e => { gx(e.clientX); gy(e.clientY); glow.classList.add('on'); }, { passive: true });
    }
    $$('.button-primary, .contact-chip, .brand').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: .5, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: .5, ease: 'power3' });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * .22);
        yTo((e.clientY - r.top - r.height / 2) * .3);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
    $$('.skill-card, .project-card').forEach(el => el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
  }

  /* layout settles after fonts / video / 3D data */
  const refresh = () => ScrollTrigger.refresh();
  addEventListener('load', refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
})();
