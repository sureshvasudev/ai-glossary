(() => {
  'use strict';

  const state = { categories: [], terms: [], byId: new Map(), daily: [], level: 'all', query: '' };
  const main = document.getElementById('main');
  const sidebar = document.getElementById('sidebar');
  const search = document.getElementById('search');

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const catById = (id) => state.categories.find((c) => c.id === id);
  const levelOk = (t) => state.level === 'all' || t.level === state.level;
  const badge = (lvl) => `<span class="badge ${esc(lvl)}">${esc(lvl)}</span>`;

  async function load() {
    const cats = await fetch('data/categories.json').then((r) => r.json());
    cats.sort((a, b) => a.order - b.order);
    state.categories = cats;
    const lists = await Promise.all(cats.map((c) =>
      fetch(`data/terms/${c.id}.json`).then((r) => (r.ok ? r.json() : [])).catch(() => [])
    ));
    lists.forEach((list, i) => list.forEach((t) => {
      t.category = cats[i].id;
      state.terms.push(t);
      state.byId.set(t.id, t);
    }));
    state.daily = await fetch('daily/index.json').then((r) => (r.ok ? r.json() : [])).catch(() => []);
    // Only publish illustrations whose date has arrived (viewer's local date).
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    state.daily = state.daily.filter((d) => d.date <= today);
    state.daily.sort((a, b) => b.date.localeCompare(a.date));
    renderSidebar();
    route();
  }

  const dailyFor = (termId) => state.daily.find((d) => d.term_id === termId);

  function renderDailyGallery() {
    document.title = 'Daily illustrations | AI Glossary';
    main.innerHTML = `
      <div class="section-head"><h1>🎬 Daily illustrations</h1>
      <p>One interactive illustration a day, each explaining a glossary term visually. Newest first.</p></div>
      ${state.daily.length ? `<div class="term-list">${state.daily.map((d) => {
        const t = state.byId.get(d.term_id);
        return `<a class="term-card daily-card" href="#/d/${esc(d.date)}">
          ${d.thumb ? `<img src="${esc(d.thumb)}" alt="" loading="lazy">` : ''}
          <h3><span>${esc(d.title || (t && t.term) || d.term_id)}</span><span class="date">${esc(d.date)}</span></h3>
          <p>${esc(d.caption || (t && t.one_liner) || '')}</p></a>`;
      }).join('')}</div>` : `<p class="empty">The first illustration is coming soon. Check back tomorrow!</p>`}`;
  }

  function renderDaily(date) {
    const d = state.daily.find((x) => x.date === date);
    if (!d) { main.innerHTML = `<p class="empty">No illustration for that date. <a href="#/daily">See all</a></p>`; return; }
    const t = state.byId.get(d.term_id);
    const dir = d.path.replace(/[^/]*$/, '');
    const i = state.daily.indexOf(d);
    const newer = state.daily[i - 1], older = state.daily[i + 1];
    document.title = `${d.title || d.term_id} | Daily illustration`;
    main.innerHTML = `
      <article class="daily-view">
        <div class="crumbs"><a href="#/daily">🎬 Daily illustrations</a> › ${esc(d.date)}</div>
        <h1>${esc(d.title || (t && t.term) || d.term_id)}</h1>
        ${d.caption ? `<p class="aka">${esc(d.caption)}</p>` : ''}
        <iframe class="sim-frame" src="${esc(d.path)}" title="${esc(d.title || d.term_id)}" loading="lazy" sandbox="allow-scripts allow-same-origin"></iframe>
        <div class="actions">
          <a class="btn" href="${esc(d.path)}" target="_blank" rel="noopener">⤢ Open full screen</a>
          <a class="btn" href="${esc(dir)}${esc(d.term_id)}.mp4" download>🎞️ Download video</a>
          <a class="btn" href="${esc(dir)}carousel.pdf" download>📑 Download carousel PDF</a>
          ${t ? `<a class="btn" href="#/t/${encodeURIComponent(t.id)}">📖 Read the full “${esc(t.term)}” entry</a>` : ''}
        </div>
        <div class="pager">
          ${older ? `<a href="#/d/${esc(older.date)}">← ${esc(older.date)}</a>` : '<span></span>'}
          ${newer ? `<a href="#/d/${esc(newer.date)}">${esc(newer.date)} →</a>` : '<span></span>'}
        </div>
      </article>`;
  }

  function renderSidebar() {
    const hash = location.hash;
    const total = state.terms.filter(levelOk).length;
    let html = `<h4>Browse</h4><a href="#/" class="${hash === '' || hash === '#/' ? 'active' : ''}">🏠 Home</a>`;
    html += `<a href="#/all" class="${hash === '#/all' ? 'active' : ''}"><span>🔤 All terms A–Z</span><span class="count">${total}</span></a>`;
    html += `<a href="#/daily" class="${hash.startsWith('#/d') ? 'active' : ''}"><span>🎬 Daily illustrations</span><span class="count">${state.daily.length}</span></a>`;
    html += `<h4>Categories</h4>`;
    for (const c of state.categories) {
      const n = state.terms.filter((t) => t.category === c.id && levelOk(t)).length;
      const active = hash === `#/c/${c.id}` || (hash.startsWith('#/t/') && state.byId.get(decodeURIComponent(hash.slice(4)))?.category === c.id);
      html += `<a href="#/c/${esc(c.id)}" class="${active ? 'active' : ''}"><span>${c.icon} ${esc(c.name)}</span><span class="count">${n}</span></a>`;
    }
    sidebar.innerHTML = html;
  }

  function termCard(t, showCat) {
    const c = catById(t.category);
    return `<a class="term-card" href="#/t/${encodeURIComponent(t.id)}">
      <h3><span>${esc(t.term)}</span>${badge(t.level)}</h3>
      <p>${esc(t.one_liner)}</p>
      ${showCat && c ? `<div class="cat">${c.icon} ${esc(c.name)}</div>` : ''}
    </a>`;
  }

  function dailyTerm() {
    if (!state.terms.length) return null;
    const sorted = [...state.terms].sort((a, b) => a.id.localeCompare(b.id));
    const day = Math.floor(Date.now() / 86400000);
    // Simple deterministic shuffle so consecutive days hop between categories.
    return sorted[(day * 7919) % sorted.length];
  }

  function renderHome() {
    const totd = dailyTerm();
    const levels = ['beginner', 'intermediate', 'advanced'].map((l) => state.terms.filter((t) => t.level === l).length);
    main.innerHTML = `
      <section class="hero">
        <h1>The AI Glossary: from Machine Learning to Agentic AI</h1>
        <p>Every term explained the same way: a one-liner, then <b>what</b> it is, <b>why</b> it matters, <b>how</b> it works, <b>when</b> and <b>where</b> to use it, its <b>pros and cons</b>, and a concrete <b>example</b>. Written for everyone, from the curious beginner to the practising engineer.</p>
      </section>
      <div class="stats">
        <div class="stat"><b>${state.terms.length}</b><span>terms</span></div>
        <div class="stat"><b>${state.categories.length}</b><span>categories</span></div>
        <div class="stat"><b>${levels[0]}</b><span>beginner</span></div>
        <div class="stat"><b>${levels[1]}</b><span>intermediate</span></div>
        <div class="stat"><b>${levels[2]}</b><span>advanced</span></div>
      </div>
      ${totd ? `<div class="totd"><div class="eyebrow">Term of the day</div>
        <h2><a href="#/t/${encodeURIComponent(totd.id)}">${esc(totd.term)}</a> ${badge(totd.level)}</h2>
        <p>${esc(totd.one_liner)}</p></div>` : ''}
      <div class="cat-grid">
        ${state.categories.map((c) => {
          const n = state.terms.filter((t) => t.category === c.id).length;
          return `<a class="cat-card" href="#/c/${esc(c.id)}"><div class="icon">${c.icon}</div>
            <h3>${c.order}. ${esc(c.name)}</h3><p>${esc(c.summary)}</p><div class="n">${n} terms →</div></a>`;
        }).join('')}
      </div>`;
  }

  function renderList(title, subtitle, terms, showCat) {
    const list = terms.filter(levelOk);
    main.innerHTML = `
      <div class="section-head"><h1>${title}</h1><p>${subtitle}</p></div>
      ${list.length ? `<div class="term-list">${list.map((t) => termCard(t, showCat)).join('')}</div>`
        : `<p class="empty">No terms match. Try another level or search.</p>`}`;
  }

  function renderCategory(id) {
    const c = catById(id);
    if (!c) return renderHome();
    const terms = state.terms.filter((t) => t.category === id);
    renderList(`${c.icon} ${esc(c.name)}`, esc(c.summary), terms, false);
  }

  function renderAll() {
    const terms = [...state.terms].sort((a, b) => a.term.localeCompare(b.term));
    renderList('All terms A–Z', `${terms.length} terms across ${state.categories.length} categories.`, terms, true);
  }

  function renderSearch(q) {
    const needle = q.toLowerCase();
    const score = (t) => {
      const name = t.term.toLowerCase();
      const aka = (t.aka || []).join(' ').toLowerCase();
      if (name === needle || aka.split(' ').includes(needle)) return 100;
      if (name.startsWith(needle)) return 80;
      if (name.includes(needle) || aka.includes(needle)) return 60;
      if ((t.tags || []).join(' ').toLowerCase().includes(needle)) return 40;
      if (t.one_liner.toLowerCase().includes(needle)) return 30;
      if ([t.what, t.how, t.why].join(' ').toLowerCase().includes(needle)) return 10;
      return 0;
    };
    const hits = state.terms.map((t) => [score(t), t]).filter(([s]) => s > 0)
      .sort((a, b) => b[0] - a[0] || a[1].term.localeCompare(b[1].term)).map(([, t]) => t);
    renderList(`Results for “${esc(q)}”`, `${hits.filter(levelOk).length} matching terms.`, hits, true);
  }

  function facet(label, body, cls = '') {
    if (!body) return '';
    return `<section class="facet ${cls}"><h2>${label}</h2><p>${esc(body)}</p></section>`;
  }

  function renderTerm(id) {
    const t = state.byId.get(id);
    if (!t) { main.innerHTML = `<p class="empty">Term not found. <a href="#/">Back home</a></p>`; return; }
    const c = catById(t.category);
    const siblings = state.terms.filter((x) => x.category === t.category);
    const i = siblings.indexOf(t);
    const prev = siblings[i - 1], next = siblings[i + 1];
    const related = (t.related || []).map((r) => state.byId.get(r)).filter(Boolean);
    const hasPC = (t.pros && t.pros.length) || (t.cons && t.cons.length);
    document.title = `${t.term} | AI Glossary`;
    main.innerHTML = `
      <article class="term-detail">
        <div class="crumbs"><a href="#/">Home</a> › <a href="#/c/${esc(c.id)}">${c.icon} ${esc(c.name)}</a></div>
        <h1>${esc(t.term)}</h1>
        <div class="aka">${badge(t.level)} ${t.aka && t.aka.length ? ' Also known as: ' + t.aka.map(esc).join(', ') : ''}</div>
        <div class="one-liner">${esc(t.one_liner)}</div>
        ${(() => { const d = dailyFor(t.id); if (!d) return '';
          return `<a class="sim-banner" href="#/d/${esc(d.date)}">
            ${d.thumb ? `<img src="${esc(d.thumb)}" alt="" loading="lazy">` : ''}
            <span><b>🎬 Watch the illustration</b><br><small>${esc(d.caption || 'See this idea animated, step by step.')}</small></span></a>`; })()}
        ${facet('What it is', t.what)}
        ${facet('Why it matters', t.why)}
        ${facet('How it works', t.how)}
        ${facet('When to use it', t.when)}
        ${facet('Where you see it', t.where)}
        ${hasPC ? `<div class="pc">
          <section class="facet pros"><h2>Pros</h2><ul>${(t.pros || []).map((p) => `<li>${esc(p)}</li>`).join('')}</ul></section>
          <section class="facet cons"><h2>Cons</h2><ul>${(t.cons || []).map((p) => `<li>${esc(p)}</li>`).join('')}</ul></section>
        </div>` : ''}
        ${facet('Example', t.example, 'example')}
        ${related.length ? `<div class="related"><b>Related:</b> ${related.map((r) => `<a href="#/t/${encodeURIComponent(r.id)}">${esc(r.term)}</a>`).join('')}</div>` : ''}
        <div class="actions">
          <button id="copy-link" type="button">🔗 Copy link</button>
          <button id="copy-post" type="button">📋 Copy as LinkedIn post</button>
        </div>
        <div class="pager">
          ${prev ? `<a href="#/t/${encodeURIComponent(prev.id)}">← ${esc(prev.term)}</a>` : '<span></span>'}
          ${next ? `<a href="#/t/${encodeURIComponent(next.id)}">${esc(next.term)} →</a>` : '<span></span>'}
        </div>
      </article>`;
    const flash = (btn, msg) => { const old = btn.textContent; btn.textContent = msg; setTimeout(() => (btn.textContent = old), 1500); };
    document.getElementById('copy-link').addEventListener('click', (e) => {
      navigator.clipboard.writeText(location.href).then(() => flash(e.target, '✓ Copied'));
    });
    document.getElementById('copy-post').addEventListener('click', (e) => {
      const lines = [
        `🧠 AI term of the day: ${t.term}`, '', t.one_liner, '',
        `❓ Why it matters: ${t.why}`, '',
        `⚙️ How it works: ${t.how}`, '',
        `💡 Example: ${t.example}`, '',
        `Full explanation: ${location.href}`, '',
        `#AI #MachineLearning #GenAI #${c.name.split(/[^A-Za-z]/)[0]}`
      ];
      navigator.clipboard.writeText(lines.join('\n')).then(() => flash(e.target, '✓ Copied'));
    });
  }

  function route() {
    const hash = decodeURIComponent(location.hash || '#/');
    if (hash.startsWith('#/t/')) renderTerm(hash.slice(4));
    else if (hash.startsWith('#/d/')) renderDaily(hash.slice(4));
    else if (hash === '#/daily') renderDailyGallery();
    else {
      document.title = 'AI Glossary: from Machine Learning to Agentic AI';
      if (state.query) renderSearch(state.query);
      else if (hash.startsWith('#/c/')) renderCategory(hash.slice(4));
      else if (hash === '#/all') renderAll();
      else renderHome();
    }
    renderSidebar();
    window.scrollTo(0, 0);
  }

  search.addEventListener('input', () => {
    state.query = search.value.trim();
    if (state.query && location.hash.startsWith('#/t/')) history.replaceState(null, '', '#/all');
    route();
  });
  window.addEventListener('hashchange', () => {
    if (/^#\/(t|c|d)\/|^#\/daily/.test(location.hash)) { state.query = ''; search.value = ''; }
    route();
  });
  document.querySelectorAll('.level-filter button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.level-filter button').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    state.level = b.dataset.level;
    route();
  }));
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== search) { e.preventDefault(); search.focus(); }
  });

  load().catch((err) => {
    main.innerHTML = `<p class="empty">Could not load the glossary data. If you opened this file directly, serve it over HTTP (for example <code>python3 -m http.server</code>).</p>`;
    console.error(err);
  });
})();
