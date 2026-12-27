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
    const updated = html.replace(catalogTag, '$1?v=' + version + '$2');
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
  const sources = [...read(file).matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((match) => match[1]);
  const names = sources.map((source) => path.posix.basename(source.split('?')[0]));
  const catalogIndex = names.indexOf('dashboard-data.js');
  assert(catalogIndex >= 0 && catalogIndex === names.lastIndexOf('dashboard-data.js'), file + ' debe cargar el catálogo una vez');
  assert(sources[catalogIndex].endsWith('?v=' + version), file + ' tiene una versión anterior del catálogo. Ejecuta la revisión con --sync-catalog');
  for (const consumer of ['profile-data.js', 'progress-data.js', 'profile.js', 'dashboard.js', 'achievements.js']) {
    const consumerIndex = names.indexOf(consumer);
    assert(consumerIndex === -1 || consumerIndex > catalogIndex, file + ' carga ' + consumer + ' antes del catálogo');
  }
}

// Las fichas, el avance y el perfil toman sus módulos del mismo catálogo.
const context = vm.createContext({ window: {} });
vm.runInContext(catalog, context, { filename: catalogFile });
vm.runInContext(read('js/progress-data.js'), context, { filename: 'js/progress-data.js' });
const modules = Array.from(context.window.VUFOX_MODULES);
const catalogIds = modules.map(({ id }) => id);
const modulePages = pageFiles(path.join('pages', 'modulos'));
const pageIds = modulePages.map((file) => path.basename(file, '.html'));
assert.deepEqual([...catalogIds].sort(), pageIds.sort(), 'El catálogo y las páginas de módulos deben coincidir');
for (const { id, title, icon } of modules) {
  const html = read(path.join('pages', 'modulos', id + '.html'));
  assert(html.includes('<h1 id="page-title">' + title + '</h1>'), 'El título de la página debe coincidir con el catálogo: ' + id);
  assert(layout.includes('id="i-' + icon + '"'), 'Falta el icono de ' + id);
}

const progress = context.window.SoinProgress.summarize();
assert.deepEqual(Array.from(progress.modules, ({ id }) => id), catalogIds, 'Todos los módulos deben aparecer en el avance, incluso sin datos');
console.log('OK: ' + (internalPages.length + 1) + ' páginas con rutas válidas y ' + modules.length + ' módulos sincronizados.');
