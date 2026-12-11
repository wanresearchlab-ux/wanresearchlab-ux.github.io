function initAppearance(session) {
  const toggle = document.querySelector('[data-theme-toggle]');
  if (!toggle) return;
  const root = document.documentElement;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = initAppearance.preference;
  try { preference = localStorage.getItem('wan-lab-theme') || preference; } catch {}
  function apply() {
    const dark = (preference || (media.matches ? 'dark' : 'light')) === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    const label = dark ? toggle.dataset.light : toggle.dataset.dark;
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('title', label);
  }
  toggle.addEventListener('click', () => {
    preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
    initAppearance.preference = preference;
    try { localStorage.setItem('wan-lab-theme', preference); } catch {}
    apply();
  });
  media.addEventListener('change', apply, {signal:session.signal});
  apply();
}

function controlsState(button, active) {
    const label = active ? button.dataset.pause : button.dataset.play;
    button.textContent = active ? 'Ⅱ' : '▶';
    button.setAttribute('aria-label', label);
    button.title = label;
    button.setAttribute('aria-pressed', String(!active));
  }

function initFeatureNetwork(session) {
  const button = document.querySelector('[data-network-play]');
  if (!button) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !reduce.matches;
  function update() {
    button.closest('figure').classList.toggle('network-running', playing);
    controlsState(button, playing);
  }
  button.addEventListener('click', () => { playing = !playing; update(); });
  reduce.addEventListener('change', () => { playing = !reduce.matches; update(); }, {signal:session.signal});
  update();
}

function initHome(session) {
  const band = document.querySelector('[data-news]');
  if (!band) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const entries = [...band.querySelectorAll('li')];
  const rotation = band.querySelector('[data-news-play]');
  const controls = band.querySelector('.ticker-controls');
  let index = 0;
  let timer = 0;
  let playing = !reduce.matches;
  let hovering = false;
  let focused = false;
  function show(next) {
    index = (next + entries.length) % entries.length;
    entries.forEach((entry,i) => { entry.hidden = i !== index; });
  }
  function schedule() {
    window.clearTimeout(timer);
    controlsState(rotation,playing);
    if (playing && entries.length > 1 && !hovering && !focused && !document.hidden) {
      timer = window.setTimeout(() => { show(index + 1); schedule(); }, 6500);
    }
  }
  const stories = band.querySelector('.ticker-list');
  stories.addEventListener('mouseenter', () => { hovering=true; schedule(); });
  stories.addEventListener('mouseleave', () => { hovering=false; schedule(); });
  stories.addEventListener('focusin', () => { focused=true; schedule(); });
  stories.addEventListener('focusout', event => { focused=stories.contains(event.relatedTarget); schedule(); });
  rotation.addEventListener('click', () => { playing=!playing; schedule(); });
  for (const [selector,step] of [['[data-news-prev]',-1],['[data-news-next]',1]]) {
    controls.querySelector(selector).addEventListener('click', () => {show(index+step); schedule();});
  }
  reduce.addEventListener('change', () => {
    playing = !reduce.matches; schedule();
  }, {signal:session.signal});
  document.addEventListener('visibilitychange',schedule,{signal:session.signal});
  session.signal.addEventListener('abort',() => window.clearTimeout(timer),{once:true});
  show(0);schedule();

}

function initFigureViewer() {
  const dialog = document.querySelector('dialog#figure-viewer');
  if (!dialog) return;
  const large = dialog.querySelector('img');
  const zoom = dialog.querySelector('[data-zoom]');
  function setZoom(full) {
    dialog.classList.toggle('full-size',full);
    zoom.setAttribute('aria-pressed',String(full));
    zoom.textContent=full ? zoom.dataset.fit : zoom.dataset.full;
  }
  document.querySelectorAll('[data-enlarge]').forEach(button => {
    button.addEventListener('click',() => {
      const img=button.closest('figure').querySelector('img');
      large.src=img.currentSrc || img.src;
      large.alt=img.alt;
      const figure=button.closest('figure');
      dialog.querySelector('h2').textContent=figure.dataset.figureTitle || figure.querySelector('figcaption')?.textContent || img.alt;
      setZoom(false);
      dialog.showModal();
    });
  });
  zoom.addEventListener('click',() => setZoom(zoom.getAttribute('aria-pressed')!=='true'));
  dialog.querySelector('[data-close]').addEventListener('click',() => dialog.close());
  dialog.addEventListener('click',event => {if(event.target===dialog)dialog.close();});
}

function initResearchFigures(session) {
  const study = document.querySelector('[data-motion-study]');
  if (study) {
    const slider = study.querySelector('input');
    const output = study.querySelector('output');
    const button = study.querySelector('button');
    const curves = [...study.querySelectorAll('[data-agent]')].map(group => ({
      points: group.querySelector('.track').points,
      trail: group.querySelector('.trail'),
      dot: group.querySelector('.agent-dot')
    }));
    let frameId = 0;
    function draw(index) {
      slider.value = index;
      const display = (index * .25) + ' s';
      output.textContent = display;
      slider.setAttribute('aria-valuetext', display);
      curves.forEach(({points, trail, dot}) => {
        const point = points.getItem(index);
        dot.setAttribute('cx', point.x);
        dot.setAttribute('cy', point.y);
        const segment = [];
        for (let i = Math.max(0, index - 8); i <= index; i++) {
          const p = points.getItem(i);
          segment.push(p.x + ',' + p.y);
        }
        trail.setAttribute('points', segment.join(' '));
      });
    }
    function stop() {
      cancelAnimationFrame(frameId);
      frameId = 0;
      button.textContent = '▶ ' + button.dataset.play;
      button.setAttribute('aria-pressed', 'false');
    }
    function start() {
      const first = Number(slider.value) === Number(slider.max) ? 0 : Number(slider.value);
      const started = performance.now();
      button.textContent = 'Ⅱ ' + button.dataset.pause;
      button.setAttribute('aria-pressed', 'true');
      function tick(now) {
        const index = Math.min(Number(slider.max), first + Math.floor((now - started) / 55));
        if (Number(slider.value) !== index) draw(index);
        if (index === Number(slider.max)) stop();
        else frameId = requestAnimationFrame(tick);
      }
      frameId = requestAnimationFrame(tick);
    }
    button.addEventListener('click', () => frameId ? stop() : start());
    slider.addEventListener('input', () => { stop(); draw(Number(slider.value)); });
    session.signal.addEventListener('abort', stop, {once:true});
  }
  const gallery = document.querySelector('[data-film-gallery]');
  if (gallery) {
    const buttons = [...gallery.querySelectorAll('[data-film-button]')];
    const films = [...gallery.querySelectorAll('[data-film]')];
    function select(id) {
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.getAttribute('aria-controls') === id)));
      films.forEach(film => {
        film.hidden = film.id !== id;
        if (film.hidden) film.querySelector('video').pause();
      });
    }
    buttons.forEach(button => button.addEventListener('click', () => select(button.getAttribute('aria-controls'))));
    select(buttons[0].getAttribute('aria-controls'));
  }
}

function initLabPage(previewRoute) {
  'use strict';
  const previous = initLabPage.session;
  if (previous) previous.abort();
  const session = new AbortController();
  initLabPage.session = session;
  document.documentElement.classList.add('js');
  const nav = document.querySelector('#site-nav');
  const toggle = document.querySelector('.menu-toggle');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
  }
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      toggle.focus();
    }
  }, {signal: session.signal});
  const slider = document.querySelector('#theta');
  if (slider) {
    slider.addEventListener('input', () => {
      const value = Number(slider.value);
      document.querySelector('#moving-faces').innerHTML = hingeFigure(value);
      document.querySelector('#angle-output').textContent = value + '°';
      slider.setAttribute('aria-valuetext', value + '°');
    });
  }
  initAppearance(session);
  initHome(session);
  initFeatureNetwork(session);
  initFigureViewer();
  initResearchFigures(session);
  const filters = [...document.querySelectorAll('.filters button')];
  if (!filters.length) return;
  const topics = filters.map(button => button.dataset.topic);
  const query = () => new URLSearchParams(previewRoute ? previewRoute.search : location.search).get('topic');
  function show(topic) {
    if (!topics.includes(topic)) topic = 'all';
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.topic === topic)));
    let count = 0;
    const yearCounts = new Map();
    document.querySelectorAll('.paper').forEach(row => {
      row.hidden = topic !== 'all' && !row.dataset.topic.split(/\s+/).includes(topic);
      if (!row.hidden) {
        count++;
        const year=row.dataset.year;
        yearCounts.set(year, (yearCounts.get(year) || 0) + 1);
      }
    });
    document.querySelectorAll('.year-block').forEach(group => {
      group.hidden = !group.querySelector('.paper:not([hidden])');
    });
    const chart=document.querySelector('[data-pub-chart]');
    if (chart) {
      chart.querySelectorAll('[data-year-bar]').forEach(column => {
        const value=yearCounts.get(column.dataset.yearBar) || 0;
        column.querySelector('b').textContent=value;
        column.querySelector('i').style.height=(100*value/Number(chart.dataset.maximum))+'%';
      });
    }
    const isEnglish = document.documentElement.lang === 'en';
    document.querySelector('#pub-count').textContent = isEnglish ? count + ' papers shown' : '显示 ' + count + ' 篇论文';
    const lang = document.querySelector('.lang');
    lang.setAttribute('href', lang.getAttribute('href').split('?')[0] + (topic === 'all' ? '' : '?topic=' + topic));
  }
  filters.forEach(button => button.addEventListener('click', () => {
    const topic = button.dataset.topic;
    const url = new URL(location.href);
    if (topic === 'all') url.searchParams.delete('topic');
    else url.searchParams.set('topic', topic);
    // Some offline file previews do not support history changes.
    if (previewRoute) previewRoute.setTopic(topic);
    else { try { history.replaceState(null, '', url); } catch {} }
    show(topic);
  }));
  if (!previewRoute) window.addEventListener('popstate', () => show(query()), {signal: session.signal});
  show(query());
}
if (!window.labPreviewMode) initLabPage();
