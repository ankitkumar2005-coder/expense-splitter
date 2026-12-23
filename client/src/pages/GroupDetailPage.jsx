import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, ApiError } from '../api.js';
import { useAuth } from '../auth.jsx';

function formatRupees(paise) {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  return `${sign}?${(abs / 100).toFixed(2)}`;
}

export default function GroupDetailPage() {
  const { groupId } = useParams();
  const { user } = useAuth();

  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [description, setDescription] = useState('');
  const [splitAmong, setSplitAmong] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [g, e, b] = await Promise.all([
        api.getGroup(groupId),
        api.listExpenses(groupId),
        api.getBalances(groupId),
      ]);
      setGroup(g.group);
      setExpenses(e.expenses);
      setBalances(b);
      setPaidBy((prev) => prev || user._id);
      setSplitAmong((prev) =>
        prev.length > 0 ? prev : g.group.members.map((m) => m._id)
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load group');
    } finally {
      setLoading(false);
    }
  }, [groupId, user._id]);

  useEffect(() => { load(); }, [load]);

  function toggleSplit(memberId) {
    setSplitAmong((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  }

  async function handleAddExpense(e) {
    e.preventDefault();
    setFormError('');
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFormError('Enter a positive amount');
      return;
    }
    const amountInPaise = Math.round(parsed * 100);
    if (amountInPaise <= 0) {
      setFormError('Amount too small');
      return;
    }
    if (splitAmong.length === 0) {
      setFormError('Select at least one person to split among');
      return;
    }
    setSubmitting(true);
    try {
      await api.createExpense({
        groupId,
        paidBy,
        amountInPaise,
        description: description.trim() || undefined,
        splitAmong,
      });
      setAmount('');
      setDescription('');
      await load();
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setFormError(`${err.message}: ${err.details.map((d) => d.message).join('; ')}`);
      } else {
        setFormError(err instanceof ApiError ? err.message : 'Failed to add expense');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading && !group) return <div className="page-loading">Loading?</div>;
  if (error) return (
    <div className="card">
      <div className="error">{error}</div>
      <Link to="/groups">? Back to groups</Link>
    </div>
  );
  if (!group) return null;

  const memberById = Object.fromEntries(group.members.map((m) => [m._id, m]));
  const allSettled = balances && balances.transfers.length === 0
    && Object.values(balances.nets).every((n) => n === 0);

  return (
    <>
      <div className="card">
        <div className="row-between">
          <div>
            <h1>{group.name}</h1>
            <p className="muted">{group.members.length} member{group.members.length === 1 ? '' : 's'}</p>
          </div>
          <Link to="/groups">? All groups</Link>
        </div>
      </div>

      <div className="card">
        <h2>Balances</h2>
        {balances && (
          <>
            <ul className="list">
              {group.members.map((m) => {
                const net = balances.nets[m._id] || 0;
                const cls = net > 0 ? 'pos' : net < 0 ? 'neg' : 'settled';
                return (
                  <li key={m._id} className="list-item static">
                    <span className="list-title">{m.name}</span>
                    <span className={cls}>{net === 0 ? 'settled' : formatRupees(net)}</span>
                  </li>
                );
              })}
            </ul>
            {balances.transfers.length > 0 && (
              <>
                <h3>Settle up</h3>
                <ul className="list">
                  {balances.transfers.map((t, i) => (
                    <li key={i} className="list-item static">
                      <span>
                        {balances.names[t.from] || memberById[t.from]?.name || t.from} pays{' '}
                        {balances.names[t.to] || memberById[t.to]?.name || t.to}
                      </span>
                      <span className="amount">{formatRupees(t.amountInPaise)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {allSettled && <p className="muted">Everyone is settled up.</p>}
          </>
        )}
      </div>

      <div className="card">
        <h2>Expenses</h2>
        {expenses.length === 0 ? (
          <p className="muted">No expenses yet. Add one below.</p>
        ) : (
          <div>
            {expenses.map((e) => (
              <div key={e._id} className="expense-item">
                <div className="row-between">
                  <strong>{e.description || '(no description)'}</strong>
                  <span className="amount">{formatRupees(e.amountInPaise)}</span>
                </div>
                <div className="muted">
                  Paid by {e.paidBy?.name || 'unknown'} ? split among {e.splits.length}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2>Add expense</h2>
        <form onSubmit={handleAddExpense}>
          <label>
            Description
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={200}
              placeholder="Dinner, cab, etc."
            />
          </label>
          <label>
            Amount (?)
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </label>
          <label>
            Paid by
            <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)} required>
              {group.members.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name}{m._id === user._id ? ' (you)' : ''}
                </option>
              ))}
            </select>
          </label>
          <div>
            <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 6 }}>Split among</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              {group.members.map((m) => (
                <label key={m._id} className="chip">
                  <input
                    type="checkbox"
                    checked={splitAmong.includes(m._id)}
                    onChange={() => toggleSplit(m._id)}
                  />
                  {m.name}
                </label>
              ))}
            </div>
          </div>
          {formError && <div className="error">{formError}</div>}
          <button type="submit" disabled={submitting}>
            {submitting ? 'Adding?' : 'Add expense'}
          </button>
        </form>
      </div>
    </>
  );
}
