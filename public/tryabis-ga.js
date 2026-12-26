'use strict';
(() => {
  const EVENTS = new Set([
    'ai_agent_click',
    'demo_start',
    'challenge_start',
    'challenge_complete',
    'challenge_share',
    'download_click',
    'illustration_demo_open',
  ]);
  const PARAMS = new Set(['agent_name', 'language', 'cta_location', 'demo_type']);
  const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id', 'gclid', 'gbraid', 'wbraid'];
  const STORAGE = 'tryabis_ga_consent';
  const cfg = JSON.parse(document.getElementById('site-config')?.textContent || '{}');
  const id = typeof cfg.gaMeasurementId === 'string' ? cfg.gaMeasurementId.trim() : '';
  const enabled = /^G-[A-Z0-9]{6,}$/.test(id) && cfg.gaEnabled === true;

  window.tryabisGa = {
    event() {},
    openPrefs() {},
  };

  if (!enabled) return;

  let loaded = false;

  function language() {
    return document.documentElement.lang === 'en' ? 'en' : 'ja';
  }

  function pageLocation() {
    const u = new URL(location.href);
    const q = new URLSearchParams();
    for (const key of UTM) {
      if (u.searchParams.has(key)) q.set(key, u.searchParams.get(key) || '');
    }
    u.search = q.toString();
    u.hash = '';
    return u.toString();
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
    if (!loaded || !EVENTS.has(name) || typeof window.gtag !== 'function') return;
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
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    window.gtag('config', id, {
      anonymize_ip: true,
      send_page_view: true,
      page_location: pageLocation(),
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    s.dataset.tryabisGa = '1';
    document.head.appendChild(s);
  }

  function clearGaCookies() {
    const host = location.hostname;
    const parts = host.split('.');
    const domains = ['', host];
    if (parts.length > 1) domains.push('.' + parts.slice(-2).join('.'));
    document.cookie.split(';').forEach((part) => {
      const name = part.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_gcl|_dc_gtm)/.test(name)) return;
      for (const domain of domains) {
        const domainAttr = domain ? ';domain=' + domain : '';
        document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/' + domainAttr;
      }
    });
  }

  function unloadTag() {
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
    }
    document.querySelectorAll('script[data-tryabis-ga="1"]').forEach((el) => el.remove());
    loaded = false;
    window.gtag = function noop() {};
    clearGaCookies();
  }

  function banner() {
    return document.getElementById('ga-consent');
  }

  function hideBanner() {
    const el = banner();
    if (el) el.hidden = true;
  }

  function showBanner() {
    const el = banner();
    if (el) el.hidden = false;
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
    unloadTag();
  }

  const prefs = document.getElementById('ga-prefs');
  if (prefs) prefs.hidden = false;

  window.tryabisGa = {
    event(name, params) {
      if (!loaded) return;
      send(name, params);
    },
    openPrefs() {
      showBanner();
    },
  };

  prefs?.addEventListener('click', () => showBanner());
  document.getElementById('ga-consent-yes')?.addEventListener('click', grant);
  document.getElementById('ga-consent-no')?.addEventListener('click', deny);

  let consent = '';
  try {
    consent = localStorage.getItem(STORAGE) || '';
  } catch {
    consent = '';
  }
  if (consent === 'granted') loadTag();
  else if (consent !== 'denied') showBanner();
})();
