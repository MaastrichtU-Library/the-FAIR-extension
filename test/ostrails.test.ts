import { describe, expect, it } from 'vitest';
import { parseResult, runTest, runTests } from '../src/lib/ostrails.js';

const reply = (value: string) => ({
  '@graph': [
    { '@type': 'ftr:TestExecutionActivity' },
    { '@type': ['ftr:TestResult'], 'prov:value': { '@value': value }, 'ftr:log': { '@value': 'INFO: ok' } },
  ],
});

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

describe('parseResult', () => {
  it('reads pass, fail and indeterminate', () => {
    expect(parseResult(reply('pass'))).toEqual({ value: 'pass', log: 'INFO: ok' });
    expect(parseResult(reply('fail')).value).toBe('fail');
    expect(parseResult(reply('indeterminate')).value).toBe('indeterminate');
  });

  it('treats unknown values as indeterminate', () => {
    expect(parseResult(reply('maybe')).value).toBe('indeterminate');
  });

  it('returns an error when there is no result node', () => {
    expect(parseResult({ '@graph': [] }).value).toBe('error');
    expect(parseResult('<html>502</html>').value).toBe('error');
  });
});

describe('runTest', () => {
  it('retries once after a server error', async () => {
    let calls = 0;
    const fetchFn = (async () => (++calls === 1 ? new Response('', { status: 502 }) : ok(reply('pass')))) as typeof fetch;
    expect((await runTest('t', '10.1/x', fetchFn)).value).toBe('pass');
    expect(calls).toBe(2);
  });

  it('gives up after two failures', async () => {
    const fetchFn = (async () => new Response('', { status: 503 })) as typeof fetch;
    expect(await runTest('t', '10.1/x', fetchFn)).toEqual({ value: 'error', log: 'Error: HTTP 503' });
  });
});

describe('runTests', () => {
  it('reports every test once', async () => {
    const fetchFn = (async () => ok(reply('fail'))) as typeof fetch;
    const seen: string[] = [];
    await runTests(['a', 'b', 'c', 'd', 'e', 'f'], '10.1/x', (id) => void seen.push(id), fetchFn);
    expect(seen.sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });
});
