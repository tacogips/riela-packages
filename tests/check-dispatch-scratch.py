import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
wrapper = Path('.agents/skills/riela-package-release/scripts/check-scratch.ts')
task = (root / 'mise.toml').read_text().split('[tasks."workflow:check-codex-dispatch"]', 1)[1].split('[tasks.', 1)[0]
body = task.split("run = '''", 1)[1].split("'''", 1)[0]

with tempfile.TemporaryDirectory(prefix='dispatch-regression-', dir=os.environ['TMPDIR']) as fixture:
    base = Path(fixture).resolve()
    checkout, home, tmp = (base / name for name in ('checkout', 'home', 'scratch'))
    for path in (checkout, home, tmp):
        path.mkdir(mode=0o700)
    (checkout / wrapper).parent.mkdir(parents=True)
    shutil.copyfile(root / wrapper, checkout / wrapper)
    for name, marker in [('codex-design-and-implement-review-loop', 'first'), ('opus-terra-design-and-implement-review-loop', 'second')]:
        tests = checkout / 'packages' / name / 'tests'
        tests.mkdir(parents=True)
        (tests / 'test_fixture.py').write_text(f'''import os
from pathlib import Path
import unittest
class Fixture(unittest.TestCase):
    def test_execution(self):
        root = Path(__file__).resolve().parents[3]
        self.assertEqual(Path.cwd(), root)
        print("SUITE {marker} " + str(root), flush=True)
        scratch = root / "tmp"
        scratch.mkdir(exist_ok=True)
        if "{marker}" == "second":
            self.assertTrue((scratch / "first").is_file())
        (scratch / "{marker}").write_text("ran")
        self.assertNotEqual(os.environ.get("FAIL_SUITE"), "{marker}")
''')
    env = os.environ.copy()
    env.pop('RIELA_BUILD_ROOT', None)
    env.update(HOME=str(home), TMPDIR=str(tmp))
    project_name = checkout.name + '-' + hashlib.sha256(str(checkout).encode()).hexdigest()[:12]
    default_project = home / '.builds' / 'riela' / project_name
    custom = tmp / 'custom'

    def run(fail='', override=None, unset_tmp=False):
        child_env = {**env, 'FAIL_SUITE': fail}
        if override is not None:
            child_env['RIELA_BUILD_ROOT'] = str(override)
        if unset_tmp:
            child_env.pop('TMPDIR')
        result = subprocess.run(['sh', '-c', body], cwd=checkout, env=child_env, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        print(result.stdout, end='', flush=True)
        print(f'Fixture exit status: {result.returncode}', flush=True)
        return result

    def suite_attempt(result, project):
        lines = [line for line in result.stdout.splitlines() if line.startswith('SUITE ')]
        assert len(lines) == 2, result.stdout
        first = Path(lines[0].split(' ', 2)[2])
        second = Path(lines[1].split(' ', 2)[2])
        assert lines[0].startswith('SUITE first ') and lines[1].startswith('SUITE second ')
        assert first == second and first.parent == project and first.name.startswith('codex-dispatch-')
        return first

    one = run()
    assert one.returncode == 0
    a = suite_attempt(one, default_project)
    assert not a.exists() and not os.path.lexists(checkout / 'tmp')
    two = run(unset_tmp=True)
    assert two.returncode == 0
    b = suite_attempt(two, default_project)
    assert a != b and not b.exists() and not os.path.lexists(checkout / 'tmp')
    assert not list(tmp.iterdir())

    sentinel_dir = checkout / 'tmp'
    sentinel_dir.mkdir()
    sentinel = sentinel_dir / 'sentinel'
    sentinel.write_text('preserve')
    identity = (sentinel_dir.stat().st_ino, sentinel.stat().st_ino)
    def check_sentinel():
        assert identity == (sentinel_dir.stat().st_ino, sentinel.stat().st_ino)
        assert list(sentinel_dir.iterdir()) == [sentinel] and sentinel.read_text() == 'preserve'

    result = run(override=custom)
    assert result.returncode == 0
    assert not suite_attempt(result, custom / project_name).exists()
    check_sentinel()
    damaged = tmp / 'damaged'
    damaged.write_text('preserve')
    result = run(override=damaged)
    assert result.returncode != 0 and 'Unsafe managed directory' in result.stdout
    assert 'SUITE ' not in result.stdout and 'Retained attempt:' not in result.stdout
    assert damaged.read_text() == 'preserve' and not list(default_project.iterdir())
    check_sentinel()

    retained = set()
    for fail in ('first', 'second'):
        result = run(fail)
        assert result.returncode == 1 and 'FAIL:' in result.stdout and 'Retained attempt:' in result.stdout
        attempt = suite_attempt(result, default_project)
        assert str(attempt) in result.stdout and attempt not in retained
        assert (attempt / 'tmp/first').read_text() == 'ran'
        assert (attempt / 'tmp/second').read_text() == 'ran'
        retained.add(attempt)
        assert set(default_project.iterdir()) == retained
        check_sentinel()
    result = run()
    assert result.returncode == 0 and not suite_attempt(result, default_project).exists()
    assert set(default_project.iterdir()) == retained
    assert not list((checkout / 'packages').rglob('__pycache__'))
    check_sentinel()
