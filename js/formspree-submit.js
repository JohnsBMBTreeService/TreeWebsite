/* Progressive enhancement for Formspree forms (free plan ignores _next and lands on formspree.io/thanks).
   Sends the form with fetch + Accept: application/json, then goes to /thank-you.html on success.
   On a network error, 5xx or 429 response, shows a short inline message and falls back to a native
   form.submit() so the lead is not lost. On any other 4xx (e.g. 400/422 validation errors), shows an
   inline message, re-enables the form and does not resubmit. Runs in the capture phase so older per-page submit
   handlers (inline AJAX on city/service pages, rotation on the homepage) do not also send. */
(function () {
  var THANKS = '/thank-you.html';
  var MSG = 'Sending your request the standard way. If nothing happens, please call or text 1 (228) 365-5787.';
  var MSG_REJECTED = 'Your request could not be sent. Please check your details and try again, or call or text 1 (228) 365-5787.';

  function isFormspree(form) {
    return form && form.tagName === 'FORM' && /^https:\/\/formspree\.io\//.test(form.getAttribute('action') || '');
  }

  function tracksLead(form) {
    // Keep the generate_lead event only on pages whose previous handler fired it.
    return Array.prototype.some.call(document.scripts, function (s) {
      return !s.src && /generate_lead/.test(s.textContent) && /quote-form/.test(s.textContent);
    }) && form.id === 'quote-form';
  }

  function submitButtons(form) {
    return Array.prototype.filter.call(form.elements, function (el) {
      return (el.tagName === 'BUTTON' && (el.getAttribute('type') || 'submit') === 'submit') ||
        (el.tagName === 'INPUT' && el.type === 'submit');
    });
  }

  function showError(form, msg) {
    var box = form.querySelector('#quote-feedback') || form.querySelector('[data-formspree-error]');
    if (!box) {
      box = document.createElement('div');
      box.setAttribute('data-formspree-error', '');
      box.setAttribute('role', 'alert');
      box.style.cssText = 'font-size:0.9rem;font-weight:600;color:#b02a37;text-align:center;margin-top:0.5rem;';
      form.appendChild(box);
    }
    box.textContent = msg || MSG;
    box.style.display = 'block';
  }

  function setBusy(form, busy) {
    submitButtons(form).forEach(function (b) {
      if (busy) {
        if (!b.disabled) { b.disabled = true; b.setAttribute('data-formspree-disabled', ''); }
      } else if (b.hasAttribute('data-formspree-disabled')) {
        b.disabled = false; b.removeAttribute('data-formspree-disabled');
      }
    });
    form.setAttribute('aria-busy', busy ? 'true' : 'false');
  }

  function fallback(form) {
    showError(form, MSG);
    form.__formspreeDone = true; // a native submit does not fire "submit"; guard anyway
    HTMLFormElement.prototype.submit.call(form);
  }

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!isFormspree(form)) return;
    if (typeof form.checkValidity === 'function' && !form.checkValidity()) return; // let the browser show validation
    e.preventDefault();
    e.stopPropagation();
    if (form.__formspreeSending || form.__formspreeDone) return;
    if (!window.fetch || !window.FormData) { fallback(form); return; }

    form.__formspreeSending = true;
    setBusy(form, true);

    var url = form.action;
    if (window.formspreeRotation && typeof window.formspreeRotation.next === 'function') {
      url = window.formspreeRotation.next();
      form.action = url; // native fallback uses the same endpoint
    }
    var lead = tracksLead(form);

    fetch(url, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
      .then(function (res) {
        if (!res.ok) {
          var err = new Error('HTTP ' + res.status);
          err.status = res.status;
          throw err;
        }
        form.__formspreeDone = true;
        if (lead && typeof window.gtag === 'function') { try { window.gtag('event', 'generate_lead'); } catch (x) {} }
        window.location.href = THANKS;
      })
      .catch(function (err) {
        form.__formspreeSending = false;
        var st = err && err.status;
        if (st && st >= 400 && st < 500 && st !== 429) {
          // Rejected by Formspree (e.g. validation): show the error, re-enable, do not resubmit.
          showError(form, MSG_REJECTED);
          setBusy(form, false);
          return;
        }
        // Network error, 5xx, 429 (or anything unexpected): native fallback so the lead is not lost.
        fallback(form);
      });
  }, true);

  // Back/forward cache restore: re-enable buttons.
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    Array.prototype.forEach.call(document.forms, function (f) {
      if (isFormspree(f)) { f.__formspreeSending = false; f.__formspreeDone = false; setBusy(f, false); }
    });
  });
})();
