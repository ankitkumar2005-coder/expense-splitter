import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const createGroupSchema = z.object({
  name: z.string().trim().min(1).max(100),
  memberIds: z.array(objectId).max(50).default([]),
});
