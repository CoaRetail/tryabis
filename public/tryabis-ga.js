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
  const URL_KEYS = ['page_location', 'page_referrer', 'link_url', 'video_url', 'form_destination', 'page_path'];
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
  let transportHooked = false;

  function language() {
    return document.documentElement.lang === 'en' ? 'en' : 'ja';
  }

  function sanitizeUrlString(href) {
    if (!href || typeof href !== 'string') return '';
    try {
      const u = new URL(href, location.origin);
      const q = new URLSearchParams();
      for (const key of UTM) {
        if (u.searchParams.has(key)) q.set(key, u.searchParams.get(key) || '');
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

  function scrubEventParams(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    for (const key of URL_KEYS) {
      if (typeof obj[key] !== 'string') continue;
      if (key === 'page_path') {
        try {
          obj[key] = new URL(obj[key], location.origin).pathname;
        } catch {
          obj[key] = location.pathname;
        }
        continue;
      }
      obj[key] = sanitizeUrlString(obj[key]);
    }
    return obj;
  }

  function isGoogleCollect(url) {
    try {
      const host = new URL(url, location.origin).hostname;
      return /(?:^|\.)google-analytics\.com$|(?:^|\.)googletagmanager\.com$|(?:^|\.)analytics\.google\.com$|(?:^|\.)doubleclick\.net$/.test(host);
    } catch {
      return false;
    }
  }

  function scrubCollectUrl(url) {
    if (!url || typeof url !== 'string' || !isGoogleCollect(url)) return url;
    try {
      const u = new URL(url, location.origin);
      for (const key of ['dl', 'dr', 'dt', 'cu']) {
        if (!u.searchParams.has(key)) continue;
        if (key === 'dt') {
          u.searchParams.delete(key);
          continue;
        }
        u.searchParams.set(key, sanitizeUrlString(u.searchParams.get(key) || ''));
      }
      return u.toString();
    } catch {
      return url;
    }
  }

  function hookTransport() {
    if (transportHooked) return;
    transportHooked = true;
    const origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      const raw = typeof input === 'string' ? input : input && input.url;
      if (isGoogleCollect(raw) && !loaded) return Promise.resolve(new Response(null, { status: 204 }));
      if (typeof input === 'string') return origFetch(scrubCollectUrl(input), init);
      if (input instanceof Request && isGoogleCollect(input.url)) {
        return origFetch(new Request(scrubCollectUrl(input.url), input), init);
      }
      return origFetch(input, init);
    };
    if (navigator.sendBeacon) {
      const origBeacon = navigator.sendBeacon.bind(navigator);
      navigator.sendBeacon = function (url, data) {
        if (isGoogleCollect(url) && !loaded) return true;
        return origBeacon(scrubCollectUrl(String(url || '')), data);
      };
    }
    const origOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      const next = typeof url === 'string' ? scrubCollectUrl(url) : url;
      if (typeof next === 'string' && isGoogleCollect(next) && !loaded) {
        this.__tryabisGaBlock = true;
      }
      return origOpen.call(this, method, next, ...rest);
    };
    const origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (body) {
      if (this.__tryabisGaBlock) return;
      return origSend.call(this, body);
    };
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

  function wrapGtag(inner) {
    return function gtag() {
      const args = arguments;
      if (args[0] === 'config' && args[2] && typeof args[2] === 'object') scrubEventParams(args[2]);
      if (args[0] === 'event' && args[2] && typeof args[2] === 'object') scrubEventParams(args[2]);
      if (args[0] === 'set' && args[1] && typeof args[1] === 'object') scrubEventParams(args[1]);
      return inner.apply(this, args);
    };
  }

  function loadTag() {
    if (loaded) return;
    loaded = true;
    hookTransport();
    window.dataLayer = window.dataLayer || [];
    const nativePush = window.dataLayer.push.bind(window.dataLayer);
    window.dataLayer.push = function () {
      const next = [];
      for (let i = 0; i < arguments.length; i++) {
        const item = arguments[i];
        if (item && typeof item === 'object') {
          if (typeof item.length === 'number' && item[2] && typeof item[2] === 'object') scrubEventParams(item[2]);
          else scrubEventParams(item);
        }
        next.push(item);
      }
      return nativePush.apply(window.dataLayer, next);
    };
    window.gtag = wrapGtag(function gtag() {
      window.dataLayer.push(arguments);
    });
    window.gtag('js', new Date());
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    window.gtag('set', {
      page_location: pageLocation(),
      page_referrer: pageReferrer(),
    });
    window.gtag('config', id, {
      anonymize_ip: true,
      send_page_view: true,
      page_location: pageLocation(),
      page_referrer: pageReferrer(),
      cookie_domain: location.hostname,
      cookie_flags: 'SameSite=Lax',
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    s.dataset.tryabisGa = '1';
    s.addEventListener('load', () => {
      if (typeof window.gtag === 'function') window.gtag = wrapGtag(window.gtag);
    });
    document.head.appendChild(s);
  }

  function clearGaCookies() {
    const host = location.hostname;
    document.cookie.split(';').forEach((part) => {
      const name = part.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_gcl|_dc_gtm)/.test(name)) return;
      document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
      document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=' + host;
    });
  }

  function unloadTag() {
    loaded = false;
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
