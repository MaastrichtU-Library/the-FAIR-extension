// Copyright 2022-2026 Maastricht University Library
// SPDX-License-Identifier: Apache-2.0

import type { Letter, TestDef } from './profile.js';
import type { TestOutcome } from './ostrails.js';

export interface Score {
  passed: number;
  // Tests that gave a verdict (pass, fail or indeterminate). Errors don't count.
  counted: number;
  errors: number;
  pending: number;
}

// Score a set of tests. Indeterminate counts as "not passed"; errors are left out.
export function score(tests: TestDef[], results: Record<string, TestOutcome>, letter?: Letter): Score {
  const s: Score = { passed: 0, counted: 0, errors: 0, pending: 0 };
  for (const t of tests) {
    if (letter && t.letter !== letter) continue;
    const r = results[t.id];
    if (!r) s.pending++;
    else if (r.value === 'error') s.errors++;
    else {
      s.counted++;
      if (r.value === 'pass') s.passed++;
    }
  }
  return s;
}

export function percent(s: Score): number | null {
  return s.counted === 0 ? null : Math.round((100 * s.passed) / s.counted);
}
