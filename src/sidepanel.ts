// Copyright 2022-2026 Maastricht University Library
// SPDX-License-Identifier: Apache-2.0

// Side panel: lists the DOIs found on the page and shows evaluation results.
// It only reads storage and sends messages; the background worker does the work.

import type { Verdict } from './lib/ostrails.js';
import { LETTERS, TESTS } from './lib/profile.js';
import { percent, score } from './lib/score.js';
import { SCAN_KEY, SELECTED_KEY, evalKey, type Evaluation, type Message, type Scan } from './lib/store.js';

const pageEl = document.getElementById('page') as HTMLElement;
const resultEl = document.getElementById('result') as HTMLElement;
const moreEl = document.getElementById('more') as HTMLElement;

let moreOpen = false;
let scan: Scan | undefined;
let selected: string | undefined;
let evaluation: Evaluation | undefined;
let moved = false; // the user left the scanned page

const ICON: Record<Verdict | 'pending', string> = { pass: '✓', fail: '✗', indeterminate: '?', error: '!', pending: '…' };
const VERDICT_TEXT: Record<Verdict | 'pending', string> = {
  pass: 'passed',
  fail: 'failed',
  indeterminate: "couldn't tell",
  error: "didn't run",
  pending: 'waiting',
};

// Tiny DOM helper. Text always goes in as text, never as HTML.
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: (Node | string | null | undefined | false)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  for (const c of children) if (c) node.append(c);
  return node;
}

function send(msg: Message): void {
  chrome.runtime.sendMessage(msg).catch(() => {});
}

async function load(): Promise<void> {
  const session = await chrome.storage.session.get([SCAN_KEY, SELECTED_KEY]);
  scan = session[SCAN_KEY] as Scan | undefined;
  selected = session[SELECTED_KEY] as string | undefined;
  if (selected && !scan?.dois.some((d) => d.doi === selected)) selected = undefined;
  evaluation = selected ? ((await chrome.storage.local.get(evalKey(selected)))[evalKey(selected)] as Evaluation) : undefined;
  render();
}

function pick(doi: string): void {
  void chrome.storage.session.set({ [SELECTED_KEY]: doi });
  send({ type: 'evaluate', doi });
}

function render(): void {
  renderPage();
  renderResult();
}

function renderPage(): void {
  const parts: Node[] = [];
  if (moved) parts.push(el('p', { class: 'notice' }, 'You moved to another page. Click the extension icon to look for DOIs there.'));

  if (!scan) {
    parts.push(
      el('p', {}, 'Open a page that shows a DOI, like a dataset, article or software record, and click the extension icon.'),
    );
  } else if (scan.status === 'unsupported') {
    parts.push(el('p', {}, "This isn't a web page the extension can read. Open an article or dataset page and click the icon again."));
  } else if (scan.status === 'no-access') {
    parts.push(el('p', {}, "Couldn't read this page. Click the extension icon while you're on the page you want to check."));
  } else if (scan.dois.length === 0) {
    parts.push(
      el('h2', {}, 'No DOI on this page'),
      el(
        'p',
        {},
        'The FAIR extension only works on pages that show a DOI (like 10.5281/zenodo.1486394). ',
        'Try a dataset on Zenodo, PANGAEA or Dataverse, or an article page.',
      ),
    );
  } else {
    // The page's own DOI (a landing page) comes first and bigger, so it's clear
    // what "this page" is. DOIs that are only mentioned (references etc.) go below.
    const own = scan.dois.filter((d) => d.landing);
    const mentioned = scan.dois.filter((d) => !d.landing);
    if (own.length) {
      parts.push(el('h2', {}, 'This page'), doiList(own, true));
    } else if (mentioned.length) {
      // No DOI of its own, so the mentioned ones are the main choice.
      parts.push(
        el('h2', {}, `DOIs mentioned on this page (${mentioned.length})`),
        el('p', { class: 'hint' }, "This page isn't a DOI record itself, but it mentions these. Pick one to evaluate."),
        doiList(mentioned, false),
      );
    }
  }
  pageEl.replaceChildren(...parts);
  renderMore();
}

// When the page has its own DOI, the DOIs it only mentions go in a collapsed
// section below the results, out of the way.
function renderMore(): void {
  const hasOwn = !!scan?.dois.some((d) => d.landing);
  const mentioned = scan?.status === 'ok' ? scan.dois.filter((d) => !d.landing) : [];
  if (!hasOwn || !mentioned.length) {
    moreEl.replaceChildren();
    return;
  }
  const box = el(
    'details',
    { class: 'more' },
    el('summary', {}, `Also mentioned on this page (${mentioned.length})`),
    doiList(mentioned, false),
  );
  box.open = moreOpen || mentioned.some((d) => d.doi === selected);
  box.addEventListener('toggle', () => (moreOpen = box.open));
  moreEl.replaceChildren(box);
}

function doiList(dois: { doi: string }[], own: boolean): HTMLElement {
  const list = el('ul', { class: own ? 'dois own' : 'dois' });
  for (const d of dois) {
    const btn = el('button', { type: 'button', class: d.doi === selected ? 'doi selected' : 'doi' });
    if (own) {
      btn.append(
        el('span', { class: 'what' }, el('strong', {}, d.doi), el('small', {}, scan?.title || scan?.url || '')),
        el('span', { class: 'go' }, d.doi === selected ? 'Selected' : 'Evaluate'),
      );
    } else {
      btn.append(el('span', {}, d.doi));
    }
    btn.addEventListener('click', () => {
      pick(d.doi);
      // Picked from the list at the bottom: go back up to where the results are.
      if (moreEl.contains(btn)) window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    list.append(el('li', {}, btn));
  }
  return list;
}

function renderResult(): void {
  if (!selected) {
    resultEl.hidden = true;
    return;
  }
  resultEl.hidden = false;
  const doi = selected;
  const e = evaluation;
  const isOwn = scan?.dois.some((d) => d.doi === doi && d.landing);
  const parts: Node[] = [
    el('p', { class: 'context' }, isOwn ? 'Evaluating this page' : 'Evaluating a DOI mentioned on this page'),
    el('h2', { class: 'target' }, el('a', { href: 'https://doi.org/' + doi, target: '_blank', rel: 'noopener' }, doi)),
  ];

  if (!e) {
    parts.push(el('p', { class: 'hint' }, 'Starting…'));
  } else {
    const results = e.results;
    const all = score(TESTS, results);
    const done = TESTS.length - all.pending;

    if (e.status === 'running') {
      parts.push(
        el(
          'div',
          { class: 'running' },
          el('div', { class: 'spinner', 'aria-hidden': 'true' }),
          el('p', {}, el('strong', {}, `Running FAIR tests: ${done} of ${TESTS.length} done`)),
          el('progress', { max: String(TESTS.length), value: String(done) }),
          el(
            'p',
            { class: 'hint' },
            'This usually takes 20 to 60 seconds, slow repositories can take a few minutes. ',
            'You can close this panel, the tests keep running.',
          ),
        ),
      );
    } else {
      const pct = percent(all);
      const again = el('button', { type: 'button', class: 'link' }, 'Run again');
      again.addEventListener('click', () => send({ type: 'evaluate', doi, force: true }));
      parts.push(
        el(
          'div',
          { class: 'summary' },
          el('div', { class: 'ring', style: `--value:${pct ?? 0}` }, pct === null ? '–' : `${pct}%`),
          el(
            'div',
            {},
            el('p', {}, el('strong', {}, `${all.passed} of ${all.counted} tests passed`)),
            el('p', { class: 'hint' }, `Checked ${ago(e.finishedAt ?? e.startedAt)}. `, again),
          ),
        ),
      );
      if (e.interrupted) parts.push(el('p', { class: 'notice' }, 'The run stopped before all tests finished. Run it again to complete it.'));
      if (all.errors) {
        parts.push(
          el('p', { class: 'notice' }, `${all.errors} test${all.errors > 1 ? 's' : ''} didn't run because the test service didn't answer. They're left out of the score.`),
        );
      }
    }

    for (const { letter, name } of LETTERS) {
      const s = score(TESTS, results, letter);
      const pct = percent(s);
      const rows = TESTS.filter((t) => t.letter === letter).map((t) => {
        const r = results[t.id];
        const v: Verdict | 'pending' = r?.value ?? 'pending';
        const cells = [
          el('span', { class: `icon ${v}`, title: VERDICT_TEXT[v], 'aria-label': VERDICT_TEXT[v] }, ICON[v]),
          el('span', { class: 'label' }, t.label),
          el('span', { class: 'principle' }, t.principle),
        ];
        return el(
          'li',
          {},
          r?.log ? el('details', {}, el('summary', {}, ...cells), el('pre', {}, r.log)) : el('div', { class: 'row' }, ...cells),
        );
      });
      parts.push(
        el(
          'section',
          { class: `card ${letter}` },
          el(
            'h3',
            {},
            el('span', { class: 'letter' }, letter),
            name,
            el('span', { class: 'count' }, pct === null ? '' : `${s.passed}/${s.counted}`),
          ),
          el('ul', { class: 'tests' }, ...rows),
        ),
      );
    }
    parts.push(el('p', { class: 'hint' }, '✓ passed · ✗ failed · ? the test couldn’t tell · ! didn’t run. Click a test to see its log.'));
  }
  resultEl.replaceChildren(...parts);
}

function ago(t: number): string {
  const min = Math.round((Date.now() - t) / 60_000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  return `${h} h ago`;
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'session' && (SCAN_KEY in changes || SELECTED_KEY in changes)) {
    if (SCAN_KEY in changes) moved = false;
    void load();
  } else if (area === 'local' && selected && evalKey(selected) in changes) {
    evaluation = changes[evalKey(selected)]?.newValue as Evaluation | undefined;
    renderResult();
  }
});

// Tell the user when the panel no longer matches the page they're looking at.
chrome.tabs.onActivated.addListener(({ tabId }) => {
  moved = !!scan && tabId !== scan.tabId;
  renderPage();
});
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (scan && tabId === scan.tabId && info.status === 'loading') {
    moved = true;
    renderPage();
  }
});

(document.getElementById('version') as HTMLElement).textContent = chrome.runtime.getManifest().version;
void load();
