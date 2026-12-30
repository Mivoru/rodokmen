// Nahraje složku dist do větve gh-pages. Autor se přebírá z nastavení repozitáře.
import { execFileSync as x } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const g = (d, ...a) => x('git', a, { cwd: d, encoding: 'utf8' }).trim(); const url = g('.', 'remote', 'get-url', 'origin'), t = fs.mkdtempSync(path.join(os.tmpdir(), 'rodokmen-'));
fs.cpSync('dist', t, { recursive: true }); fs.writeFileSync(path.join(t, '.nojekyll'), '');
g(t, 'init', '-q', '-b', 'gh-pages'); g(t, 'config', 'core.autocrlf', 'false'); for (const k of ['user.name', 'user.email']) g(t, 'config', k, g('.', 'config', k));
g(t, 'add', '-A'); g(t, 'commit', '-q', '-m', 'Nasazení webu'); g(t, 'push', '-q', '-f', url, 'gh-pages'); fs.rmSync(t, { recursive: true, force: true, maxRetries: 5 }); console.log('Nahráno do větve gh-pages.');
