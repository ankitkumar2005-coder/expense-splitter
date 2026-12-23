import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const createExpenseSchema = z.object({
  groupId: objectId,
  paidBy: objectId,
  amountInPaise: z.number().int().min(1).max(100000000),
  description: z.string().trim().max(200).optional(),
  splitAmong: z.array(objectId).min(1).max(100).optional(),
});

export function splitEqual(amountInPaise, memberIds) {
  const sorted = [...memberIds].sort();
  const n = sorted.length;
  const base = Math.floor(amountInPaise / n);
  const remainder = amountInPaise - base * n;

  return sorted.map((user, i) => ({
    user,
    amountInPaise: base + (i < remainder ? 1 : 0),
  }));
}
