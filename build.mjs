import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const read = name => fs.readFileSync(new URL('./src/' + name, import.meta.url), 'utf8');
const modules = ['model', 'fits', 'inverse', 'diagram', 'ui', 'reader', 'paste', 'library', 'storage', 'dialogs', 'design', 'events'];

// Preserve the original numeric literals while keeping the source catalogs easy to diff.
function catalog(name) {
  const raw = read(name + '.json').trim();
  JSON.parse(raw);
  const compact = raw.split(/\r?\n/).map(line => line.trim()).join(name === 'data' ? ' ' : '');
  return compact.replaceAll('<', '\\u003c');
}

function artwork() {
  const folder = new URL('./src/parts/', import.meta.url);
  const files = fs.readdirSync(folder).filter(n => n.endsWith('.webp')).sort();
  return Object.fromEntries(files.map(name => [
    name.slice(0, -5),
    'data:image/webp;base64,' + fs.readFileSync(new URL(name, folder)).toString('base64')
  ]));
}

export function compile() {
  const layout = read('layout.html').replace('/*STYLE*/', () => read('style.css') + '\n' + read('design.css'));
  // Saving a copy with custom materials uses the same document shell.
  const encode = html => JSON.stringify(html).replaceAll('<', '\\u003c');
  const header = encode(layout.split('<script>')[0]);
  const footer = encode(layout.split('</script>')[1]);
  const data = [
    'const PF_HEADER=' + header + ',PF_FOOTER=' + footer + ';\n',
    'const DB=' + catalog('data'),
    ', ART=' + JSON.stringify(artwork()),
    ', PROFILES=' + catalog('profiles'),
    ', VARIANTS=' + catalog('variants') + '\n',
    ', STOCK=' + catalog('stock') + ';'
  ].join('');
  const html = layout.replace('/*DATA*/', () => data)
    .replace('/*LOGIC*/', () => modules.map(name => read(name + '.js')).join('\n'));
  // Parse the resulting inline script without running the application.
  new Function(html.split('<script>')[1].split('</script>')[0]);
  return html;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const html = compile();
  fs.mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
  fs.writeFileSync(new URL('./out/轴孔过盈配合计算器.html', import.meta.url), html);
  console.log('Built HTML', Buffer.byteLength(html), 'bytes');
}
