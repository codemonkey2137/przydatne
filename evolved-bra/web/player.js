const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const names = new Map([
  ['none', 'Bez stanika'],
  ['sports_standard', 'Sportowy · Standard'], ['sports_evolved', 'Sportowy · Evolved'],
  ['regular_standard', 'Klasyczny · Standard'], ['regular_evolved', 'Klasyczny · Evolved'],
]);
const moves = new Map([
  ['walk', 'Marsz'], ['up', 'Wejście po schodach'], ['down', 'Zejście po schodach'],
  ['run', 'Bieg'], ['fast', 'Szybki bieg'], ['jump', 'Skok'], ['jog', 'Trucht'],
  ['quick', 'Drobny krok'], ['cut', 'Zmiana kierunku'], ['bend', 'Marsz w pochyleniu'],
]);
const picks = $$('#choices select'), move = $('#move'), canvas = $('#gl'), seek = $('#seek');
const number = (n, digits) => n.toFixed(digits).replace('.', ',');
const change = n => (n > 0 ? '−' : n < 0 ? '+' : '') + number(Math.abs(n), 1) + '%';
const measures = ['Ruch', 'Obciążenie', 'Barki', 'Ucisk'];
function values(m, c) {
  return [change(m.sway), change(m.root), number(c.strap_kpa, 1) + ' kPa', number(c.tight, 2)];
}
function report(dl, c) {
  let titles = measures, numbers;
  if (c.quad) numbers = values(c, c);
  else {
    titles = ['Na boki', 'Góra–dół', 'Przód–tył'];
    numbers = titles.map((_, i) => number((c.mm[0][i] + c.mm[1][i]) / 2, 1) + ' mm');
  }
  dl.replaceChildren(...titles.map((title, i) => {
    const row = document.createElement('div');
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = title;
    const [value, unit] = numbers[i].split(' ');
    dd.textContent = value;
    if (unit) {
      const small = document.createElement('small');
      small.textContent = ' ' + unit;
      dd.append(small);
    }
    row.append(dt, dd);
    return row;
  }));
}
async function request(path, binary = false) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const r = await fetch(new URL(path, import.meta.url), {signal: controller.signal});
    if (!r.ok) throw Error(path + ' (HTTP ' + r.status + ')');
    return await (binary ? r.arrayBuffer() : r.json());
  } catch (e) {
    if (e.name === 'AbortError') throw Error('Przekroczono czas pobierania ' + path);
    throw e;
  } finally { clearTimeout(timer); }
}

// The results remain available on devices without WebGL.
let results;
const activity = $('#activity');
async function resultsTable() {
  const target = $('#table');
  if (!results) {
    target.textContent = 'Wczytuję dane…';
    try {
      results = await request('../results/six_moves.json');
      activity.replaceChildren(new Option('Średnia z 6 aktywności', 'mean'));
      for (const [key, title] of moves) if (Object.values(results).every(c => c.moves[key])) activity.add(new Option(title, key));
    } catch (e) {
      target.textContent = 'Nie udało się wczytać wyników. ' + e.message;
      return;
    }
  }
  const table = document.createElement('table');
  const header = table.createTHead().insertRow();
  for (const title of ['Krój', ...measures]) {
    const th = document.createElement('th');
    th.scope = 'col'; th.textContent = title; header.append(th);
  }
  const body = table.createTBody();
  for (const [key, label] of names) {
    const c = results[key];
    if (!c) continue;
    const row = body.insertRow(), th = document.createElement('th');
    th.scope = 'row'; th.textContent = label; row.append(th);
    const m = activity.value === 'mean' ? c : c.moves[activity.value];
    values(m, c).forEach((value, i) => {
      const cell = row.insertCell();
      cell.dataset.title = measures[i]; cell.textContent = value;
    });
  }
  target.replaceChildren(table);
}
let dirty = true;
function setTab(stats) {
  $('#results').hidden = !stats; $('#viewer').hidden = stats;
  $('#stats').setAttribute('aria-pressed', stats);
  $('#models').setAttribute('aria-pressed', !stats);
  if (stats) resultsTable();
  dirty = true;
}
activity.onchange = resultsTable;
$('#stats').onclick = () => setTab(true);
$('#models').onclick = () => setTab(false);
$('#about').onclick = () => $('#help').showModal();
$('#help').onclose = () => { dirty = true; };
$('#retry').onclick = () => location.reload();
function notify(message, error = false) {
  $('#status').textContent = message;
  $('#retry').hidden = !error;
  $('#notice').hidden = !message;
}
function fail(e) {
  $('#tools').disabled = $('#params').disabled = true;
  notify(e.message + ' Możesz też otworzyć zakładkę „Wyniki”.', true);
  $('#transport').disabled = true;
}

async function start() {
  if (!canvas.getContext('webgl2', {alpha:true, antialias:true})) {
    throw Error('Do wyświetlania modeli potrzebna jest obsługa WebGL 2.');
  }
  let received = 0, initializing = true;
  async function asset(path, binary) {
    const data = await request('data/' + path, binary);
    if (initializing) notify('Wczytuję sylwetkę… ' + (++received) + '/4');
    return data;
  }
  const [THREE, {OrbitControls}, {makeFigureClass, FABRIC}, info, raw, rest, index] = await Promise.all([
    import('./three.module.min.js'), import('./OrbitControls.js'), import('./viewer.js?v=1.1'),
    asset('info.json'), asset('body.json'), asset('stand.bin', true), asset('moves/index.json')
  ]).finally(() => { initializing = false; });
  if (rest.byteLength !== info.nodes * 6) throw Error('Brakuje części geometrii sylwetki.');
  const Figure = makeFigureClass(info, raw, new Uint16Array(rest));
  for (const [,color, label] of FABRIC) {
    const span = document.createElement('span'), bar = document.createElement('i');
    bar.style.background = color; span.append(bar, label); $('#scale').append(span);
  }
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true});
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setScissorTest(true);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail(Error('Utracono połączenie z WebGL.')); });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  const cam = new THREE.PerspectiveCamera(28, 1, .035, 10);
  const orbit = new OrbitControls(cam, canvas);
  orbit.enablePan = false; orbit.minDistance = .45; orbit.maxDistance = 2.45;
  orbit.target.set(0, -.024, .015);
  cam.position.set(-.53, .096, 1.095);
  orbit.update(); orbit.saveState();
  orbit.addEventListener('change', () => { dirty = true; });
  $('#reset').onclick = () => orbit.reset();
  function zoom(factor) {
    cam.position.sub(orbit.target).multiplyScalar(factor).add(orbit.target);
    orbit.update(); dirty = true;
  }
  $('#zoomIn').onclick = () => zoom(.82);
  $('#zoomOut').onclick = () => zoom(1/.82);
  const size = $('#size'), dialog = $('#capture'), download = $('#download'), preview = $('#preview');
  const tune = $('#tune'), settings = $('#settings'), sliders = $$('#params input');
  let solo = null, recording = false, controller, link, custom;
  function dimensions() {
    for (const opt of size.options) opt.textContent = (+opt.value * (solo === null ? 2 : 1)) + '×' + opt.value;
  }
  function showSettings(show) {
    settings.hidden = !show;
    tune.setAttribute('aria-expanded', String(show));
    dirty = true;
  }
  showSettings(matchMedia('(min-width: 68rem) and (min-height: 47rem)').matches);
  tune.onclick = () => showSettings(settings.hidden);
  function adjust() {
    const values = {};
    for (const control of sliders) {
      const v = values[control.id] = +control.value;
      const label = control.id === 'gravity' ? number(v,2) + ' g' : Math.round(100*v) + '%';
      control.parentElement.querySelector('output').value = label;
      control.setAttribute('aria-valuetext', label);
    }
    custom = sliders.some(input => +input.value !== 1) ? values : null;
    tune.toggleAttribute('data-modified', !!custom);
    $('#modelNote').hidden = !custom;
    const readings = new Map();
    for (const figure of new Set(pair)) readings.set(figure, figure.tune(custom));
    $$('#measurements dl').forEach((dl, i) => report(dl, readings.get(pair[i])));
    dirty = true;
  }
  sliders.forEach(control => { control.oninput = adjust; });
  $('#defaults').onclick = () => {
    sliders.forEach(el => { el.value = el.defaultValue; });
    adjust();
  };
  $('#compare').onclick = () => {
    if (solo !== null) $$('.focus')[solo].click();
    const sport = picks.find(p => p.value.startsWith('sports_'))?.value || 'sports_standard';
    picks[0].value = sport; picks[1].value = 'none';
    refresh();
  };
  $$('.focus').forEach((button, i) => {
    button.onclick = () => {
      solo = solo === i ? null : i;
      if (solo === null) delete $('#viewer').dataset.solo;
      else $('#viewer').dataset.solo = String(solo);
      dimensions();
      button.title = solo === null ? 'Powiększ wariant ' + 'AB'[i] : 'Pokaż oba warianty';
      button.setAttribute('aria-label', button.title);
      button.querySelector('use').setAttribute('href', solo === null ? '#expand' : '#split');
      dirty = true;
    };
  });

  // Use only pairs actually present in export.py's index. Ignore outdated downloads.
  const types = [...new Set(index.map(n => n.slice(0, n.lastIndexOf('-'))))];
  const keys = [...new Set([...names.keys(), ...types])].filter(key => types.includes(key));
  const cache = new Map();
  function load(key) {
    if (!cache.has(key)) {
      const file = 'data/moves/' + encodeURIComponent(key);
      const entry = Promise.all([request(file + '.json'), request(file + '.bin', true)]).then(([c,b]) => {
        if (b.byteLength !== 6 * c.frames * c.nodes || c.chest.length !== c.frames) {
          throw Error('Niekompletna animacja ' + key + '.');
        }
        return new Figure(c, new Uint16Array(b));
      }).catch(e => { cache.delete(key); throw e; });
      cache.set(key, entry);
    }
    return cache.get(key);
  }

  let sequence = 0, pair = [], current, loading = true;
  async function refresh() {
    const id = ++sequence;
    const options = [...moves].filter(([m]) => picks.every(p => index.includes(p.value + '-' + m)));
    const previous = move.value;
    move.replaceChildren(...options.map(([m, label]) => new Option(label, m)));
    move.value = [previous, 'run', options[0]?.[0]].find(m => options.some(o => o[0] === m)) || '';
    move.disabled = options.length <= 1;
    const selected = move.value;
    loading = true; $('#params').disabled = $('#tools').disabled = $('#transport').disabled = true;
    $('#viewer').setAttribute('aria-busy', 'true');
    notify('Wczytuję warianty… 0/2');
    let ready = 0;
    try {
      if (!selected) throw Error('Te warianty nie mają wspólnej animacji.');
      const next = await Promise.all(picks.map(async p => {
        const f = await load(p.value + '-' + selected);
        if (id === sequence) notify('Wczytuję warianty… ' + (++ready) + '/2');
        return f;
      }));
      if (id !== sequence) return;
      pair = next; current = selected;
      adjust();
      dimensions();
      notify(''); dirty = true; loading = false;
      $('#params').disabled = $('#tools').disabled = $('#transport').disabled = false;
      $('#compare').disabled = !keys.includes('none') || !keys.some(k => k.startsWith('sports_'));
      $('#viewer').setAttribute('aria-busy', 'false');
      document.body.dataset.ready = '1';
    } catch (e) {
      if (id !== sequence) return;
      // Ignore progress from the other pane if its download finishes after this failure.
      ++sequence;
      $('#viewer').setAttribute('aria-busy', 'false');
      $$('#measurements dl').forEach(dl => dl.replaceChildren());
      fail(e);
    }
  }
  picks.forEach((select, i) => {
    select.replaceChildren(...keys.map(k => new Option(names.get(k) || k, k)));
    select.value = [['sports_standard','none'][i], keys[i], keys[0]].find(k => keys.includes(k));
    select.disabled = false; select.onchange = refresh;
  });
  move.onchange = refresh;
  const endless = $('#endless');
  let loop = true;
  endless.onclick = () => {
    loop = !loop;
    endless.setAttribute('aria-pressed',String(loop));
    endless.title = loop ? 'Powtarzanie włączone. Wyłącz, aby zakończyć po tym cyklu.' : 'Powtarzanie wyłączone. Włącz, aby odtwarzać bez końca.';
    if (loop && !playing) playback(true);
  };
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let phase = 0, previousTime = 0, width = 0, height = 0;
  const toggle = $('#toggle'), fix = $('#fix'), speed = $('#speed');
  function playback(run) {
    if (run && phase >= 1) phase = 0;
    playing = run; previousTime = 0; dirty = true;
    toggle.querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
    toggle.title = playing ? 'Wstrzymaj' : 'Odtwórz';
    toggle.setAttribute('aria-label', toggle.title);
  }
  playback(playing);
  toggle.onclick = () => playback(!playing);
  fix.onchange = () => { dirty = true; };
  seek.oninput = () => { playback(false); phase = +seek.value / 1000; dirty = true; };
  seek.onpointerdown = () => playback(false);
  document.addEventListener('keydown', e => {
    if (e.code === 'Space' && e.target === document.body && !$('#viewer').hidden && !$('#help').open && !dialog.open && !loading && !recording) {
      e.preventDefault(); playback(!playing);
    }
  });
  function project(camera, aspect) {
    camera.aspect = aspect;
    camera.fov = 2 * Math.atan(Math.tan(Math.PI / 12) * Math.max(1, .82 / aspect)) * 180 / Math.PI;
    camera.updateProjectionMatrix();
  }
  function render(figure, t, camera) {
    figure.scene.fog.near = orbit.getDistance() - .22;
    figure.scene.fog.far = orbit.getDistance() + .68;
    figure.at(t, fix.checked, current);
    renderer.render(figure.scene, camera);
  }
  const gifInfo = $('#gifInfo'), progress = $('#progress'), cancel = $('#cancelGif');
  function clearGif() {
    preview.hidden = download.hidden = true;
    preview.removeAttribute('src'); download.removeAttribute('href');
    if (link) URL.revokeObjectURL(link);
    link = null;
  }
  function closeGif() {
    if (recording) {
      controller.abort();
      cancel.disabled = true;
    } else dialog.close();
  }
  cancel.onclick = closeGif;
  dialog.oncancel = e => { e.preventDefault(); closeGif(); };
  dialog.onclose = () => { clearGif(); dirty = true; previousTime = 0; };
  $('#record').onclick = async () => {
    if (recording || loading || dialog.open) return;
    clearGif();
    controller = new AbortController();
    const side = Number(size.value);
    const views = (solo === null ? [0,1] : [solo]).map(index => ({
      index, name: names.get(picks[index].value) || picks[index].value,
      key: picks[index].value, figure:pair[index]
    }));
    const seconds = pair[0].c.period / +speed.value;
    const width = views.length * side;
    const camera = cam.clone();
    project(camera, 1);
    const format = width + ' × ' + side + ' · ' + number(seconds,2) + ' s';
    let params = '';
    if (custom) {
      const {gravity,firmness,damping,mass} = custom;
      params = number(gravity,2) + ' g    Jędr. ' + Math.round(firmness*100) + '%    Tłum. ' + Math.round(damping*100) + '%    Masa ' + Math.round(mass*100) + '%';
    }
    $('#captureTitle').textContent = 'Nagrywanie GIF';
    gifInfo.textContent = format;
    cancel.textContent = 'Anuluj'; cancel.disabled = false;
    progress.hidden = false; progress.value = 0;
    dialog.showModal();
    recording = true;
    try {
      const {renderGif} = await import('./record.js?v=1.1');
      const blob = await renderGif({
        renderer, views, side, phase, seconds, signal:controller.signal, custom:params,
        draw:(figure,t) => render(figure,t,camera),
        progress:(i,n) => {
          progress.max = n; progress.value = i;
          gifInfo.textContent = format + ' · Klatka ' + i + ' z ' + n;
        }
      });
      link = URL.createObjectURL(blob);
      download.download = 'Evolved-Bra-1.1_' + views.map(v => v.key).join('_') + '_' + width + 'x' + side + '.gif';
      preview.width = width; preview.height = side;
      preview.src = download.href = link;
      $('#captureTitle').textContent = 'GIF gotowy';
      gifInfo.textContent = format + ' · ' + number(blob.size/1048576,2) + ' MB · Pętla bez końca';
      preview.hidden = download.hidden = false;
      download.focus();
    } catch (e) {
      if (e.name === 'AbortError') dialog.close();
      else {
        $('#captureTitle').textContent = 'Nie udało się nagrać GIF-a';
        gifInfo.textContent = e.message + ' Spróbuj ponownie w mniejszym rozmiarze.';
      }
    } finally {
      progress.hidden = true;
      recording = false;
      cancel.textContent = 'Zamknij'; cancel.disabled = false;
      previousTime = 0; dirty = true;
    }
  };
  await refresh();
  function frame(now) {
    if (recording || dialog.open || loading || $('#viewer').hidden || $('#help').open || document.hidden) { previousTime = 0; return; }
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (width !== w || height !== h) {
      width = w; height = h; renderer.setSize(w, h, false); dirty = true;
    }
    if (!playing && !dirty) return;
    if (previousTime && playing) {
      phase += Math.min((now-previousTime)/1000,.1) * +speed.value / pair[0].c.period;
      if (phase >= 1) {
        if (loop) phase %= 1;
        else { phase = 1; playback(false); }
      }
    }
    previousTime = now;
    seek.value = Math.round(phase * 1000);
    seek.setAttribute('aria-valuetext', Math.round(phase * 100) + '% cyklu');
    seek.style.setProperty('--progress', phase * 100 + '%');
    const visible = solo === null ? pair : [pair[solo]];
    const pane = w / visible.length;
    project(cam,pane / h);
    visible.forEach((f, i) => {
      renderer.setViewport(i * pane, 0, pane, h); renderer.setScissor(i * pane, 0, pane, h);
      render(f,phase,cam);
    });
    dirty = false;
  }
  renderer.setAnimationLoop(now => {
    try { frame(now); }
    catch (e) { renderer.setAnimationLoop(null); fail(e); }
  });
}
start().catch(fail);
