import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

// The proposed copy lives at the same depth as the installed script.
export function projectRoot(): string {
  return realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../../..'));
}

export function resolveCommand(command: string, cwd: string): string {
  return command.includes('/') ? resolve(cwd, command) : command;
}

function inside(parent: string, child: string): boolean {
  const rel = relative(parent, child);
  return rel !== '' && rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
}

function secureDirectory(path: string, create = true): void {
  if (create) {
    try { mkdirSync(path, { mode: 0o700 }); } catch (error: any) {
      if (error.code !== 'EEXIST') throw error;
    }
  }
  const stat = lstatSync(path);
  if (!stat.isDirectory() || stat.isSymbolicLink() || (stat.mode & 0o077) !== 0 || (process.getuid && stat.uid !== process.getuid())) {
    throw new Error(`Unsafe managed directory: ${path}`);
  }
}

export function buildRoot(): string {
  const root = projectRoot();
  const override = process.env.RIELA_BUILD_ROOT;
  if (override !== undefined && (!override || !isAbsolute(override))) throw new Error('RIELA_BUILD_ROOT must be absolute and nonempty');
  const configured = override ?? join(process.env.HOME || homedir(), '.builds', 'riela');
  // Resolve existing ancestors, allowing the configured base to contain symlinks.
  let ancestor = configured;
  const missing: string[] = [];
  while (true) {
    try { lstatSync(ancestor); break; } catch (error: any) {
      if (error.code !== 'ENOENT' || dirname(ancestor) === ancestor) throw error;
      missing.unshift(basename(ancestor)); ancestor = dirname(ancestor);
    }
  }
  let base = realpathSync(ancestor);
  const candidate = resolve(base, ...missing);
  if (candidate === root || inside(root, candidate)) throw new Error('Build root is inside checkout');
  for (const part of missing) { base = join(base, part); secureDirectory(base); }
  if (missing.length === 0) secureDirectory(base, false);
  if (base === root || inside(root, base)) throw new Error('Build root is inside checkout');
  const name = `${basename(root)}-${createHash('sha256').update(root).digest('hex').slice(0, 12)}`;
  const project = join(base, name);
  secureDirectory(project);
  return project;
}

export function validateEvidence(evidence: string, project = buildRoot()): string {
  if (!isAbsolute(evidence) || evidence.split(/[\\/]/).includes('..')) throw new Error('Invalid evidence path');
  const destination = resolve(evidence);
  if (!inside(project, destination)) throw new Error('Evidence must be inside project root');
  secureDirectory(project, false);
  let current = project;
  for (const part of relative(project, destination).split(sep)) {
    current = join(current, part); secureDirectory(current);
  }
  return destination;
}

export function writeEvidence(root: string, name: string, data: string | Uint8Array): void {
  if (!name || name === '.' || name === '..' || basename(name) !== name) throw new Error('Invalid evidence filename');
  secureDirectory(root, false);
  writeFileSync(join(root, name), data, { flag: 'wx', mode: 0o600 });
}

export function withAttempt<T>(label: string, operation: (directory: string) => T): T {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(label)) throw new Error('Invalid check label');
  const project = buildRoot();
  const directory = mkdtempSync(join(project, `${label}-`));
  const identity = lstatSync(directory);
  try {
    const result = operation(directory);
    if (result instanceof Promise) throw new Error('Attempt operation must be synchronous');
    if (typeof result === 'number' && result !== 0) throw new Error(`Operation failed with status ${result}`);
    secureDirectory(project, false);
    const current = lstatSync(directory);
    if (!inside(project, directory) || !current.isDirectory() || current.isSymbolicLink() || current.dev !== identity.dev || current.ino !== identity.ino) throw new Error('Attempt directory identity changed');
    rmSync(directory, { recursive: true });
    return result;
  } catch (error) {
    console.error(`Retained attempt: ${directory}`);
    throw error;
  }
}

if (import.meta.main) {
  const [label, ...command] = process.argv.slice(2);
  if (!label || command.length === 0) throw new Error('Usage: check-scratch.ts LABEL COMMAND [ARG...]');
  let status = 1;
  try {
    withAttempt(label, (directory) => {
      const child = spawnSync(command[0], command.slice(1), { stdio: 'inherit', env: { ...process.env, RIELA_ATTEMPT_ROOT: directory } });
      if (child.error) throw child.error;
      const childStatus = child.status ?? 1;
      if (childStatus !== 0) { status = childStatus; throw new Error(`Command failed (${child.signal ?? status})`); }
    });
    status = 0;
  } catch (error) { console.error(error); }
  process.exitCode = status;
}
