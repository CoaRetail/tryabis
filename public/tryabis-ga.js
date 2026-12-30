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
  const STORAGE = 'tryabis_ga_consent';
  const cfg = JSON.parse(document.getElementById('site-config')?.textContent || '{}');
  const id = typeof cfg.gaMeasurementId === 'string' ? cfg.gaMeasurementId.trim() : '';
  const enabled = /^G-[A-Z0-9]{6,}$/.test(id) && cfg.gaEnabled === true;

  window.tryabisGa = {
    event() {},
    openPrefs() {},
  };

  let loaded = false;
  let pageViewSent = false;

  function language() {
    return document.documentElement.lang === 'en' ? 'en' : 'ja';
  }

  function allowedGaUtmValue(key, raw) {
    const allowed = cfg.gaUtmAllowlist && cfg.gaUtmAllowlist[key];
    if (!Array.isArray(allowed) || typeof raw !== 'string' || !raw) return false;
    return allowed.includes(raw);
  }

  function sanitizeUrlString(href) {
    if (!href || typeof href !== 'string') return '';
    try {
      const u = new URL(href, location.origin);
      const q = new URLSearchParams();
      const keys = cfg.gaUtmAllowlist && typeof cfg.gaUtmAllowlist === 'object'
        ? Object.keys(cfg.gaUtmAllowlist)
        : [];
      for (const key of keys) {
        const values = u.searchParams.getAll(key);
        if (values.length === 0) continue;
        const unique = [...new Set(values)];
        if (unique.length !== 1) continue;
        if (!allowedGaUtmValue(key, unique[0])) continue;
        q.set(key, unique[0]);
      }
      u.search = q.toString();
      u.hash = '';
      u.username = '';
      u.password = '';
      return u.toString();
    } catch {
      return '';
    }
  }

  function pageLocation() {
    return sanitizeUrlString(location.href);
  }

  function pageReferrer() {
    return document.referrer ? sanitizeUrlString(document.referrer) : '';
  }

  function locationFields() {
    return {
      page_location: pageLocation(),
      page_referrer: pageReferrer(),
    };
  }

  function sanitize(params) {
    const out = { language: language(), ...locationFields() };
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
    const loc = locationFields();
    window.gtag('config', id, {
      anonymize_ip: true,
      send_page_view: false,
      page_location: loc.page_location,
      page_referrer: loc.page_referrer,
      cookie_domain: 'none',
      cookie_flags: location.protocol === 'https:' ? 'SameSite=Lax;Secure' : 'SameSite=Lax',
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    if (!pageViewSent) {
      pageViewSent = true;
      window.gtag('event', 'page_view', loc);
    }
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    s.dataset.tryabisGa = '1';
    document.head.appendChild(s);
  }

  function clearGaCookies() {
    const host = location.hostname;
    document.cookie.split(';').forEach((part) => {
      const name = part.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_gcl|_dc_gtm)/.test(name)) return;
      const expire = '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
      document.cookie = name + expire;
      document.cookie = name + expire + ';domain=' + host;
    });
  }

  function unloadTag() {
    loaded = false;
    pageViewSent = false;
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
    }
    document.querySelectorAll('script[data-tryabis-ga="1"]').forEach((el) => el.remove());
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
    if (enabled) loadTag();
  }

  function deny() {
    try {
      localStorage.setItem(STORAGE, 'denied');
    } catch {}
    hideBanner();
    if (enabled) unloadTag();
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
  document.getElementById('ga-consent-close')?.addEventListener('click', hideBanner);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const el = banner();
    if (!el || el.hidden) return;
    if (document.querySelector('dialog[open]')) return;
    hideBanner();
  });

  let consent = '';
  try {
    consent = localStorage.getItem(STORAGE) || '';
  } catch {
    consent = '';
  }
  if (consent === 'granted') {
    if (enabled) loadTag();
  } else if (consent !== 'denied') showBanner();
})();
