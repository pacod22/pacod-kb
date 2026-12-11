// A board's cards can be dragged into another column. Each card has a form that says which
// column it is in; dropping it somewhere else sends the form with that one.
(function () {
  'use strict';
  let card = null;

  function columnOf(event) {
    const column = event.target.closest && event.target.closest('.board-column');
    return column && 'open' in column.dataset ? column : null;
  }

  function clear() {
    document.querySelectorAll('.board-column.over').forEach((c) => c.classList.remove('over'));
  }

  document.addEventListener('dragstart', (event) => {
    card = event.target.closest && event.target.closest('.board-card[draggable=true]');
    if (!card) return;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', '');
    card.classList.add('dragged');
  });

  document.addEventListener('dragend', () => {
    if (card) card.classList.remove('dragged');
    card = null;
    clear();
  });

  document.addEventListener('dragover', (event) => {
    const column = card && columnOf(event);
    clear();
    if (!column) return;
    event.preventDefault();
    column.classList.add('over');
  });

  document.addEventListener('drop', (event) => {
    const column = card && columnOf(event);
    if (!column) return;
    event.preventDefault();
    if (column.contains(card)) return;
    const form = card.querySelector('form.board-move');
    const moved = card, before = card.parentNode, next = card.nextSibling;
    column.append(card);
    form.elements.to.value = column.dataset.choice;
    form.addEventListener('htmx:afterRequest', (answer) => {
      if (!answer.detail.successful) before.insertBefore(moved, next);
    }, { once: true });
    form.requestSubmit();
  });

  // A card that cannot be moved stays where it is, whichever way it was to be moved.
  document.addEventListener('htmx:afterRequest', (event) => {
    if (!event.detail.successful && event.target.matches('form.board-move')) event.target.reset();
  });
})();
