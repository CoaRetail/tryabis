'use strict';
(() => {
  const EVENTS = new Set([
    'ai_agent_click',
    'demo_start',
    'challenge_start',
    'challenge_complete',
    'download_click',
    'video_click',
    'pricing_click',
  ]);
  const PARAMS = new Set(['agent_name', 'language', 'cta_location', 'demo_type']);
  const STORAGE = 'tryabis_ga_consent';
  const cfg = JSON.parse(document.getElementById('site-config')?.textContent || '{}');
  const id = typeof cfg.gaMeasurementId === 'string' ? cfg.gaMeasurementId.trim() : '';
  if (!/^G-[A-Z0-9]{6,}$/.test(id) || cfg.gaEnabled !== true) return;

  let loaded = false;
  const queue = [];

  function language() {
    return document.documentElement.lang === 'en' ? 'en' : 'ja';
  }

  function sanitize(params) {
    const out = { language: language() };
    if (!params || typeof params !== 'object') return out;
    for (const key of PARAMS) {
      const value = params[key];
      if (typeof value === 'string' && value && value.length <= 64) out[key] = value;
    }
    return out;
  }

  function send(name, params) {
    if (!EVENTS.has(name) || typeof window.gtag !== 'function') return;
    window.gtag('event', name, sanitize(params));
  }

  function loadTag() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', id, { anonymize_ip: true, send_page_view: true });
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(s);
    while (queue.length) {
      const item = queue.shift();
      send(item.name, item.params);
    }
  }

  function hideBanner() {
    const el = document.getElementById('ga-consent');
    if (el) el.hidden = true;
  }

  function grant() {
    try {
      localStorage.setItem(STORAGE, 'granted');
    } catch {}
    hideBanner();
    loadTag();
  }

  function deny() {
    try {
      localStorage.setItem(STORAGE, 'denied');
    } catch {}
    hideBanner();
  }

  window.tryabisGa = {
    event(name, params) {
      if (!EVENTS.has(name)) return;
      if (!loaded) {
        if (queue.length < 20) queue.push({ name, params });
        return;
      }
      send(name, params);
    },
  };

  let consent = '';
  try {
    consent = localStorage.getItem(STORAGE) || '';
  } catch {
    consent = '';
  }
  if (consent === 'granted') {
    loadTag();
    return;
  }
  if (consent === 'denied') return;

  const banner = document.getElementById('ga-consent');
  if (banner) {
    banner.hidden = false;
    document.getElementById('ga-consent-yes')?.addEventListener('click', grant);
    document.getElementById('ga-consent-no')?.addEventListener('click', deny);
  }
})();
