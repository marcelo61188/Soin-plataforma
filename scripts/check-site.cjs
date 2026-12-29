const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const catalogFile = 'js/dashboard-data.js';
const catalog = read(catalogFile);
const version = createHash('sha256').update(catalog.replace(/\r\n/g, '\n')).digest('hex').slice(0, 12);
const catalogTag = /(<script src="(?:\.\.\/|\.\/)*js\/dashboard-data\.js)(?:\?[^"]*)?(")/g;
const context = vm.createContext({ window: {} });
vm.runInContext(catalog, context, { filename: catalogFile });
const modules = Array.from(context.window.VUFOX_MODULES);

// Las rutas se pueden leer antes de cargar JavaScript. El catálogo es la fuente de los títulos.
function routeList(lessons) {
  const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const rows = lessons.map(({ title }) => '              <li><strong>' + escape(title) + '</strong></li>');
  return ['<ol class="course-route" role="list">', ...rows, '            </ol>'].join('\n');
}

// El catálogo tiene una versión por contenido para evitar que las páginas usen copias distintas en caché.
function pageFiles(dir) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return pageFiles(file);
    return entry.isFile() && entry.name.endsWith('.html') ? [file] : [];
  });
}

const internalPages = ['dashboard.html', ...pageFiles('pages')];
if (process.argv.includes('--sync-catalog')) {
  for (const file of internalPages) {
    const html = read(file);
    let updated = html.replace(catalogTag, '$1?v=' + version + '$2');
    const module = modules.find(({ id }) => html.includes('data-module="' + id + '"'));
    if (module) updated = updated.replace(/<ol class="course-route" role="list">[\s\S]*?<\/ol>/, () => routeList(module.lessons));
    if (html !== updated) fs.writeFileSync(path.join(root, file), updated);
  }
}

// Windows permite diferencias de mayúsculas que GitHub Pages trata como rutas distintas.
function fileExists(file) {
  const parts = path.relative(root, file).split(path.sep);
  let parent = root;
  for (const part of parts) {
    if (!fs.readdirSync(parent).includes(part)) return false;
    parent = path.join(parent, part);
  }
  return fs.statSync(parent).isFile();
}

function checkLinks(source, folder, name) {
  for (const [, reference] of source.matchAll(/\b(?:href|src)="(\.{1,2}\/[^"]+)"/g)) {
    const [resource] = reference.split(/[?#]/);
    assert(fileExists(path.resolve(root, folder, resource)), name + ' apunta a ' + reference);
  }
}

// Los enlaces del menú compartido se resuelven desde la raíz del sitio.
const layoutFile = 'js/student-layout.js';
const layout = read(layoutFile);
checkLinks(layout, '.', layoutFile);
for (const file of ['index.html', ...internalPages]) checkLinks(read(file), path.dirname(file), file);

// Cada página interna debe cargar una sola copia del catálogo y hacerlo antes de sus consumidores.
for (const file of internalPages) {
  const html = read(file);
  const redirect = html.match(/<meta http-equiv="refresh" content="0; url=([^"]+)">/);
  if (redirect) {
    assert(html.includes('href="' + redirect[1] + '"'), file + ' debe enlazar al destino de la redirección');
    continue;
  }
  const sources = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((match) => match[1]);
  const names = sources.map((source) => path.posix.basename(source.split('?')[0]));
  const catalogIndex = names.indexOf('dashboard-data.js');
  assert(catalogIndex >= 0 && catalogIndex === names.lastIndexOf('dashboard-data.js'), file + ' debe cargar el catálogo una vez');
  assert(sources[catalogIndex].endsWith('?v=' + version), file + ' tiene una versión anterior del catálogo. Ejecuta la revisión con --sync-catalog');
  for (const consumer of ['profile-data.js', 'lesson-storage.js', 'progress-data.js', 'profile.js', 'dashboard.js', 'achievements.js', 'lesson-player.js', 'lesson-route.js']) {
    const consumerIndex = names.indexOf(consumer);
    assert(consumerIndex === -1 || consumerIndex > catalogIndex, file + ' carga ' + consumer + ' antes del catálogo');
  }
  const progressIndex = names.indexOf('progress-data.js');
  const storageIndex = names.indexOf('lesson-storage.js');
  assert(progressIndex < 0 || (storageIndex >= 0 && storageIndex < progressIndex), file + ' debe cargar el almacenamiento antes del progreso');
}

// Las fichas, el avance y el perfil toman sus módulos del mismo catálogo.
for (const file of ['js/lesson-storage.js', 'js/progress-data.js']) {
  vm.runInContext(read(file), context, { filename: file });
}
const catalogIds = modules.map(({ id }) => id);
const modulePages = pageFiles(path.join('pages', 'modulos'));
const pageIds = modulePages.map((file) => path.basename(file, '.html'));
assert.deepEqual([...catalogIds].sort(), pageIds.sort(), 'El catálogo y las páginas de módulos deben coincidir');
const lessonIds = new Set();
for (const { id, title, icon, lessons } of modules) {
  const html = read(path.join('pages', 'modulos', id + '.html'));
  assert(html.includes('<h1 id="page-title">' + title + '</h1>'), 'El título de la página debe coincidir con el catálogo: ' + id);
  assert(layout.includes('id="i-' + icon + '"'), 'Falta el icono de ' + id);
  assert(html.includes('data-module="' + id + '"'), 'La ruta debe cargar su módulo: ' + id);
  assert(html.replace(/\r\n/g, '\n').includes(routeList(lessons)), 'Actualiza la ruta con --sync-catalog: ' + id);
  for (const lesson of lessons) {
    assert(lesson.title?.trim(), 'Falta el título de una lección de ' + id);
    if (!lesson.id) continue;
    assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(lesson.id) && !lessonIds.has(lesson.id), 'Id inválido o repetido: ' + lesson.id);
    lessonIds.add(lesson.id);
    const file = 'content/lecciones/' + id + '/' + lesson.id + '.json';
    assert(fileExists(path.join(root, file)), 'Falta ' + file);
    const { steps } = JSON.parse(read(file));
    assert(Array.isArray(steps) && steps.length && steps[0].type === 'reading', file + ' debe empezar con una lectura');
    for (const [index, step] of steps.entries()) {
      const where = file + ', paso ' + (index + 1);
      assert(step.label && (step.title || !index), 'Falta un encabezado en ' + where);
      if (step.type === 'reading') {
        assert(step.intro || step.timeline?.length || step.diagram?.length || step.concepts?.length, 'Lectura vacía: ' + where);
        if (step.visual !== undefined) {
          assert(['scanning', 'circuit'].includes(step.visual), 'Visual desconocido: ' + where);
          if (step.visual === 'scanning') assert(step.concepts?.length, 'Faltan etapas para el recorrido: ' + where);
        }
        for (const list of [step.timeline, step.diagram, step.concepts]) {
          if (list) assert(Array.isArray(list) && list.every((item) => item.label && item.text), 'Bloque de lectura inválido: ' + where);
        }
        continue;
      }
      assert(['order', 'choice', 'match'].includes(step.type) && step.explanation, 'Actividad inválida: ' + where);
      assert(Array.isArray(step.options) && step.options.length >= 2 && step.options.every((s) => typeof s === 'string' && s.trim())
        && new Set(step.options).size === step.options.length, 'Opciones inválidas: ' + where);
      if (step.type === 'order') assert.deepEqual([...step.answer].sort(), [...step.options].sort(), where);
      if (step.type === 'choice') assert(step.options.includes(step.answer), 'Respuesta inválida: ' + where);
      if (step.type === 'match') assert(step.matches?.length && step.matches.every((m) => m.prompt && step.options.includes(m.answer)), 'Asociación inválida: ' + where);
    }
  }
}

const progress = context.window.SoinProgress.summarize();
assert.deepEqual(Array.from(progress.modules, ({ id }) => id), catalogIds, 'Todos los módulos deben aparecer en el avance, incluso sin datos');
console.log('OK: ' + (internalPages.length + 1) + ' páginas con rutas válidas, ' + modules.length + ' módulos y ' + lessonIds.size + ' lecciones publicadas.');
