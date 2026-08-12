import { useEffect, useState } from 'react';
import api from '../services/api';

const ACTIONS = ['PURCHASE', 'TRANSFER', 'ASSIGNMENT', 'EXPENDITURE'];

export default function AuditLogs() {
  const [rows, setRows] = useState([]);
  const [filters, setFilters] = useState({ action: '', startDate: '', endDate: '' });

  function load() {
    const params = {};
    if (filters.action) params.action = filters.action;
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;
    api.get('/audit-logs', { params }).then((res) => setRows(res.data)).catch(() => {});
  }

  useEffect(() => { load(); }, [filters]);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-stone-100">Audit Logs</h1>

      <div className="flex flex-wrap gap-3 bg-base-900 border border-base-700 rounded-lg p-4">
        <select value={filters.action} onChange={(e) => setFilters({ ...filters, action: e.target.value })}
          className="bg-base-800 border border-base-700 rounded px-3 py-1.5 text-sm text-stone-200">
          <option value="">All Actions</option>
          {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <input type="date" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
          className="bg-base-800 border border-base-700 rounded px-3 py-1.5 text-sm text-stone-200" />
        <input type="date" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          className="bg-base-800 border border-base-700 rounded px-3 py-1.5 text-sm text-stone-200" />
      </div>

      <div className="bg-base-900 border border-base-700 rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-stone-500 border-b border-base-700 font-mono text-xs uppercase">
              <th className="px-4 py-3">User</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Details</th><th className="px-4 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-base-800 hover:bg-base-800/50">
                <td className="px-4 py-2.5 text-stone-300">{r.user?.username || 'system'}</td>
                <td className="px-4 py-2.5"><span className="px-2 py-0.5 rounded bg-signal/20 text-signal text-xs">{r.action}</span></td>
                <td className="px-4 py-2.5 text-stone-400">{r.details}</td>
                <td className="px-4 py-2.5 text-stone-500">{new Date(r.createdAt).toLocaleString()}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} className="text-center text-stone-600 py-6">No audit records match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
