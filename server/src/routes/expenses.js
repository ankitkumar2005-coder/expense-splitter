import express from 'express';
import Expense from '../models/Expense.js';
import Group from '../models/Group.js';
import { requireAuth } from '../middleware/auth.js';
import { createExpenseSchema, splitEqual } from '../schemas/expense.schema.js';
import { settleUp } from '../services/balanceService.js';

const router = express.Router();
router.use(requireAuth);

async function loadGroupForMember(groupId, userId) {
  const group = await Group.findById(groupId);
  if (!group) {
    const err = new Error('Group not found');
    err.status = 404;
    throw err;
  }
  const memberIds = group.members.map((m) => String(m));
  if (!memberIds.includes(userId)) {
    const err = new Error('Not a member of this group');
    err.status = 403;
    throw err;
  }
  return { group, memberIds };
}

router.post('/', async (req, res) => {
  const { groupId, paidBy, amountInPaise, description, splitAmong } = createExpenseSchema.parse(req.body);

  const { memberIds } = await loadGroupForMember(groupId, req.user.id);

  if (!memberIds.includes(paidBy)) {
    const err = new Error('paidBy must be a member of the group');
    err.status = 400;
    throw err;
  }

  const splitMembers = splitAmong ?? memberIds;
  const badSplit = splitMembers.find((id) => !memberIds.includes(id));
  if (badSplit) {
    const err = new Error('All splitAmong members must be group members');
    err.status = 400;
    throw err;
  }

  const splits = splitEqual(amountInPaise, splitMembers);

  const expense = await Expense.create({
    group: groupId,
    paidBy,
    amountInPaise,
    splits,
    description,
  });

  res.status(201).json({ expense });
});

router.get('/group/:groupId', async (req, res) => {
  await loadGroupForMember(req.params.groupId, req.user.id);

  const expenses = await Expense.find({ group: req.params.groupId })
    .populate('paidBy', 'name email')
    .populate('splits.user', 'name email')
    .sort({ createdAt: -1 });

  res.json({ expenses });
});

router.get('/group/:groupId/balances', async (req, res) => {
  const { group, memberIds } = await loadGroupForMember(req.params.groupId, req.user.id);

  const expenses = await Expense.find({ group: req.params.groupId }).lean();

  const payload = expenses.map((e) => ({
    paidBy: String(e.paidBy),
    amountInPaise: e.amountInPaise,
    splits: e.splits.map((s) => ({ user: String(s.user), amountInPaise: s.amountInPaise })),
  }));

  const { nets, transfers } = settleUp({ members: memberIds, expenses: payload });

  await group.populate('members', 'name email');
  const nameById = {};
  for (const m of group.members) {
    nameById[String(m._id)] = m.name;
  }

  res.json({ nets, transfers, names: nameById });
});

export default router;
