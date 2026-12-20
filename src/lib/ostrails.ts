// Copyright 2022-2026 Maastricht University Library
// SPDX-License-Identifier: Apache-2.0

// Client for the OSTrails FAIR Core tests (FTR API). One POST per test.

export const TEST_URL = 'https://tests.ostrails.eu/tests/assess/test/';
export const TIMEOUT_MS = 70_000;
export const CONCURRENCY = 4;

export type Verdict = 'pass' | 'fail' | 'indeterminate' | 'error';

export interface TestOutcome {
  value: Verdict;
  log: string;
}

// What we send as resource_identifier for a DOI. We send the doi.org link, not
// the bare DOI. Compared on 3 DOIs (Dec 2026): the link was faster overall and
// passes F3 (metadata holds its own identifier, which repositories write as a
// link). The bare DOI only did better on A2, where the link gives "couldn't tell".
export function toGuid(doi: string): string {
  return 'https://doi.org/' + doi;
}

// Find the ftr:TestResult node in the JSON-LD and read its verdict.
export function parseResult(json: unknown): TestOutcome {
  const graph = (json as { '@graph'?: unknown })?.['@graph'];
  const nodes = Array.isArray(graph) ? graph : [];
  const node = nodes.find((n) => {
    const type = (n as Record<string, unknown>)?.['@type'];
    return (Array.isArray(type) ? type : [type]).includes('ftr:TestResult');
  }) as Record<string, { '@value'?: unknown } | undefined> | undefined;
  if (!node) return { value: 'error', log: 'No test result in the response.' };

  const raw = String(node['prov:value']?.['@value'] ?? '').toLowerCase();
  const value: Verdict = raw === 'pass' || raw === 'fail' ? raw : 'indeterminate';
  const log = String(node['ftr:log']?.['@value'] ?? '');
  return { value, log };
}

async function postOnce(testId: string, guid: string, fetchFn: typeof fetch): Promise<TestOutcome> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetchFn(TEST_URL + encodeURIComponent(testId), {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ resource_identifier: guid }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return parseResult(await res.json());
  } finally {
    clearTimeout(timer);
  }
}

// Run one test, retrying once on network or server errors.
export async function runTest(testId: string, guid: string, fetchFn: typeof fetch = fetch): Promise<TestOutcome> {
  let lastError = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await postOnce(testId, guid, fetchFn);
    } catch (err) {
      lastError = err instanceof Error && err.name === 'AbortError' ? 'The test took too long.' : String(err);
    }
  }
  return { value: 'error', log: lastError };
}

// Run many tests with a small concurrency limit, reporting each as it finishes.
export async function runTests(
  testIds: string[],
  guid: string,
  onResult: (testId: string, outcome: TestOutcome) => void | Promise<void>,
  fetchFn: typeof fetch = fetch,
): Promise<void> {
  const queue = [...testIds];
  const worker = async () => {
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      await onResult(id, await runTest(id, guid, fetchFn));
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
}
