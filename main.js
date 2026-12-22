(function () {
  var d = document, root = d.documentElement;
  window.dataLayer = window.dataLayer || [];
  var T = JSON.parse(d.getElementById('i18n').textContent);

  /* Menu */
  var burger = d.querySelector('.burger'), nav = d.getElementById('nav');
  function menu(o) { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); }
  burger.addEventListener('click', function () { menu(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });

  /* Ligne d'avancée en haut de page */
  var avance = d.getElementById('progress'), prevu = 0;
  function peindre() { prevu = 0; avance.style.transform = 'scaleX(' + Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)) + ')'; }
  function prevoir() { if (!prevu) prevu = requestAnimationFrame(peindre); }
  addEventListener('scroll', prevoir, { passive: true }); addEventListener('resize', prevoir); peindre();

  /* Apparition des blocs. Sans JavaScript, la classe no-js laisse tout visible. */
  var blocs = d.querySelectorAll('.rv,.chips');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: .08, rootMargin: '0px 0px -5% 0px' });
    blocs.forEach(function (x) { io.observe(x); });
  } else blocs.forEach(function (x) { x.classList.add('in'); });
  root.classList.remove('no-js');

  /* Carte : une commune survolée s'allume sur la carte, et inversement */
  d.querySelectorAll('.chips .chip').forEach(function (c) {
    var p = d.querySelector('.zmap .pt[data-c="' + c.textContent.trim() + '"]'); if (!p) return;
    function on(v) { return function () { p.classList.toggle('on', v); c.classList.toggle('hl', v); }; }
    [c, p].forEach(function (x) { x.addEventListener('mouseenter', on(true)); x.addEventListener('mouseleave', on(false)); });
  });

  d.addEventListener('click', function (e) { if (e.target.closest('a[href^="tel:"]')) track({ event: 'phone_click' }); });

  /* Cookies : Google Tag Manager (Analytics, Pixel Meta) n'est chargé qu'après accord, et seulement sur le vrai domaine. */
  var LIVE = /(^|\.)laurent-paysage-jardin\.fr$/.test(location.hostname), GTM = '', K = 'lpj-cookies', choix = null, charge = false;
  try { choix = JSON.parse(localStorage.getItem(K)); } catch (e) {}
  function gtag() { dataLayer.push(arguments); }
  function droits(s) { var a = s.mesure ? 'granted' : 'denied', p = s.pub ? 'granted' : 'denied'; return { analytics_storage: a, ad_storage: p, ad_user_data: p, ad_personalization: p }; }
  function suivi() {
    if (!charge && !(choix && (choix.mesure || choix.pub))) return;
    if (!charge) gtag('consent', 'default', droits({}));
    gtag('consent', 'update', droits(choix)); dataLayer.push({ event: 'consent_update' });
    if (charge || !LIVE || !GTM) return;
    charge = true; dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var s = d.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM; d.head.appendChild(s);
  }
  function track(o) { if (choix && (choix.mesure || choix.pub)) dataLayer.push(o); }
  var ck = d.getElementById('ck'), ckM = d.getElementById('ck-m'), ckP = d.getElementById('ck-p'), retour = null;
  if (!choix) ck.hidden = false; else suivi();
  ck.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ck]'); if (!b) return; var v = b.dataset.ck;
    choix = { mesure: v === 'oui' || (v === 'save' && ckM.checked), pub: v === 'oui' || (v === 'save' && ckP.checked) };
    try { localStorage.setItem(K, JSON.stringify(choix)); } catch (e) {}
    ck.hidden = true; suivi(); if (retour) retour.focus();
  });
  d.querySelector('[data-cookies]').addEventListener('click', function () { retour = this; ckM.checked = !!(choix && choix.mesure); ckP.checked = !!(choix && choix.pub); ck.hidden = false; d.getElementById('ck-h').focus(); });

  /* Formulaires. Hors du domaine réel, rien n'est envoyé. */
  var KEY = ''; /* clé web3forms de Laurent, à créer avant la mise en ligne */
  function send(data) {
    if (!LIVE || !KEY) return new Promise(function (r) { setTimeout(function () { r('demo'); }, 400); });
    return fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(Object.assign({ access_key: KEY, from_name: 'Site Laurent Paysage et Jardin', page: location.pathname, langue: root.lang }, data)) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j || j.success !== true) throw new Error('send'); });
  }
  function valid(el) {
    if (el.type === 'checkbox') return el.checked;
    if (el.type === 'email') return /^\S+@\S+\.\S+$/.test(el.value.trim());
    if (el.type === 'tel') return el.value.replace(/\D/g, '').length >= 10;
    return !!el.value.trim();
  }
  function show(el) {
    var f = el.closest('.field'), bad = !valid(el), m = f.querySelector('.err');
    f.classList.toggle('bad', bad); el.setAttribute('aria-invalid', bad);
    if (bad && !m) { m = d.createElement('span'); m.className = 'err'; m.id = el.id + '-err'; m.textContent = el.dataset.err; f.appendChild(m); el.setAttribute('aria-describedby', m.id); }
    if (!bad && m) { m.remove(); el.removeAttribute('aria-describedby'); }
    return !bad;
  }
  function check(form) { var bad = [].filter.call(form.querySelectorAll('[required]'), function (el) { return !show(el); }); if (bad[0]) bad[0].focus(); return !bad.length; }
  d.addEventListener('change', function (e) { if (e.target.matches('.bad [required]')) show(e.target); });
  function submit(form, data, done, type) {
    var b = form.querySelector('[type=submit]'), t = b.textContent, m = form.querySelector('.msg');
    b.disabled = true; b.textContent = T.sending; m.className = 'msg'; m.textContent = '';
    send(data).then(function (r) { m.textContent = r === 'demo' ? T.demo : done; form.reset(); if (r !== 'demo') track({ event: 'generate_lead', form_type: type }); })
      .catch(function () { m.className = 'msg ko'; m.textContent = T.ko; })
      .then(function () { b.disabled = false; b.textContent = t; });
  }
  var f = d.getElementById('devis'); if (!f) return;
  f.addEventListener('submit', function (e) {
    e.preventDefault(); if (f.botcheck.checked || !check(f)) return;
    submit(f, { subject: 'Nouvelle demande de devis - Laurent Paysage et Jardin', prenom: f.prenom.value.trim(), telephone: f.telephone.value.trim(), email: f.email.value.trim(), commune: f.commune.value.trim(), prestation: f.prestation.value, message: f.message.value.trim(), consentement: 'oui' }, T.ok, 'devis');
  });

  var days = d.getElementById('days'), sf = d.getElementById('slot-form'), sel = '', now = new Date(), i = 1;
  while (days.children.length < 7) {
    var x = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i++); if (x.getDay() === 0) continue;
    var b = d.createElement('button'); b.type = 'button'; b.className = 'day'; b.setAttribute('aria-pressed', 'false');
    b.textContent = b.dataset.v = x.toLocaleDateString(T.locale, { weekday: 'short', day: 'numeric', month: 'short' }); days.appendChild(b);
  }
  days.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; sel = b.dataset.v; [].forEach.call(days.children, function (z) { z.setAttribute('aria-pressed', z === b); }); });
  sf.addEventListener('submit', function (e) {
    e.preventDefault(); var m = sf.querySelector('.msg');
    if (!sel) { m.className = 'msg ko'; m.textContent = T.noday; return; }
    if (!check(sf)) return;
    submit(sf, { subject: "Demande de créneau d'appel - Laurent Paysage et Jardin", jour: sel, heure: sf.heure.value, telephone: sf.telephone.value.trim() }, T.slot.replace('{j}', sel).replace('{h}', sf.heure.value), 'creneau');
  });
})();
