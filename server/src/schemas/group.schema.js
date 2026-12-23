import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const email = z.string().trim().toLowerCase().email();

export const createGroupSchema = z.object({
  name: z.string().trim().min(1).max(100),
  memberIds: z.array(objectId).max(50).default([]),
  memberEmails: z.array(email).max(50).default([]),
});
