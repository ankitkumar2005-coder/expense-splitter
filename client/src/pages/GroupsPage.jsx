import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api.js';

export default function GroupsPage() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [emails, setEmails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listGroups();
      setGroups(data.groups);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load groups');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const memberEmails = emails.split(',').map((s) => s.trim()).filter(Boolean);
      await api.createGroup(name, [], memberEmails);
      setName('');
      setEmails('');
      await load();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to create group');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="card">
        <h1>Your groups</h1>
        {loading && <p className="muted">Loading?</p>}
        {error && <div className="error">{error}</div>}
        {!loading && !error && groups.length === 0 && (
          <p className="muted">No groups yet. Create one below.</p>
        )}
        {!loading && groups.length > 0 && (
          <ul className="list">
            {groups.map((g) => (
              <li key={g._id}>
                <Link to={`/groups/${g._id}`} className="list-item">
                  <span className="list-title">{g.name}</span>
                  <span className="muted">
                    {g.members.length} member{g.members.length === 1 ? '' : 's'}
                    {g.owner ? ` ? owner ${g.owner.name}` : ''}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card">
        <h2>New group</h2>
        <form onSubmit={handleCreate}>
          <label>
            Group name
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
          </label>
          <label>
            Member emails (comma-separated, optional)
            <input
              value={emails}
              onChange={(e) => setEmails(e.target.value)}
              placeholder="bob@example.com, carol@example.com"
            />
          </label>
          {formError && <div className="error">{formError}</div>}
          <button type="submit" disabled={submitting}>
            {submitting ? 'Creating?' : 'Create group'}
          </button>
        </form>
      </div>
    </>
  );
}
