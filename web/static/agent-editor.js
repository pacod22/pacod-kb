// The Agent editor's behaviour in the page (web/templates/agents/_editor.html), as pacod-ap's
// editor behaves: choosing a step, the side panel's tabs, a step's switch, Override and Inherit,
// unsaved changes (and a warning before leaving with them), the assistant's Apply, and the
// canvas's pan and zoom. What changes the draft goes to the server: Save, Deploy to dev and
// Publish post the form (#agent-draft), and each change in it asks for the live check.
//
// Every handler is bound once, on the document, so that drawing the editor again (after each
// change) never binds them twice; htmx.onLoad sets up each newly drawn editor.
(function () {
  'use strict';

  var VIEW_KEY = 'kb-agent-view';
  var MIN_ZOOM = 0.3;
  var MAX_ZOOM = 2;
  var dirty = false;
  var view = null; // the canvas's {x, y, k}
  var pan = null; // a pan under way

  function editor() { return document.getElementById('agent-editor'); }
  function form() { return document.getElementById('agent-draft'); }
  function all(root, selector) { return Array.prototype.slice.call(root.querySelectorAll(selector)); }
  function quoted(value) { return window.CSS && CSS.escape ? CSS.escape(value) : value; }

  // ---- unsaved changes ------------------------------------------------------------------

  function setDirty(on) {
    dirty = on;
    var root = editor();
    if (!root) return;
    all(root, '[data-agent-dirty]').forEach(function (el) { el.hidden = !on; });
    all(root, '[data-agent-save]').forEach(function (el) { el.disabled = !on; });
  }

  // The form changed: unsaved, and checked as it is now (the check waits for a pause).
  function changed() {
    setDirty(true);
    var f = form();
    if (f) f.dispatchEvent(new CustomEvent('agent-check'));
  }

  // Deploy to dev and Publish wait until the draft has no errors.
  function syncClean() {
    var root = editor();
    var count = document.getElementById('agent-issue-count');
    if (!root || !count) return;
    var errors = parseInt(count.dataset.errors || '0', 10) > 0;
    all(root, '[data-agent-needs-clean]').forEach(function (el) { el.disabled = errors; });
  }

  window.addEventListener('beforeunload', function (event) {
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = '';
  });

  // ---- the step chosen and the tab open ---------------------------------------------------

  function current(name) {
    var input = document.querySelector('[data-agent-view="' + name + '"]');
    return input ? input.value : '';
  }

  function remember(step, tab) {
    all(document, '[data-agent-view="step"]').forEach(function (el) { el.value = step; });
    all(document, '[data-agent-view="tab"]').forEach(function (el) { el.value = tab; });
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      if (step) url.searchParams.set('step', step); else url.searchParams.delete('step');
      window.history.replaceState(window.history.state, '', url);
    } catch (e) { /* a page opened from a file: the URL stays */ }
  }

  function showTab(tab) {
    var root = editor();
    if (!root) return;
    var step = current('step');
    all(root, '[data-agent-tab]').forEach(function (el) {
      el.setAttribute('aria-selected', el.dataset.agentTab === tab ? 'true' : 'false');
    });
    all(root, '[data-agent-pane]').forEach(function (pane) {
      var shown = pane.dataset.agentPane === tab;
      if (shown && tab === 'step') shown = (pane.dataset.agentStep || '') === step;
      pane.hidden = !shown;
    });
    remember(step, tab);
  }

  function select(step) {
    var root = editor();
    if (!root) return;
    all(root, '[data-agent-node]').forEach(function (el) {
      if (el.dataset.agentNode === step) el.setAttribute('aria-current', 'true');
      else el.removeAttribute('aria-current');
    });
    all(document, '[data-agent-view="step"]').forEach(function (el) { el.value = step; });
    showTab('step');
  }

  // ---- a step on or off -------------------------------------------------------------------

  function syncEnabled(box) {
    var step = box.dataset.agentEnabled;
    var on = box.checked ? 'true' : 'false';
    all(editor(), '[data-agent-node="' + quoted(step) + '"]').forEach(function (el) {
      el.dataset.enabled = on;
    });
    all(editor(), '[data-agent-toggle="' + quoted(step) + '"]').forEach(function (el) {
      el.setAttribute('aria-pressed', on);
    });
  }

  // ---- a setting: inherited or set here ---------------------------------------------------

  function setOwn(field, own) {
    field.dataset.own = own ? 'true' : 'false';
    var box = field.querySelector('[data-agent-own]');
    if (box) box.checked = own;
  }

  function addRow(map) {
    var rows = all(map, '.agent-map-row');
    var copy = rows[rows.length - 1].cloneNode(true);
    all(copy, 'input, textarea').forEach(function (el) { el.value = ''; });
    map.appendChild(copy);
    return copy;
  }

  // The assistant's text put in its setting, set here: kept when the draft is saved.
  function apply(box) {
    if (box.dataset.applied === 'true') return;
    var pane = document.querySelector('[data-agent-step="' + quoted(box.dataset.node) + '"]');
    var field = pane && pane.querySelector('[data-agent-field="' + quoted(box.dataset.field) + '"]');
    if (!field) return;
    var value = JSON.parse(box.querySelector('script[type="application/json"]').textContent);
    setOwn(field, true);
    if (box.dataset.widget === 'type_map') {
      var map = field.querySelector('[data-agent-map]');
      Object.keys(value).forEach(function (key) {
        var rows = all(map, '.agent-map-row');
        var row = rows.find(function (r) { return r.querySelector('input').value.trim() === key; })
          || rows.find(function (r) {
            return !r.querySelector('input').value.trim() && !r.querySelector('textarea').value.trim();
          })
          || addRow(map);
        row.querySelector('input').value = key;
        row.querySelector('textarea').value = value[key];
      });
    } else {
      var input = field.querySelector('.agent-own [name$=".v_' + box.dataset.field + '"]');
      if (input) input.value = value;
    }
    box.dataset.applied = 'true';
    var button = box.querySelector('[data-agent-apply]');
    if (button) button.hidden = true;
    var done = box.querySelector('.agent-applied');
    if (done) done.hidden = false;
    changed();
  }

  // ---- the canvas -------------------------------------------------------------------------

  function clamp(k) { return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, k)); }

  function paint(canvas) {
    var stage = canvas.querySelector('[data-agent-stage]');
    if (!stage || !view) return;
    stage.style.transform = 'translate(' + view.x + 'px, ' + view.y + 'px) scale(' + view.k + ')';
    canvas.style.backgroundPosition = view.x + 'px ' + view.y + 'px';
    canvas.style.backgroundSize = 20 * view.k + 'px ' + 20 * view.k + 'px';
    try { sessionStorage.setItem(VIEW_KEY, JSON.stringify(view)); } catch (e) { /* not kept */ }
  }

  function fit(canvas) {
    var stage = canvas.querySelector('[data-agent-stage]');
    if (!stage) return;
    var w = parseFloat(stage.dataset.width) || 1;
    var h = parseFloat(stage.dataset.height) || 1;
    var cw = canvas.clientWidth;
    var ch = canvas.clientHeight;
    var pad = 32;
    var k = clamp(Math.min(1, (cw - 2 * pad) / w, (ch - 2 * pad) / h));
    view = { x: (cw - w * k) / 2, y: Math.max(pad, (ch - h * k) / 2), k: k };
    paint(canvas);
  }

  function zoom(canvas, factor, cx, cy) {
    if (!view) fit(canvas);
    var k = clamp(view.k * factor);
    var f = k / view.k;
    view = { x: cx - (cx - view.x) * f, y: cy - (cy - view.y) * f, k: k };
    paint(canvas);
  }

  function setUpCanvas(root) {
    var canvas = root.querySelector('[data-agent-canvas]');
    if (!canvas) return;
    if (!view) {
      try { view = JSON.parse(sessionStorage.getItem(VIEW_KEY) || 'null'); } catch (e) { view = null; }
    }
    if (view && typeof view.k === 'number') paint(canvas); else fit(canvas);
  }

  document.addEventListener('pointerdown', function (event) {
    var canvas = event.target.closest('[data-agent-canvas]');
    if (!canvas || event.button !== 0) return;
    if (event.target.closest('.agent-node, .agent-controls')) return;
    if (!view) fit(canvas);
    pan = { canvas: canvas, x: event.clientX, y: event.clientY, vx: view.x, vy: view.y };
    canvas.classList.add('panning');
    canvas.setPointerCapture(event.pointerId);
  });

  document.addEventListener('pointermove', function (event) {
    if (!pan) return;
    view = { x: pan.vx + event.clientX - pan.x, y: pan.vy + event.clientY - pan.y, k: view.k };
    paint(pan.canvas);
  });

  function endPan() {
    if (!pan) return;
    pan.canvas.classList.remove('panning');
    pan = null;
  }
  document.addEventListener('pointerup', endPan);
  document.addEventListener('pointercancel', endPan);

  // The wheel zooms where the pointer is, as xyflow's canvas does (a pinch is the wheel with
  // ctrl, faster); dragging the ground moves the view.
  document.addEventListener('wheel', function (event) {
    var canvas = event.target.closest && event.target.closest('[data-agent-canvas]');
    if (!canvas) return;
    event.preventDefault();
    var box = canvas.getBoundingClientRect();
    var rate = event.ctrlKey ? 0.01 : 0.002;
    zoom(canvas, Math.exp(-event.deltaY * rate), event.clientX - box.left, event.clientY - box.top);
  }, { passive: false });

  // ---- clicks -----------------------------------------------------------------------------

  document.addEventListener('click', function (event) {
    var t = event.target;
    if (!(t instanceof Element) || !t.closest('#agent-editor')) {
      closeMenus(null);
      return;
    }
    var el;
    closeMenus(t.closest('details.agent-menu'));

    if ((el = t.closest('[data-agent-toggle]'))) {
      var box = form().querySelector('[data-agent-enabled="' + quoted(el.dataset.agentToggle) + '"]');
      if (box) {
        box.checked = !box.checked;
        box.dispatchEvent(new Event('change', { bubbles: true }));
      }
    } else if ((el = t.closest('[data-agent-select]'))) {
      select(el.dataset.agentSelect);
    } else if ((el = t.closest('[data-agent-tab]'))) {
      event.preventDefault();
      showTab(el.dataset.agentTab);
    } else if ((el = t.closest('[data-agent-override]'))) {
      var field = el.closest('[data-agent-field]');
      setOwn(field, true);
      changed();
      var first = field.querySelector('.agent-own input, .agent-own select, .agent-own textarea');
      if (first) first.focus();
    } else if ((el = t.closest('[data-agent-inherit]'))) {
      setOwn(el.closest('[data-agent-field]'), false);
      changed();
    } else if ((el = t.closest('[data-agent-reveal]'))) {
      var open = el.getAttribute('aria-expanded') !== 'true';
      el.setAttribute('aria-expanded', open ? 'true' : 'false');
      var text = el.parentElement.querySelector('.agent-inherited-text');
      if (text) text.hidden = !open;
    } else if ((el = t.closest('[data-agent-add-row]'))) {
      var row = addRow(el.closest('[data-agent-field]').querySelector('[data-agent-map]'));
      row.querySelector('input').focus();
    } else if ((el = t.closest('[data-agent-aim]'))) {
      var aim = document.querySelector('select[name="' + quoted(el.dataset.agentAim) + '.assist_field"]');
      if (aim) {
        aim.value = el.dataset.field;
        aim.closest('[data-agent-assist]').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        var ask = aim.closest('[data-agent-assist]').querySelector('textarea');
        if (ask) ask.focus({ preventScroll: true });
      }
    } else if ((el = t.closest('[data-agent-apply]'))) {
      apply(el.closest('[data-suggestion]'));
    } else if ((el = t.closest('[data-agent-apply-all]'))) {
      all(el.parentElement, '[data-suggestion]').forEach(apply);
      el.disabled = true;
    } else if ((el = t.closest('[data-agent-zoom]'))) {
      var canvas = el.closest('[data-agent-canvas]');
      if (el.dataset.agentZoom === 'fit') fit(canvas);
      else zoom(canvas, el.dataset.agentZoom === 'in' ? 1.2 : 1 / 1.2, canvas.clientWidth / 2, canvas.clientHeight / 2);
    } else if ((el = t.closest('[data-agent-dialog]'))) {
      var dialog = document.getElementById(el.dataset.agentDialog);
      if (dialog && !dialog.open) dialog.showModal();
    } else if ((el = t.closest('[data-agent-close]'))) {
      var closing = el.closest('dialog');
      if (closing) closing.close();
    } else if ((el = t.closest('[data-agent-dismiss]'))) {
      el.closest('[data-agent-banner]').remove();
    } else if ((el = t.closest('[data-agent-discard]'))) {
      if (!dirty || window.confirm('Discard the changes not saved?')) {
        setDirty(false);
        window.location.reload();
      }
    }
  });

  function closeMenus(keep) {
    all(document, 'details.agent-menu[open]').forEach(function (menu) {
      if (menu !== keep) menu.open = false;
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeMenus(null);
    // Enter in a field of the form is not a Save (as in pacod-ap's editor): Save is the button.
    var t = event.target;
    if (event.key === 'Enter' && t instanceof HTMLInputElement && t.closest('#agent-draft')) {
      event.preventDefault();
    }
  });

  // ---- typing in the form -----------------------------------------------------------------

  function edited(event) {
    var t = event.target;
    if (!(t instanceof Element) || !t.closest('#agent-draft')) return;
    if (t.closest('[data-agent-transient]')) return;
    if (t.matches('[data-agent-enabled]')) syncEnabled(t);
    changed();
  }
  document.addEventListener('input', edited);
  document.addEventListener('change', function (event) {
    // A text field's change follows its input events: only boxes and lists are new here.
    if (event.target instanceof Element && event.target.matches('input[type="checkbox"], select')) {
      edited(event);
    }
  });

  // ---- each newly drawn editor ------------------------------------------------------------

  function setUp(root) {
    if (root.id === 'agent-issue-count') { syncClean(); return; }
    var editorRoot = root.id === 'agent-editor' ? root : root.querySelector && root.querySelector('#agent-editor');
    if (!editorRoot) return;
    setDirty(false); // drawn from the draft as stored
    setUpCanvas(editorRoot);
    syncClean();
    remember(current('step'), current('tab'));
  }

  // After every answer, out-of-band swaps included (the live check's count).
  document.addEventListener('htmx:afterOnLoad', syncClean);
  document.addEventListener('htmx:afterSettle', syncClean);

  if (window.htmx) {
    window.htmx.onLoad(setUp);
  } else {
    document.addEventListener('DOMContentLoaded', function () { setUp(document.body); });
  }
})();
