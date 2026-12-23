export function computeNets({ members, expenses }) {
  const nets = {};
  for (const member of members) {
    nets[member] = 0;
  }

  for (const expense of expenses) {
    nets[expense.paidBy] = (nets[expense.paidBy] ?? 0) + expense.amountInPaise;
    for (const split of expense.splits) {
      nets[split.user] = (nets[split.user] ?? 0) - split.amountInPaise;
    }
  }

  let sum = 0;
  for (const net of Object.values(nets)) {
    sum += net;
  }

  if (sum !== 0) {
    throw new Error(`Nets do not sum to zero: ${sum}`);
  }

  return nets;
}

function pickDebtor(working) {
  let debtor = null;
  let debtorNet = 0;
  for (const [user, net] of Object.entries(working)) {
    if (net < 0) {
      if (
        debtor === null ||
        net < debtorNet ||
        (net === debtorNet && user < debtor)
      ) {
        debtor = user;
        debtorNet = net;
      }
    }
  }
  return debtor;
}

function pickCreditor(working) {
  let creditor = null;
  let creditorNet = 0;
  for (const [user, net] of Object.entries(working)) {
    if (net > 0) {
      if (
        creditor === null ||
        net > creditorNet ||
        (net === creditorNet && user < creditor)
      ) {
        creditor = user;
        creditorNet = net;
      }
    }
  }
  return creditor;
}

export function settleUp({ members, expenses }) {
  const nets = computeNets({ members, expenses });
  const working = { ...nets };
  const transfers = [];

  while (true) {
    const debtor = pickDebtor(working);
    const creditor = pickCreditor(working);

    if (debtor === null || creditor === null) {
      break;
    }

    const transfer = Math.min(-working[debtor], working[creditor]);
    transfers.push({
      from: debtor,
      to: creditor,
      amountInPaise: transfer,
    });

    working[debtor] += transfer;
    working[creditor] -= transfer;
  }

  return { nets, transfers };
}
