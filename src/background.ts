// Copyright 2022-2026 Maastricht University Library
// SPDX-License-Identifier: Apache-2.0

// Background worker: reads DOIs from the page when the icon is clicked and
// runs the evaluations, so they keep going when the side panel is closed.

import { findDois, type PageData } from './lib/doi.js';
import { runTests, toGuid } from './lib/ostrails.js';
import { TESTS } from './lib/profile.js';
import { SCAN_KEY, evalKey, isExpired, type Evaluation, type Message, type Scan } from './lib/store.js';

const MAX_LOG = 20_000;
const running = new Set<string>();

chrome.action.onClicked.addListener((tab) => {
  // Open first, while Chrome still counts this as a user click.
  chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
  void scan(tab);
});

chrome.runtime.onMessage.addListener((msg: Message) => {
  if (msg?.type === 'evaluate' && typeof msg.doi === 'string') void evaluate(msg.doi, msg.force === true);
  if (msg?.type === 'rescan' && typeof msg.tabId === 'number') {
    chrome.tabs.get(msg.tabId).then(scan, () => {});
  }
});

void tidyUp();

// Runs every time the worker starts. Anything still marked as running was cut
// off when the previous worker stopped, so mark it as interrupted. Old results go.
async function tidyUp(): Promise<void> {
  const all = await chrome.storage.local.get(null);
  const now = Date.now();
  const stale: string[] = [];
  const fixed: Record<string, Evaluation> = {};
  for (const [key, value] of Object.entries(all)) {
    if (!key.startsWith('eval:')) continue;
    const e = value as Evaluation;
    if (isExpired(e, now)) stale.push(key);
    else if (e.status === 'running' && !running.has(key)) {
      fixed[key] = { ...e, status: 'done', interrupted: true, finishedAt: now };
    }
  }
  if (stale.length) await chrome.storage.local.remove(stale);
  if (Object.keys(fixed).length) await chrome.storage.local.set(fixed);
}

async function scan(tab: chrome.tabs.Tab): Promise<void> {
  const base: Scan = { tabId: tab.id ?? -1, url: tab.url ?? '', title: tab.title ?? '', status: 'ok', dois: [], at: Date.now() };
  if (tab.id === undefined || (tab.url && !/^https?:/i.test(tab.url))) {
    await saveScan({ ...base, status: 'unsupported' });
    return;
  }
  try {
    const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPage });
    const page = res?.result as PageData | undefined;
    if (!page) throw new Error('Nothing came back from the page');
    await saveScan({ ...base, url: page.url, title: page.title, dois: findDois(page) });
  } catch {
    // No permission (the icon was not clicked on this page) or a protected page.
    await saveScan({ ...base, status: 'no-access' });
  }
}

function saveScan(s: Scan): Promise<void> {
  return chrome.storage.session.set({ [SCAN_KEY]: s });
}

// Injected into the page. Must not use anything from outside this function.
function readPage(): PageData {
  const names = /^(citation_doi|dc\.identifier|dcterms\.identifier|prism\.doi|bepress_citation_doi)$/i;
  const meta = Array.from(document.querySelectorAll('meta'))
    .filter((m) => names.test(m.getAttribute('name') ?? m.getAttribute('property') ?? ''))
    .map((m) => m.content);
  const jsonld = Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
    .slice(0, 10)
    .map((s) => (s.textContent ?? '').slice(0, 200_000));
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href*="doi.org/10."]'))
    .slice(0, 500)
    .map((a) => a.href);
  const text = (document.body?.innerText ?? '').slice(0, 500_000);
  return { url: location.href, title: document.title, meta, jsonld, links, text };
}

async function evaluate(doi: string, force: boolean): Promise<void> {
  const key = evalKey(doi);
  if (running.has(key)) return;
  const existing = (await chrome.storage.local.get(key))[key] as Evaluation | undefined;
  if (!force && existing && !existing.interrupted && !isExpired(existing, Date.now())) return;

  running.add(key);
  const ev: Evaluation = { doi, status: 'running', startedAt: Date.now(), results: {} };
  await chrome.storage.local.set({ [key]: ev });
  // Chrome stops idle workers after 30 s. A cheap API call now and then keeps
  // this one alive while the tests are out.
  const keepAlive = setInterval(() => void chrome.runtime.getPlatformInfo(), 20_000);
  try {
    await runTests(
      TESTS.map((t) => t.id),
      toGuid(doi),
      async (id, outcome) => {
        ev.results[id] = { value: outcome.value, log: outcome.log.slice(0, MAX_LOG) };
        await chrome.storage.local.set({ [key]: ev });
      },
    );
  } finally {
    clearInterval(keepAlive);
    ev.status = 'done';
    ev.finishedAt = Date.now();
    await chrome.storage.local.set({ [key]: ev });
    running.delete(key);
  }
}
