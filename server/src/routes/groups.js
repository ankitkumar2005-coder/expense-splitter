import express from 'express';
import Group from '../models/Group.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { createGroupSchema } from '../schemas/group.schema.js';

const router = express.Router();

router.use(requireAuth);

router.post('/', async (req, res) => {
  const { name, memberIds, memberEmails } = createGroupSchema.parse(req.body);
  const ownerId = req.user.id;

  let emailIds = [];
  if (memberEmails.length > 0) {
    const emailUsers = await User.find({ email: { $in: memberEmails } }).select('email');
    const foundEmails = new Set(emailUsers.map((u) => u.email));
    const missing = [...new Set(memberEmails)].filter((e) => !foundEmails.has(e));
    if (missing.length > 0) {
      const err = new Error(`Unknown member email(s): ${missing.join(', ')}`);
      err.status = 400;
      throw err;
    }
    emailIds = emailUsers.map((u) => String(u._id));
  }

  const uniqueMembers = [...new Set([ownerId, ...memberIds, ...emailIds])];

  const existing = await User.find({ _id: { $in: uniqueMembers } }).select('_id');
  if (existing.length !== uniqueMembers.length) {
    const err = new Error('One or more member ids are invalid');
    err.status = 400;
    throw err;
  }

  const group = await Group.create({ name, owner: ownerId, members: uniqueMembers });
  res.status(201).json({ group });
});

router.get('/', async (req, res) => {
  const groups = await Group.find({ members: req.user.id })
    .populate('owner', 'name email')
    .populate('members', 'name email')
    .sort({ createdAt: -1 });
  res.json({ groups });
});

router.get('/:id', async (req, res) => {
  const group = await Group.findById(req.params.id);
  if (!group) {
    const err = new Error('Group not found');
    err.status = 404;
    throw err;
  }

  const isMember = group.members.some((m) => String(m) === req.user.id);
  if (!isMember) {
    const err = new Error('Not a member of this group');
    err.status = 403;
    throw err;
  }

  await group.populate([
    { path: 'owner', select: 'name email' },
    { path: 'members', select: 'name email' },
  ]);

  res.json({ group });
});

export default router;
