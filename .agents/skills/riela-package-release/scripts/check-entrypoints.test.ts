import { test, expect } from 'bun:test';
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, readFileSync, existsSync, readdirSync, readlinkSync, symlinkSync, rmSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const proposalConfig = join(import.meta.dir, '..', 'mise.toml');
const configPath = existsSync(proposalConfig) ? proposalConfig : join(import.meta.dir, '../../../..', 'mise.toml');

test('compact failure retains its attempt outside the disposable checkout', () => {
  const base = mkdtempSync(join(tmpdir(), 'compact-entry-'));
  try {
    const root = join(base, 'checkout'); const scripts = join(root, '.agents/skills/riela-package-release/scripts');
    mkdirSync(scripts, { recursive: true }); mkdirSync(join(root, 'packages')); mkdirSync(join(root, 'tmp'));
    writeFileSync(join(root, 'tmp/sentinel'), 'keep'); symlinkSync('sentinel', join(root, 'tmp/link'));
    for (const name of ['check-scratch.ts', 'check-compact-workflows.ts']) copyFileSync(join(import.meta.dir, name), join(scripts, name));
    const builds = join(base, 'builds');
    const run = spawnSync(process.execPath, [join(scripts, 'check-compact-workflows.ts')], { cwd: root, env: { ...process.env, RIELA_BUILD_ROOT: builds }, encoding: 'utf8' });
    expect(run.status).not.toBe(0);
    const project = join(realpathSync(builds), readdirSync(builds)[0]);
    const attempt = readdirSync(project).find(name => name.startsWith('compact-regression-'));
    expect(attempt).toBeDefined(); expect(run.stderr).toContain('Retained attempt:');
    expect(readdirSync(join(root, 'tmp')).sort()).toEqual(['link', 'sentinel']);
    expect(readFileSync(join(root, 'tmp/sentinel'), 'utf8')).toBe('keep'); expect(readlinkSync(join(root, 'tmp/link'))).toBe('sentinel');
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('local contract task passes managed evidence to fixture and cleans successful attempt', () => {
  const base = mkdtempSync(join(tmpdir(), 'contract-entry-'));
  try {
    const root = join(base, 'checkout'); const scripts = join(root, '.agents/skills/riela-package-release/scripts');
    mkdirSync(scripts, { recursive: true }); copyFileSync(join(import.meta.dir, 'check-scratch.ts'), join(scripts, 'check-scratch.ts'));
    mkdirSync(join(root, 'packages/fixture/tests'), { recursive: true }); mkdirSync(join(root, 'tmp'));
    writeFileSync(join(root, 'tmp/sentinel'), 'keep'); symlinkSync('sentinel', join(root, 'tmp/link'));
    const marker = join(base, 'result');
    writeFileSync(join(root, 'packages/fixture/tests/check-compat.ts'), `import {writeFileSync, existsSync, mkdirSync} from 'node:fs';\nconst root=process.env.RIELA_ATTEMPT_ROOT!;\nif (process.argv[2] !== '--evidence-root' || process.argv[3] !== root+'/fixture' || process.env.RIELA_COMPAT_EVIDENCE_ROOT !== root+'/evidence' || !existsSync(process.env.RIELA_COMPAT_CATALOG!)) process.exit(3);\nif (process.cwd() !== root+'/isolated-project') process.exit(4);\nmkdirSync('tmp/riela-fanout', {recursive:true}); writeFileSync('tmp/riela-fanout/artifact', 'fixture');\nwriteFileSync(process.env.MARKER!, root);`);
    const config = readFileSync(configPath, 'utf8');
    const task = config.match(/\[tasks\."package:check-local-contracts"\][\s\S]*?run = '''\n([\s\S]*?)\n'''/)?.[1];
    expect(task).toBeDefined();
    const builds = join(base, 'builds');
    const run = spawnSync('sh', ['-c', task!], { cwd: root, env: { ...process.env, RIELA_BUILD_ROOT: builds, MARKER: marker }, encoding: 'utf8' });
    expect(run.stderr).toBe(''); expect(run.status).toBe(0);
    const project = join(realpathSync(builds), readdirSync(builds)[0]); expect(readFileSync(marker, 'utf8').startsWith(project + '/package-local-contracts-')).toBe(true);
    expect(readdirSync(project)).toEqual([]); expect(readdirSync(join(root, 'tmp')).sort()).toEqual(['link', 'sentinel']);
    expect(readFileSync(join(root, 'tmp/sentinel'), 'utf8')).toBe('keep'); expect(readlinkSync(join(root, 'tmp/link'))).toBe('sentinel');
  } finally { rmSync(base, { recursive: true, force: true }); }
});
