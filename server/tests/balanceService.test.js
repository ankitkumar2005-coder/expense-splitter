import { describe, it, expect } from 'vitest';
import { computeNets, settleUp } from '../src/services/balanceService.js';

const A = '60a000000000000000000001';
const B = '60a000000000000000000002';
const C = '60a000000000000000000003';
const D = '60a000000000000000000004';

function applyTransfers(nets, transfers) {
  const after = { ...nets };
  for (const t of transfers) {
    after[t.from] += t.amountInPaise;
    after[t.to] -= t.amountInPaise;
  }
  return after;
}

describe('computeNets', () => {
  it('returns all-zero nets when there are no expenses', () => {
    const nets = computeNets({ members: [A, B], expenses: [] });
    expect(nets).toEqual({ [A]: 0, [B]: 0 });
  });

  it('10000 paise split 3 ways gives exact nets', () => {
    const nets = computeNets({
      members: [A, B, C],
      expenses: [{
        paidBy: A, amountInPaise: 10000,
        splits: [
          { user: A, amountInPaise: 3333 },
          { user: B, amountInPaise: 3333 },
          { user: C, amountInPaise: 3334 },
        ],
      }],
    });
    expect(nets[A]).toBe(6667);
    expect(nets[B]).toBe(-3333);
    expect(nets[C]).toBe(-3334);
    expect(Object.values(nets).reduce((s, n) => s + n, 0)).toBe(0);
  });

  it('throws when nets do not sum to zero', () => {
    expect(() => computeNets({
      members: [A, B],
      expenses: [{
        paidBy: A, amountInPaise: 5000,
        splits: [
          { user: A, amountInPaise: 2500 },
          { user: B, amountInPaise: 2000 },
        ],
      }],
    })).toThrow(/Nets do not sum to zero/);
  });
});

describe('settleUp', () => {
  it('10000/3 ? 2 transfers, all nets zeroed', () => {
    const { nets, transfers } = settleUp({
      members: [A, B, C],
      expenses: [{
        paidBy: A, amountInPaise: 10000,
        splits: [
          { user: A, amountInPaise: 3333 },
          { user: B, amountInPaise: 3333 },
          { user: C, amountInPaise: 3334 },
        ],
      }],
    });
    expect(transfers).toHaveLength(2);
    const after = applyTransfers(nets, transfers);
    expect(Object.values(after).every((v) => v === 0)).toBe(true);
  });

  it('empty expenses ? no transfers', () => {
    const { nets, transfers } = settleUp({ members: [A, B], expenses: [] });
    expect(transfers).toEqual([]);
    expect(nets).toEqual({ [A]: 0, [B]: 0 });
  });

  it('is deterministic across repeated calls', () => {
    const expenses = [{
      paidBy: C, amountInPaise: 600,
      splits: [
        { user: A, amountInPaise: 200 },
        { user: B, amountInPaise: 200 },
        { user: C, amountInPaise: 200 },
      ],
    }];
    const r1 = settleUp({ members: [A, B, C], expenses });
    const r2 = settleUp({ members: [A, B, C], expenses });
    expect(r1.transfers).toEqual(r2.transfers);
  });

  it('4-person multi-expense: transfer count ? n?1, all nets zeroed', () => {
    const expenses = [
      { paidBy: A, amountInPaise: 10000, splits: [
        { user: A, amountInPaise: 2500 }, { user: B, amountInPaise: 2500 },
        { user: C, amountInPaise: 2500 }, { user: D, amountInPaise: 2500 },
      ]},
      { paidBy: B, amountInPaise: 2000, splits: [
        { user: B, amountInPaise: 1000 }, { user: C, amountInPaise: 1000 },
      ]},
    ];
    const { nets, transfers } = settleUp({ members: [A, B, C, D], expenses });
    expect(transfers.length).toBeLessThanOrEqual(3);
    const after = applyTransfers(nets, transfers);
    expect(Object.values(after).every((v) => v === 0)).toBe(true);
  });
});
