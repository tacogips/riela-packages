import { test, expect } from 'bun:test';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { basename, resolve } from 'node:path';
import { realpathSync } from 'node:fs';

const wrapper = join(import.meta.dir, 'check-scratch.ts');

test('foreground wrapper cleans successful attempts and retains failed diagnostics', () => {
  const base = mkdtempSync(join(tmpdir(), 'scratch-foreground-test-'));
  try {
    const run = (status: number) => spawnSync(process.execPath, [wrapper, 'foreground-test', process.execPath, '-e',
      `require('fs').writeFileSync(require('path').join(process.env.RIELA_ATTEMPT_ROOT, 'diagnostic'), 'complete'); process.exit(${status})`],
      { env: { ...process.env, RIELA_BUILD_ROOT: base }, encoding: 'utf8' });
    const success = run(0);
    expect(success.status).toBe(0);
    const root = realpathSync(resolve(import.meta.dir, '../../../..'));
    const expected = `${basename(root)}-${createHash('sha256').update(root).digest('hex').slice(0, 12)}`;
    expect(readdirSync(base)).toEqual([expected]);
    const project = join(base, expected);
    expect(readdirSync(project)).toEqual([]);
    const failure = run(7);
    expect(failure.status).toBe(7);
    const retained = readdirSync(project);
    expect(retained).toHaveLength(1);
    expect(readFileSync(join(project, retained[0], 'diagnostic'), 'utf8')).toBe('complete');
    expect(failure.stderr).toContain(require('node:fs').realpathSync(join(project, retained[0])));
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('concurrent attempts are distinct and preserve a neighboring sentinel', async () => {
  const base = mkdtempSync(join(tmpdir(), 'scratch-concurrent-'));
  try {
    const env = { ...process.env, RIELA_BUILD_ROOT: base };
    const command = [wrapper, 'parallel', process.execPath, '-e', "console.log(process.env.RIELA_ATTEMPT_ROOT); setTimeout(() => {}, 300)"];
    const a = Bun.spawn([process.execPath, ...command], { env, stdout: 'pipe', stderr: 'pipe' });
    const b = Bun.spawn([process.execPath, ...command], { env, stdout: 'pipe', stderr: 'pipe' });
    const [pa, pb, sa, sb] = await Promise.all([new Response(a.stdout).text(), new Response(b.stdout).text(), a.exited, b.exited]);
    expect(sa).toBe(0); expect(sb).toBe(0); expect(pa.trim()).not.toBe(pb.trim());
    const project = join(base, readdirSync(base)[0]);
    const sentinel = join(project, 'sentinel');
    require('node:fs').writeFileSync(sentinel, 'untouched');
    expect(spawnSync(process.execPath, [wrapper, 'another', process.execPath, '-e', ''], { env }).status).toBe(0);
    expect(readFileSync(sentinel, 'utf8')).toBe('untouched');
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('symlinked home build root is canonical and project roots are isolated', () => {
  const base = mkdtempSync(join(tmpdir(), 'scratch-canonical-'));
  try {
    const fs = require('node:fs');
    const home = join(base, 'home'); const target = join(base, 'target');
    fs.mkdirSync(home); fs.mkdirSync(target); fs.symlinkSync(target, join(home, '.builds'));
    const env = { ...process.env, HOME: home }; delete env.RIELA_BUILD_ROOT;
    const run = spawnSync(process.execPath, [wrapper, 'canonical', process.execPath, '-e', 'console.log(process.env.RIELA_ATTEMPT_ROOT)'], { env, encoding: 'utf8' });
    expect(run.status).toBe(0);
    expect(run.stdout.trim().startsWith(fs.realpathSync(target) + '/riela/')).toBe(true);
    const other = join(target, 'riela', 'other-project'); fs.mkdirSync(other); fs.writeFileSync(join(other, 'sentinel'), 'safe');
    expect(spawnSync(process.execPath, [wrapper, 'canonical', process.execPath, '-e', ''], { env }).status).toBe(0);
    expect(readFileSync(join(other, 'sentinel'), 'utf8')).toBe('safe');
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('caller evidence cannot escape through a symlink and existing content survives', async () => {
  const { validateEvidence } = await import('./check-scratch');
  const fs = require('node:fs');
  const base = mkdtempSync(join(tmpdir(), 'scratch-evidence-'));
  try {
    const project = fs.realpathSync(base);
    const existing = join(project, 'existing');
    fs.mkdirSync(existing, { mode: 0o700 });
    fs.writeFileSync(join(existing, 'sentinel'), 'keep');
    expect(validateEvidence(existing, project)).toBe(existing);
    expect(readFileSync(join(existing, 'sentinel'), 'utf8')).toBe('keep');
    fs.symlinkSync(tmpdir(), join(project, 'escape'));
    expect(() => validateEvidence(join(project, 'escape', 'child'), project)).toThrow();
    expect(() => validateEvidence(join(project, '..', 'outside'), project)).toThrow();
    expect(readFileSync(join(existing, 'sentinel'), 'utf8')).toBe('keep');
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('replacement after successful child fails without deleting replacement', () => {
  const base = mkdtempSync(join(tmpdir(), 'scratch-replacement-'));
  try {
    const child = `const fs=require('fs'); const p=process.env.RIELA_ATTEMPT_ROOT; fs.renameSync(p,p+'-original'); fs.mkdirSync(p); fs.writeFileSync(p+'/sentinel','keep')`;
    const run = spawnSync(process.execPath, [wrapper, 'replace', process.execPath, '-e', child], { env: { ...process.env, RIELA_BUILD_ROOT: base }, encoding: 'utf8' });
    expect(run.status).not.toBe(0);
    const project = join(base, readdirSync(base)[0]);
    const replacement = readdirSync(project).find(name => !name.endsWith('-original'))!;
    expect(readFileSync(join(project, replacement, 'sentinel'), 'utf8')).toBe('keep');
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('rejects checkout override before creating its missing suffix', async () => {
  const fs = require('node:fs');
  const { projectRoot } = await import('./check-scratch');
  const root = projectRoot();
  const target = join(root, 'tmp', `rejected-${process.pid}`, 'nested');
  const before = fs.existsSync(join(root, 'tmp')) ? readdirSync(join(root, 'tmp')).sort() : null;
  const base = mkdtempSync(join(tmpdir(), 'scratch-alias-'));
  try {
    fs.symlinkSync(root, join(base, 'alias'));
    for (const override of [target, join(base, 'alias', 'tmp', `rejected-${process.pid}`, 'nested')]) {
      const run = spawnSync(process.execPath, [wrapper, 'reject', process.execPath, '-e', ''], { env: { ...process.env, RIELA_BUILD_ROOT: override } });
      expect(run.status).not.toBe(0);
      expect(fs.existsSync(target)).toBe(false);
    }
    expect(fs.existsSync(join(root, 'tmp')) ? readdirSync(join(root, 'tmp')).sort() : null).toEqual(before);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('rejects empty and relative build root overrides', () => {
  const base = mkdtempSync(join(tmpdir(), 'scratch-invalid-root-'));
  try {
    for (const override of ['', 'relative/builds']) {
      const run = spawnSync(process.execPath, [wrapper, 'invalid', process.execPath, '-e', ''], {
        cwd: base, env: { ...process.env, RIELA_BUILD_ROOT: override }, encoding: 'utf8',
      });
      expect(run.status).not.toBe(0);
      expect(run.stderr).toContain('RIELA_BUILD_ROOT must be absolute and nonempty');
      expect(readdirSync(base)).toEqual([]);
    }
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('evidence writes refuse existing files and symlinks without changing their targets', async () => {
  const { writeEvidence } = await import('./check-scratch');
  const fs = require('node:fs');
  const base = mkdtempSync(join(tmpdir(), 'scratch-write-'));
  try {
    const existing = join(base, 'existing');
    fs.writeFileSync(existing, 'preserve');
    fs.symlinkSync(existing, join(base, 'link'));
    expect(() => writeEvidence(base, 'existing', 'overwrite')).toThrow();
    expect(() => writeEvidence(base, 'link', 'overwrite')).toThrow();
    expect(() => writeEvidence(base, '../escape', 'overwrite')).toThrow();
    expect(readFileSync(existing, 'utf8')).toBe('preserve');
    writeEvidence(base, 'new', 'result');
    expect(readFileSync(join(base, 'new'), 'utf8')).toBe('result');
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('canonical checkout identity distinguishes namesakes and leaves checkout tmp untouched', () => {
  const fs = require('node:fs');
  const base = mkdtempSync(join(tmpdir(), 'scratch-checkouts-'));
  try {
    const builds = join(base, 'builds'); fs.mkdirSync(builds, { mode: 0o700 });
    const roots = [join(base, 'one', 'checkout'), join(base, 'two', 'checkout')];
    for (const root of roots) {
      const scripts = join(root, '.agents', 'skills', 'release', 'scripts');
      fs.mkdirSync(scripts, { recursive: true }); fs.copyFileSync(wrapper, join(scripts, 'check-scratch.ts'));
      fs.mkdirSync(join(root, 'tmp')); fs.writeFileSync(join(root, 'tmp', 'sentinel'), 'unchanged');
      fs.symlinkSync('sentinel', join(root, 'tmp', 'link'));
    }
    const alias = join(base, 'alias'); fs.symlinkSync(roots[0], alias);
    for (const root of [roots[0], alias, roots[1]]) {
      const canonical = realpathSync(root);
      const expected = `${basename(canonical)}-${createHash('sha256').update(canonical).digest('hex').slice(0, 12)}`;
      const run = spawnSync(process.execPath, [join(root, '.agents/skills/release/scripts/check-scratch.ts'), 'fixture', process.execPath, '-e', 'console.log(process.env.RIELA_ATTEMPT_ROOT)'], { env: { ...process.env, RIELA_BUILD_ROOT: builds }, encoding: 'utf8' });
      expect(run.status).toBe(0);
      expect(run.stdout.trim().startsWith(join(realpathSync(builds), expected) + '/')).toBe(true);
      expect(readdirSync(join(builds, expected))).toEqual([]);
      expect(readdirSync(join(canonical, 'tmp')).sort()).toEqual(['link', 'sentinel']);
      expect(readFileSync(join(canonical, 'tmp', 'sentinel'), 'utf8')).toBe('unchanged');
      expect(fs.readlinkSync(join(canonical, 'tmp', 'link'))).toBe('sentinel');
    }
    expect(readdirSync(builds)).toHaveLength(2);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('managed project and attempt directories remain private under a permissive umask', () => {
  const base = mkdtempSync(join(tmpdir(), 'scratch-private-'));
  try {
    const child = `const fs=require('fs'); const path=require('path'); const p=process.env.RIELA_ATTEMPT_ROOT; console.log(JSON.stringify([fs.statSync(path.dirname(p)).mode & 0o777, fs.statSync(p).mode & 0o777]))`;
    const run = spawnSync(process.execPath, [wrapper, 'private', process.execPath, '-e', child], {
      env: { ...process.env, RIELA_BUILD_ROOT: base }, encoding: 'utf8',
    });
    expect(run.status).toBe(0);
    expect(JSON.parse(run.stdout.trim())).toEqual([0o700, 0o700]);
    expect(readdirSync(join(base, readdirSync(base)[0]))).toEqual([]);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('checkout-relative commands remain executable from a managed working directory', () => {
  const { resolveCommand } = require('./check-scratch');
  const fs = require('node:fs');
  const base = mkdtempSync(join(tmpdir(), 'scratch-command-'));
  try {
    fs.mkdirSync(join(base, 'build'));
    fs.mkdirSync(join(base, 'attempt'));
    fs.symlinkSync(process.execPath, join(base, 'build', 'riela'));
    const command = resolveCommand('./build/riela', base);
    const result = spawnSync(command, ['-e', 'process.stdout.write("ok")'], { cwd: join(base, 'attempt'), encoding: 'utf8' });
    expect(result.status).toBe(0);
    expect(result.stdout).toBe('ok');
    expect(resolveCommand('riela', base)).toBe('riela');
    expect(resolveCommand(process.execPath, base)).toBe(process.execPath);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('rejects a pre-existing project symlink without touching its target', () => {
  const fs = require('node:fs');
  const base = mkdtempSync(join(tmpdir(), 'scratch-project-link-'));
  try {
    const builds = join(base, 'builds'); const target = join(base, 'target');
    fs.mkdirSync(builds, { mode: 0o700 }); fs.mkdirSync(target, { mode: 0o700 });
    fs.writeFileSync(join(target, 'sentinel'), 'preserve');
    const root = realpathSync(resolve(import.meta.dir, '../../../..'));
    const name = `${basename(root)}-${createHash('sha256').update(root).digest('hex').slice(0, 12)}`;
    fs.symlinkSync(target, join(builds, name));
    const run = spawnSync(process.execPath, [wrapper, 'link', process.execPath, '-e', ''], {
      env: { ...process.env, RIELA_BUILD_ROOT: builds }, encoding: 'utf8',
    });
    expect(run.status).not.toBe(0);
    expect(readdirSync(target)).toEqual(['sentinel']);
    expect(readFileSync(join(target, 'sentinel'), 'utf8')).toBe('preserve');
  } finally { rmSync(base, { recursive: true, force: true }); }
});
