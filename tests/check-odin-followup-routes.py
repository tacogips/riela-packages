"""Static distribution contract for the 13 odin-followup-* packages.

Checks role routing, provider metadata, prompt safety text and README wording,
then proves the checker is mutation sensitive by feeding it broken copies.
"""
import json
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
ROUTES = {
    'design': ('gpt-6.3-astra', 'codex-agent'),
    'design-review': ('gemini-4-neon', 'antigravity-agent'),
    'review': ('gemini-4-neon', 'antigravity-agent'),
    'design-revision': ('claude-sonnet-5-5', 'claude-code-agent'),
    'implement': ('claude-sonnet-5-5', 'claude-code-agent'),
    'test': ('claude-sonnet-5-5', 'claude-code-agent'),
}
BACKENDS = {'codex-agent', 'claude-code-agent', 'antigravity-agent'}
REQUIRED_TEXT = ('Terminal', 'Ghostty', '.command', 'TMPDIR', 'Raven', 'foreground')
STALE = re.compile(r'\b(?:gpt-6\.2-sol|gpt-6\.1-terra|Sol|Terra)\b')


def problems(pkg):
    """Return contract violations for a package represented as plain data."""
    out = []
    if set(pkg['manifest']['backends']) != BACKENDS:
        out.append('manifest backends')
    if set(pkg['manifest']['workflow']['backends']) != BACKENDS:
        out.append('manifest workflow backends')
    for role, (model, backend) in ROUTES.items():
        node, prompt = pkg['nodes'][role], pkg['prompts'][role]
        if (node['model'], node['executionBackend'], node['effort']) != (model, backend, 'medium'):
            out.append(f'{role} route')
        for word in REQUIRED_TEXT:
            if word not in prompt:
                out.append(f'{role} prompt lacks {word}')
        if '/Volumes/' in prompt:
            out.append(f'{role} prompt hardcodes a volume')
        if role.endswith('review') and 'P0/P1' not in prompt:
            out.append(f'{role} prompt lacks P0/P1')
    if STALE.search(pkg['readme']):
        out.append('README mentions stale routing')
    return out


def load(path):
    w = path / 'workflows' / path.name
    nodes, prompts = {}, {}
    for role in ROUTES:
        nodes[role] = json.loads((w / 'nodes' / f'node-{role}.json').read_text())
        prompts[role] = (w / nodes[role]['promptTemplateFile']).read_text()
    return {
        'manifest': json.loads((path / 'riela-package.json').read_text()),
        'nodes': nodes,
        'prompts': prompts,
        'readme': (path / 'README.md').read_text(),
    }


packages = sorted((root / 'packages').glob('odin-followup-*'))
assert len(packages) == 13, len(packages)
failed = False
for path in packages:
    found = problems(load(path))
    if found:
        failed = True
        print(path.name, *found, sep='\n  ', file=sys.stderr)

# Mutation sensitivity: every mutation of a good fixture must be detected.
good = load(packages[0])
if not failed:
    assert problems(good) == [], 'fixture must be clean'
    import copy

    def mutate(fn):
        m = copy.deepcopy(good)
        fn(m)
        return problems(m)

    mutations = {
        'backend dropped': lambda m: m['manifest']['backends'].remove('antigravity-agent'),
        'wrong model': lambda m: m['nodes']['review'].update(model='gpt-6.2-sol'),
        'wrong backend': lambda m: m['nodes']['test'].update(executionBackend='codex-agent'),
        'wrong effort': lambda m: m['nodes']['design'].update(effort='high'),
        'Ghostty missing': lambda m: m['prompts'].update(implement=m['prompts']['implement'].replace('Ghostty', '')),
        'TMPDIR missing': lambda m: m['prompts'].update(test=m['prompts']['test'].replace('TMPDIR', '')),
        'volume literal': lambda m: m['prompts'].update(design=m['prompts']['design'] + '/Volumes/x'),
        'P0/P1 missing': lambda m: m['prompts'].update(review=m['prompts']['review'].replace('P0/P1', '')),
        'stale README': lambda m: m.update(readme=m['readme'] + ' Sol'),
    }
    for name, fn in mutations.items():
        if not mutate(fn):
            failed = True
            print('mutation not detected:', name, file=sys.stderr)

sys.exit(1 if failed else 0)
