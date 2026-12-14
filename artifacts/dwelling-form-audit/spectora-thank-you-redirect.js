/* Dwelling / Spectora success redirect v1.1.0 — 2026-11-11.
 * Uses Spectora's inspection_scheduled postMessage after createInspection succeeds.
 * No contact fields are exposed by that message. CallRail capture requires a
 * separate Spectora API/webhook integration; never invent customer details.
 */
(function () {
  'use strict';
  if (window.__dwellingSpectoraRedirect) return;
  window.__dwellingSpectoraRedirect = true;
  var origin = 'https://app.spectora.com';
  var path = '/home-inspectors/my-inspection-company-ee08983b9b/schedule';
  var handled = false;
  window.addEventListener('message', function (event) {
    var data = event.data;
    if (handled || event.origin !== origin || !data || typeof data !== 'object' ||
        data.source !== 'spectora-online-scheduler' || data.type !== 'inspection_scheduled' ||
        typeof data.confirmed !== 'boolean') return;
    var frame = Array.prototype.find.call(document.querySelectorAll('iframe'), function (item) {
      try {
        var url = new URL(item.src);
        return url.origin === origin && url.pathname === path && item.contentWindow === event.source;
      } catch (error) { return false; }
    });
    if (!frame) return;
    handled = true;
    // Both confirmed bookings and successfully submitted requests reach this event.
    // Failed validation, button clicks, and iframe loads never trigger this redirect.
    window.location.assign('/thank-you/');
  });
})();
