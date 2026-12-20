// Copyright 2022-2026 Maastricht University Library
// SPDX-License-Identifier: Apache-2.0

// Shapes of what the background worker stores and the side panel reads.

import type { FoundDoi } from './doi.js';
import type { TestOutcome } from './ostrails.js';

export const CACHE_MS = 24 * 60 * 60 * 1000;

// chrome.storage.session: the last page we scanned.
export const SCAN_KEY = 'scan';
export interface Scan {
  tabId: number;
  url: string;
  title: string;
  // ok: page was read; unsupported: not a web page; no-access: we may not read it
  status: 'ok' | 'unsupported' | 'no-access';
  dois: FoundDoi[];
  at: number;
}

// chrome.storage.session: the DOI picked in the panel.
export const SELECTED_KEY = 'selected';

// chrome.storage.local: one evaluation per DOI, kept for CACHE_MS.
export interface Evaluation {
  doi: string;
  status: 'running' | 'done';
  // set when the run stopped before every test finished (e.g. Chrome closed)
  interrupted?: boolean;
  startedAt: number;
  finishedAt?: number;
  results: Record<string, TestOutcome>;
}

export function evalKey(doi: string): string {
  return 'eval:' + doi.toLowerCase();
}

export function isExpired(e: Evaluation, now: number): boolean {
  return e.status === 'done' && now - (e.finishedAt ?? e.startedAt) > CACHE_MS;
}

// Messages from the side panel to the background worker.
export type Message = { type: 'evaluate'; doi: string; force?: boolean } | { type: 'rescan'; tabId: number };
