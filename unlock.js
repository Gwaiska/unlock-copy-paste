// CopyFree - unlock copy / paste / right-click restrictions on a page.
// Sites block copying in a handful of standard ways; this removes each:
//   1. CSS user-select: none          -> injected override stylesheet
//   2. oncopy/onpaste/oncut handlers  -> cleared on document + elements
//   3. oncontextmenu / onselectstart / ondragstart -> cleared
//   4. addEventListener blockers      -> capture-phase guard that stops
//      the page's own handlers from cancelling copy/paste/menu events
//   5. Ctrl+C / Ctrl+V keydown traps  -> guard lets the shortcut through
//   6. Inputs with paste disabled     -> onpaste cleared, autocomplete on
// Returns a report of what was found and removed.
(function (global) {
  'use strict';

  var EVENTS = ['copy', 'paste', 'cut', 'contextmenu', 'selectstart', 'dragstart'];
  var ATTRS = ['oncopy', 'onpaste', 'oncut', 'oncontextmenu', 'onselectstart', 'ondragstart', 'onkeydown'];

  function unlock(doc) {
    doc = doc || document;
    var report = { css: false, handlers: 0, attrs: 0, inputs: 0, guard: false };

    // 1. Force text selection back on, everywhere.
    var style = doc.createElement('style');
    style.id = 'copyfree-style';
    style.textContent =
      '*,*::before,*::after{-webkit-user-select:text!important;' +
      '-moz-user-select:text!important;-ms-user-select:text!important;' +
      'user-select:text!important;-webkit-touch-callout:default!important}';
    (doc.head || doc.documentElement).appendChild(style);
    report.css = true;

    // 2 + 3. Clear inline handlers and attributes on every element.
    var all = [doc.documentElement, doc.body].concat(
      Array.prototype.slice.call(doc.querySelectorAll('*')));
    all.forEach(function (el) {
      if (!el) return;
      EVENTS.forEach(function (ev) {
        if (el['on' + ev]) { el['on' + ev] = null; report.handlers++; }
      });
      ATTRS.forEach(function (attr) {
        if (el.hasAttribute && el.hasAttribute(attr)) {
          el.removeAttribute(attr);
          report.attrs++;
        }
      });
    });
    if (doc.oncopy) { doc.oncopy = null; report.handlers++; }
    if (doc.onpaste) { doc.onpaste = null; report.handlers++; }
    if (doc.oncontextmenu) { doc.oncontextmenu = null; report.handlers++; }
    if (doc.onselectstart) { doc.onselectstart = null; report.handlers++; }

    // 4 + 5. Capture-phase guard: run before the page's listeners and
    // stop them from cancelling the event, without cancelling it ourselves.
    if (!doc.__copyfreeGuard) {
      doc.__copyfreeGuard = true;
      EVENTS.forEach(function (ev) {
        doc.addEventListener(ev, function (e) { e.stopPropagation(); }, true);
      });
      doc.addEventListener('keydown', function (e) {
        var k = (e.key || '').toLowerCase();
        if ((e.ctrlKey || e.metaKey) && (k === 'c' || k === 'v' || k === 'x' || k === 'a')) {
          e.stopPropagation();
        }
      }, true);
    }
    report.guard = true;

    // 6. Re-enable paste in form fields.
    Array.prototype.forEach.call(
      doc.querySelectorAll('input,textarea,[contenteditable]'),
      function (el) {
        if (el.onpaste) { el.onpaste = null; report.inputs++; }
        if (el.hasAttribute && el.hasAttribute('onpaste')) {
          el.removeAttribute('onpaste'); report.inputs++;
        }
      });

    return report;
  }

  global.CopyFree = { unlock: unlock };
})(typeof window !== 'undefined' ? window : this);
