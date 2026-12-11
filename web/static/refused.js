// When the server refuses what htmx asks it for, or does not answer: why, above the rest of the
// page. (htmx itself shows nothing then.)
(function () {
  'use strict';

  function tell(text) {
    clear();
    const notice = document.createElement('div');
    notice.id = 'refused';
    notice.className = 'notice bad';
    notice.setAttribute('role', 'alert');
    const inside = document.createElement('div');
    inside.className = 'notice-text';
    inside.textContent = text;
    notice.append(inside);
    const header = document.querySelector('main .page-header');
    header.after(notice);
    notice.scrollIntoView({ block: 'nearest' });
  }

  function clear() {
    const notice = document.getElementById('refused');
    if (notice) notice.remove();
  }

  document.addEventListener('htmx:beforeRequest', clear);
  document.addEventListener('htmx:responseError', (event) => {
    const xhr = event.detail.xhr;
    const plain = (xhr.getResponseHeader('content-type') || '').startsWith('text/plain');
    tell(plain && xhr.responseText ? xhr.responseText : 'That did not work. Try again in a moment.');
  });
  document.addEventListener('htmx:sendError', () => {
    tell('That did not get through. Try again; if it is about a file, choose it anew.');
  });
})();
