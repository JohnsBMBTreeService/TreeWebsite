/* Formspree endpoint rotation for the quote forms and the chat widget.
   Each submission goes to the next endpoint in turn; the turn is remembered in
   localStorage under "formspreeTurn" (0 = first endpoint, 1 = second). */
(function () {
  var ENDPOINTS = [
    'https://formspree.io/f/xgayvbgg',
    'https://formspree.io/f/xnpvnkav'
  ];
  var KEY = 'formspreeTurn';

  function getTurn() {
    try { return localStorage.getItem(KEY) === '1' ? 1 : 0; } catch (e) { return 0; }
  }

  window.formspreeRotation = {
    // Returns the endpoint for this submission, then advances the turn for the next one.
    next: function () {
      var turn = getTurn();
      try { localStorage.setItem(KEY, String(turn === 0 ? 1 : 0)); } catch (e) {}
      return ENDPOINTS[turn];
    }
  };
})();
