/* ==========================================================================
   Portfolio motion layer + free-guide form
   Loaded at the end of the page. No dependencies, no build step.
   ========================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Hero entrance -------------------------------------------------------- */
  const hero = $('.hero');
  if (hero) {
    const enter = () => hero.classList.add('hero-in');
    if (RM) enter();
    else {
      requestAnimationFrame(() => requestAnimationFrame(enter));
      setTimeout(enter, 1200); // safety net if the first frame is missed
    }
  }

  /* Scroll progress ------------------------------------------------------ */
  if (!RM) {
    const bar = document.createElement('div');
    bar.className = 'sc-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    let queued = false;
    const update = () => {
      queued = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      bar.style.transform = `scaleX(${p})`;
    };
    addEventListener('scroll', () => {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    }, { passive: true });
    addEventListener('resize', update);
    update();
  }

  /* Generic scroll reveal helper ---------------------------------------- */
  const reveal = (el, cls = 'in', options = {}) => {
    if (!el) return;
    if (RM) { el.classList.add(cls); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        el.classList.add(cls);
        io.disconnect();
      });
    }, { threshold: options.threshold || 0.15, rootMargin: options.rootMargin || '0px' });
    io.observe(el);
  };

  /* Staggered reveal for grids/lists ------------------------------------ */
  const revealStagger = (selector, itemCls = 'in', options = {}) => {
    const items = $$(selector);
    if (!items.length) return;
    if (RM) { items.forEach(el => el.classList.add(itemCls)); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        items.forEach((el, i) => {
          const delay = options.delayBase || 0;
          const delayStep = options.delayStep || 60;
          el.style.transitionDelay = `${delay + i * delayStep}ms`;
          el.classList.add(itemCls);
        });
        io.disconnect();
      });
    }, { threshold: options.threshold || 0.1, rootMargin: options.rootMargin || '0px' });
    io.observe(items[0].closest('section, .svc, .proj, .certs, .repos') || items[0]);
  };

  /* Section entrances ---------------------------------------------------- */
  reveal($('#guide'));
  reveal($('#certs-list'));
  reveal($('#repos'));

  /* Staggered reveals for grids ------------------------------------------ */
  revealStagger('.svc article', 'svc-in', { delayBase: 0, delayStep: 70 });
  revealStagger('.proj .card', 'card-in', { delayBase: 0, delayStep: 80 });
  revealStagger('.certs li', 'cert-in', { delayBase: 0, delayStep: 50 });
  revealStagger('.repos .repo', 'repo-in', { delayBase: 0, delayStep: 50 });
  revealStagger('.tools li', 'tool-in', { delayBase: 0, delayStep: 40 });

  /* Heading accent line reveals ------------------------------------------ */
  if (!RM) {
    $$('.head, .about h2').forEach((el) => {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.classList.add('in');
            io.disconnect();
          }
        });
      }, { threshold: 0.3 });
      io.observe(el);
    });
  }

  /* Free-guide form ------------------------------------------------------ */
  const form = $('#guide-form');
  if (!form) return;

  const emailEl = $('#guide-email');
  const nameEl = $('#guide-name');
  const hpEl = $('#guide-hp');
  const btn = $('#guide-submit');
  const label = btn.querySelector('span');
  const err = $('#guide-error');
  const ok = $('#guide-success');
  const to = $('#guide-to');
  const PDF = './assets/5-signs-your-business-is-losing-money.pdf';
  const endpoint = ((window.PORTFOLIO_CONFIG && window.PORTFOLIO_CONFIG.leadEndpoint) || '').trim();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const idleLabel = label.textContent;

  const clearError = () => {
    err.classList.remove('on');
    err.textContent = '';
    emailEl.removeAttribute('aria-invalid');
  };

  const fail = (message, showDownload) => {
    err.textContent = message + ' ';
    if (showDownload) {
      const link = document.createElement('a');
      link.href = PDF;
      link.download = '';
      link.textContent = 'download the guide directly.';
      err.appendChild(link);
    }
    err.classList.add('on');
    emailEl.setAttribute('aria-invalid', 'true');
    emailEl.focus();
  };

  const succeed = (address) => {
    form.hidden = true;
    const intro = form.previousElementSibling;
    if (intro) intro.hidden = true;
    to.textContent = address;
    ok.classList.add('on');
    ok.focus({ preventScroll: true });
  };

  const send = (payload) => fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: payload,
    redirect: 'follow'
  }).then((res) => {
    if (!res.ok) throw new Error(`server ${res.status}`);
    return res.json();
  }).then((data) => {
    if (!data || data.ok !== true) {
      throw new Error((data && data.error) || 'The server did not confirm the signup.');
    }
    return true;
  });

  emailEl.addEventListener('input', clearError);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearError();

    const email = emailEl.value.trim();
    const name = nameEl.value.trim().slice(0, 80);

    // Honeypot: pretend it worked, send nothing.
    if (hpEl.value) { succeed(email); return; }

    if (!validEmail.test(email)) {
      fail('Please enter a valid email address, for example you@company.com.');
      return;
    }

    if (!endpoint) {
      fail('The form is not connected yet. You can', true);
      return;
    }

    btn.disabled = true;
    label.textContent = 'Sending…';

    const payload = JSON.stringify({
      name,
      email,
      source: 'portfolio-free-guide',
      hp: hpEl.value,
      sid: (crypto.randomUUID && crypto.randomUUID()) ||
        `${Date.now()}-${Math.random().toString(36).slice(2)}`
    });

    send(payload)
      .then(() => succeed(email))
      .catch((error) => {
        // A CORS/network failure is the one case worth retrying blindly.
        if (error instanceof TypeError) {
          return fetch(endpoint, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: payload
          }).then(() => succeed(email));
        }
        throw error;
      })
      .catch(() => {
        fail('Something went wrong sending the guide. Please try again in a moment, or', true);
      })
      .finally(() => {
        btn.disabled = false;
        label.textContent = idleLabel;
      });
  });
})();

