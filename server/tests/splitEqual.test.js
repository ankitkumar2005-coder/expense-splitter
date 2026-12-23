import { describe, it, expect } from 'vitest';
import { splitEqual } from '../src/schemas/expense.schema.js';

const A = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const B = 'bbbbbbbbbbbbbbbbbbbbbbbb';
const C = 'cccccccccccccccccccccccc';
const D = 'dddddddddddddddddddddddd';

function sum(arr) {
  return arr.reduce((s, x) => s + x.amountInPaise, 0);
}

describe('splitEqual', () => {
  it('10000 paise / 3 ? 3334 + 3333 + 3333, extra to smallest id', () => {
    const r = splitEqual(10000, [C, A, B]);
    expect(r).toEqual([
      { user: A, amountInPaise: 3334 },
      { user: B, amountInPaise: 3333 },
      { user: C, amountInPaise: 3333 },
    ]);
    expect(sum(r)).toBe(10000);
  });

  it('is order-independent (sorts internally)', () => {
    expect(splitEqual(10000, [C, A, B])).toEqual(splitEqual(10000, [A, B, C]));
  });

  it('10000 / 4 divides evenly', () => {
    const r = splitEqual(10000, [A, B, C, D]);
    expect(r.every((x) => x.amountInPaise === 2500)).toBe(true);
  });

  it('10001 / 3 ? remainder 2 ? first two get extra paise', () => {
    const r = splitEqual(10001, [A, B, C]);
    expect(r).toEqual([
      { user: A, amountInPaise: 3334 },
      { user: B, amountInPaise: 3334 },
      { user: C, amountInPaise: 3333 },
    ]);
    expect(sum(r)).toBe(10001);
  });

  it('1 paise / 3 ? first gets 1, others 0, sum exact', () => {
    const r = splitEqual(1, [A, B, C]);
    expect(r).toEqual([
      { user: A, amountInPaise: 1 },
      { user: B, amountInPaise: 0 },
      { user: C, amountInPaise: 0 },
    ]);
    expect(sum(r)).toBe(1);
  });
});
