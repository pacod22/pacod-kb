// The pictures under Explore: how much is where (a treemap), and which entries lead to which
// (a graph). What they show is JSON in the page. What people typed only ever becomes text
// (textContent, text nodes), never markup. Needs the parts of D3 in static/d3.
(function () {
  'use strict';

  const SVG = 'http://www.w3.org/2000/svg';

  function html(tag, className, text) {
    const made = document.createElement(tag);
    made.className = className;
    if (text !== undefined) made.textContent = text;
    return made;
  }

  function svg(tag, attributes, text) {
    const made = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, value);
    if (text !== undefined) made.textContent = text;
    return made;
  }

  function short(text, most) {
    return text.length > most ? text.slice(0, most - 1).trimEnd() + '…' : text;
  }

  // The list says the same: once there is a picture, it need not be open.
  function shown(picture, section) {
    picture.removeAttribute('hidden');
    for (const x of section.querySelectorAll('.only-scripted')) x.hidden = false;
    const list = section.querySelector('details');
    if (list) list.open = false;
  }

  // ── How much is where ──────────────────────────────────────────────

  function treemap(box, data) {
    const total = data.spaces.reduce((n, s) => n + s.parts.reduce((m, p) => m + p.count, 0), 0);
    const bot = document.getElementById('icon-bot');
    // What is nearly nothing is still there to see.
    const least = Math.max(total * 0.02, 1);

    function draw() {
      const width = box.clientWidth;
      const height = Math.round(width < 500 ? 360 : Math.min(width * 0.45, 460));
      box.style.height = height + 'px';
      const root = d3.hierarchy({ children: data.spaces }, (d) => d.children || d.parts)
        .sum((d) => (d.count ? Math.max(d.count, least) : 0))
        .each((d) => {
          if (!d.children && !d.value) d.value = least;
        });
      // An empty space is a leaf: its weight is not in the sums above it yet.
      root.eachAfter((d) => {
        if (d.children) d.value = d.children.reduce((n, c) => n + c.value, 0);
      });
      root.sort((a, b) => b.value - a.value);
      d3.treemap().size([width, height]).round(true).paddingInner(3)
        .paddingTop((d) => (d.depth === 1 ? 30 : 0))
        .paddingRight((d) => (d.depth === 1 ? 4 : 0))
        .paddingBottom((d) => (d.depth === 1 ? 4 : 0))
        .paddingLeft((d) => (d.depth === 1 ? 4 : 0))(root);

      const made = [];
      for (const space of root.children) {
        const group = place(html('div', 'treemap-space level-' + space.data.kind), space);
        const name = html('a', 'treemap-name truncate', space.data.name);
        name.href = space.data.href;
        name.title = space.data.name;
        group.append(name);
        for (const part of space.children || []) {
          const tile = place(html('a', 'treemap-part'), part, space);
          tile.href = part.data.href;
          const agents = part.data.published;
          tile.title = part.data.name + ': ' + part.data.count
            + (agents ? ', ' + agents + ' for agents' : '');
          const width = part.x1 - part.x0, height = part.y1 - part.y0;
          if (width > 56 && height > 24) {
            tile.append(html('span', 'break', part.data.name), ' ', html('b', '', part.data.count));
            if (agents && bot && width > 72 && height > 44) {
              const mark = html('span', 'treemap-agents', agents);
              mark.prepend(bot.content.cloneNode(true));
              tile.append(mark);
            }
          } else {
            tile.setAttribute('aria-label', tile.title);
          }
          group.append(tile);
        }
        made.push(group);
      }
      box.replaceChildren(...made);
    }

    function place(element, node, inside) {
      element.style.left = node.x0 - (inside ? inside.x0 : 0) + 'px';
      element.style.top = node.y0 - (inside ? inside.y0 : 0) + 'px';
      element.style.width = node.x1 - node.x0 + 'px';
      element.style.height = node.y1 - node.y0 + 'px';
      return element;
    }

    box.append(html('div', '')); // style.css hides an empty box, which then has no width
    let width = 0;
    new ResizeObserver(() => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      draw();
    }).observe(box);
  }

  // ── What leads where ───────────────────────────────────────────────

  const LABEL = 24; // characters
  const LETTER = 6.5, LINE = 16; // the size of a name on screen, about: a letter's width, a line

  function graph(picture, data, icons, section) {
    const nodes = data.nodes.map((n) => ({ ...n, near: new Set([n.id]), links: 0 }));
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const pairs = new Map(); // two entries may lead to each other, by several fields
    for (const link of data.links) {
      const key = [link.source, link.target].sort().join(' ');
      if (!pairs.has(key)) pairs.set(key, { source: link.source, target: link.target, says: [] });
      pairs.get(key).says.push(
        byId.get(link.source).title + ' → ' + byId.get(link.target).title + ' (' + link.by + ')');
      byId.get(link.source).near.add(link.target);
      byId.get(link.target).near.add(link.source);
    }
    const links = [...pairs.values()];
    for (const n of nodes) n.r = Math.min(11 + Math.sqrt(n.near.size - 1) * 1.5, 18);

    // As wide, or as high, as the place it is drawn in.
    const shape = Math.sqrt(picture.clientWidth / picture.clientHeight) || 1;
    d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id((n) => n.id).distance(80))
      .force('charge', d3.forceManyBody().strength(-240).distanceMax(500))
      .force('x', d3.forceX().strength(0.06 / shape))
      .force('y', d3.forceY().strength(0.06 * shape))
      .force('apart', d3.forceCollide((n) => n.r + 16))
      .stop()
      .tick(300);

    for (const link of links) {
      link.line = svg('line', {
        class: 'graph-link',
        x1: link.source.x, y1: link.source.y, x2: link.target.x, y2: link.target.y,
      });
      link.line.append(svg('title', {}, link.says.join('\n')));
      picture.append(link.line);
    }
    for (const n of nodes) {
      n.mark = svg('a', {
        class: 'graph-node level-' + n.level + (n.about ? ' about' : ''),
        href: n.href,
        transform: 'translate(' + n.x + ' ' + n.y + ')',
      });
      n.mark.append(
        svg('title', {}, n.title + '\n' + n.type + ', ' + n.space),
        svg('circle', { r: n.r }),
        svg('use', {
          href: '#icon-' + icons.indexOf(n.icon),
          x: -n.r * 0.55, y: -n.r * 0.55, width: n.r * 1.1, height: n.r * 1.1,
        }),
        svg('text', { y: n.r, dy: '1.2em' }, short(n.title, LABEL)),
      );
      for (const name of ['pointerenter', 'focus']) n.mark.addEventListener(name, () => pick(n));
      for (const name of ['pointerleave', 'blur']) n.mark.addEventListener(name, () => pick(null));
      picture.append(n.mark);
    }

    // Names that would cover others are left out, those of the most linked last of all.
    const ranked = [...nodes].sort((a, b) => b.about - a.about || b.near.size - a.near.size);

    function name(unit) {
      const taken = [];
      for (const n of ranked) {
        const half = short(n.title, LABEL).length * LETTER / 2, top = (n.y + n.r) / unit;
        const box = { left: n.x / unit - half, right: n.x / unit + half, top, bottom: top + LINE };
        const free = taken.every((t) => box.right < t.left || box.left > t.right
          || box.bottom < t.top || box.top > t.bottom);
        if (free) taken.push(box);
        n.mark.classList.toggle('unnamed', !free);
      }
    }

    function pick(one) {
      picture.classList.toggle('picked', one !== null);
      for (const n of nodes) n.mark.classList.toggle('near', one !== null && one.near.has(n.id));
      for (const link of links) {
        link.line.classList.toggle('near', link.source === one || link.target === one);
      }
    }

    // What of it is seen: the whole at first, then as it is moved and made larger.
    let view, whole, named;

    function look(x, y, width, height) {
      view = { x, y, width, height };
      picture.setAttribute('viewBox', [x, y, width, height].join(' '));
      // Names keep their size on screen.
      const unit = Math.max(width / picture.clientWidth, height / picture.clientHeight) || 1;
      picture.style.setProperty('--unit', unit);
      if (unit !== named) name(named = unit);
      // A finger moves the picture once there is more of it than is seen; before, the page.
      picture.classList.toggle('zoomed', width < whole * 0.99);
    }

    function all() {
      const room = 60;
      const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
      const left = Math.min(...xs) - room, top = Math.min(...ys) - room;
      const width = Math.max(...xs) + room - left, height = Math.max(...ys) + room - top;
      // A few entries need not fill the whole picture.
      const w = Math.max(width, picture.clientWidth * 0.8), h = Math.max(height, picture.clientHeight * 0.8);
      whole = w;
      look(left - (w - width) / 2, top - (h - height) / 2, w, h);
    }

    function zoom(by, atX = 0.5, atY = 0.5) {
      const width = view.width * by, height = view.height * by;
      if (width < 150 || width > 20000) return;
      look(view.x + (view.width - width) * atX, view.y + (view.height - height) * atY, width, height);
    }

    section.addEventListener('click', (event) => {
      const button = event.target.closest('[data-zoom]');
      if (!button) return;
      if (button.dataset.zoom === 'all') all();
      else zoom(button.dataset.zoom === 'in' ? 0.75 : 1 / 0.75);
    });
    picture.addEventListener('wheel', (event) => {
      if (!event.ctrlKey && !event.metaKey) return; // else the page is scrolled
      event.preventDefault();
      const box = picture.getBoundingClientRect();
      zoom(Math.exp(event.deltaY * 0.005),
        (event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
    }, { passive: false });

    let from = null;
    picture.addEventListener('pointerdown', (event) => {
      const moves = event.pointerType === 'mouse' || picture.classList.contains('zoomed');
      if (!moves || event.button !== 0 || event.target.closest('a')) return;
      from = { x: event.clientX, y: event.clientY, view };
      picture.setPointerCapture(event.pointerId);
      picture.classList.add('moving');
    });
    picture.addEventListener('pointermove', (event) => {
      if (!from) return;
      const unit = parseFloat(picture.style.getPropertyValue('--unit'));
      look(from.view.x - (event.clientX - from.x) * unit, from.view.y - (event.clientY - from.y) * unit,
        from.view.width, from.view.height);
    });
    for (const name of ['pointerup', 'pointercancel']) {
      picture.addEventListener(name, () => {
        from = null;
        picture.classList.remove('moving');
      });
    }
    all();
    new ResizeObserver(() => look(view.x, view.y, view.width, view.height)).observe(picture);
  }

  for (const data of document.querySelectorAll('script[type="application/json"]')) {
    const section = data.closest('.section-card');
    const box = section.querySelector('.treemap');
    const picture = section.querySelector('svg.graph');
    if (box) {
      shown(box, section);
      treemap(box, JSON.parse(data.textContent));
    } else if (picture) {
      shown(picture, section);
      graph(picture, JSON.parse(data.textContent), data.dataset.icons.split(' '), section);
    }
  }
})();
