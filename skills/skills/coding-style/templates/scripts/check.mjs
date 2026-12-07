// Runs the four pre-commit checks (the same ones CI runs) and ends with one line per check.
// Every check runs even if an earlier one fails. A failing check prints the tail of its output; lint
// and type-check print only their error lines, so lint's standing warnings and turbo's logs don't bury them.
// An optional check runs only where its toolchain is installed; elsewhere it prints `skip` and why.
import { spawnSync } from 'node:child_process';

const CHECKS = ['lint', 'format:check', 'type-check', 'test'];
// A check that needs a toolchain not every machine has (Python, a database, a browser), e.g.
//   { name: 'test:py', available: () => spawnSync('python3', ['-c', 'import openpyxl']).status === 0,
//     missing: 'no Python with openpyxl' }
// Never drop such a check silently: where it can't run it prints `skip` with the reason.
const OPTIONAL = [];
const ERRORS_ONLY = new Set(['lint', 'type-check']);
const TAIL_LINES = 40;

function run(name) {
  const result = spawnSync('pnpm', ['run', '--silent', name], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const ok = result.status === 0;

  if (!ok) {
    let lines = `${result.stdout}${result.stderr}`.trimEnd().split('\n');

    if (ERRORS_ONLY.has(name)) {
      lines = lines.filter((line) => /\berror\b/i.test(line));
    }

    console.log(`\n--- ${name} failed (last ${TAIL_LINES} lines) ---`);
    console.log(lines.slice(-TAIL_LINES).join('\n'));
  }

  return { name, status: ok ? 'ok' : 'FAIL' };
}

const results = [
  ...CHECKS.map(run),
  ...OPTIONAL.map(({ name, available, missing }) =>
    available() ? run(name) : { name, status: 'skip', detail: missing }
  ),
];

console.log('');

for (const { name, status, detail } of results) {
  console.log(`${status.padEnd(4)} ${name}${detail ? ` (${detail})` : ''}`);
}

process.exit(results.some((r) => r.status === 'FAIL') ? 1 : 0);
