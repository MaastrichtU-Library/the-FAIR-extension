import { describe, expect, it } from 'vitest';
import { percent, score } from '../src/lib/score.js';
import type { TestDef } from '../src/lib/profile.js';

const tests: TestDef[] = [
  { id: 'f1', letter: 'F', principle: 'F1', label: '' },
  { id: 'f2', letter: 'F', principle: 'F2', label: '' },
  { id: 'a1', letter: 'A', principle: 'A1', label: '' },
  { id: 'r1', letter: 'R', principle: 'R1', label: '' },
];

describe('score', () => {
  it('counts pass, fail, indeterminate, errors and pending', () => {
    const results = {
      f1: { value: 'pass' as const, log: '' },
      f2: { value: 'indeterminate' as const, log: '' },
      a1: { value: 'error' as const, log: '' },
    };
    expect(score(tests, results)).toEqual({ passed: 1, counted: 2, errors: 1, pending: 1 });
    expect(score(tests, results, 'F')).toEqual({ passed: 1, counted: 2, errors: 0, pending: 0 });
    expect(percent(score(tests, results, 'F'))).toBe(50);
  });

  it('has no percent when nothing was counted', () => {
    expect(percent(score(tests, {}, 'R'))).toBeNull();
  });
});
