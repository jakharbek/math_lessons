/* =====================================================================================
 * analytics.js — Google Analytics 4 (gtag.js) для всех страниц курса.
 *
 * Подключается сам: страницы курса — через boot.js, самостоятельные презентации —
 * строкой <script src="../../assets/js/analytics.js" async></script> в <head>.
 *
 * Счётчик включается только если:
 *   • задан идентификатор GA_ID (пустой — аналитика выключена);
 *   • страница открыта на сайте курса (HOSTS), а не локально, не с диска и не в тестах;
 *   • посетитель не просил не отслеживать (Do Not Track, Global Privacy Control);
 *   • посетитель не отключил аналитику сам: адрес с ?analytics=off запоминает отказ
 *     (localStorage mc:analytics = 'off'), ?analytics=on — снимает его.
 *
 * Настройки приватности: без рекламных cookie (Consent Mode: ad_storage и ad_user_data — denied),
 * без Google signals и персонализации рекламы. IP-адреса GA4 не хранит — анонимизация в GA4
 * встроена и отдельной настройки не требует.
 * ===================================================================================== */
(function () {
  'use strict';
  var GA_ID = 'G-YMND5KG31C';
  var HOSTS = ['math.javharbek.uz', 'jakharbek.github.io'];
  var KEY = 'mc:analytics';

  function optedOut() {
    try {
      var q = /[?&]analytics=(on|off)\b/.exec(location.search);
      if (q) {
        if (q[1] === 'off') localStorage.setItem(KEY, 'off');
        else localStorage.removeItem(KEY);
      }
      return localStorage.getItem(KEY) === 'off';
    } catch (e) {
      return false;
    }
  }

  function enabled() {
    if (!/^G-[A-Z0-9]+$/.test(GA_ID)) return false;
    if (location.protocol !== 'https:' || HOSTS.indexOf(location.hostname) < 0) return false;
    if (navigator.webdriver) return false;
    var dnt = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
    if (dnt === '1' || dnt === 'yes' || navigator.globalPrivacyControl === true) return false;
    return !optedOut();
  }

  if (window.MC_ANALYTICS || !enabled()) return;
  window.MC_ANALYTICS = GA_ID;

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = gtag;
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });
  gtag('js', new Date());
  gtag('config', GA_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
  document.head.appendChild(s);
})();
