import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext.jsx';

export default function AssignmentsExpenditures() {
  const { user } = useAuth();
  const [tab, setTab] = useState('assignments');
  const [bases, setBases] = useState([]);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  const baseIdLocked = user.role === 'BASE_COMMANDER';
  const [assignForm, setAssignForm] = useState({ baseId: baseIdLocked ? String(user.baseId) : '', equipmentTypeId: '', quantity: '', assignee: '', date: '' });
  const [expendForm, setExpendForm] = useState({ baseId: baseIdLocked ? String(user.baseId) : '', equipmentTypeId: '', quantity: '', reason: '', date: '' });

  function loadLookups() {
    api.get('/assets').then((res) => {
      const b = new Map(), e = new Map();
      res.data.forEach((a) => { b.set(a.baseId, a.baseName); e.set(a.equipmentTypeId, a.equipmentName); });
      setBases([...b.entries()]);
      setEquipmentTypes([...e.entries()]);
    });
  }

  function loadRows() {
    api.get(tab === 'assignments' ? '/assignments' : '/expenditures').then((res) => setRows(res.data)).catch(() => {});
  }

  useEffect(() => { loadLookups(); }, []);
  useEffect(() => { loadRows(); }, [tab]);

  async function submitAssignment(e) {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    setLoading(true);
    try {
      await api.post('/assignments', { ...assignForm, quantity: Number(assignForm.quantity) });
      setMsg({ type: 'success', text: 'Assignment recorded.' });
      setAssignForm({ ...assignForm, equipmentTypeId: '', quantity: '', assignee: '', date: '' });
      loadRows();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Failed to create assignment.' });
    } finally { setLoading(false); }
  }

  async function submitExpenditure(e) {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    setLoading(true);
    try {
      await api.post('/expenditures', { ...expendForm, quantity: Number(expendForm.quantity) });
      setMsg({ type: 'success', text: 'Expenditure recorded.' });
      setExpendForm({ ...expendForm, equipmentTypeId: '', quantity: '', reason: '', date: '' });
      loadRows();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Failed to create expenditure.' });
    } finally { setLoading(false); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-stone-100">Assignments & Expenditures</h1>

      <div className="flex gap-2 border-b border-base-700">
        {['assignments', 'expenditures'].map((t) => (
          <button key={t} onClick={() => { setTab(t); setMsg({ type: '', text: '' }); }}
            className={`px-4 py-2 text-sm capitalize border-b-2 -mb-px ${tab === t ? 'border-signal text-signal' : 'border-transparent text-stone-500 hover:text-stone-300'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'assignments' ? (
        <form onSubmit={submitAssignment} className="bg-base-900 border border-base-700 rounded-lg p-4 grid md:grid-cols-6 gap-3 items-end">
          <Select label="Base" value={assignForm.baseId} onChange={(v) => setAssignForm({ ...assignForm, baseId: v })} options={bases} disabled={baseIdLocked} />
          <Select label="Equipment" value={assignForm.equipmentTypeId} onChange={(v) => setAssignForm({ ...assignForm, equipmentTypeId: v })} options={equipmentTypes} />
          <Field label="Personnel" value={assignForm.assignee} onChange={(v) => setAssignForm({ ...assignForm, assignee: v })} />
          <Field label="Quantity" type="number" value={assignForm.quantity} onChange={(v) => setAssignForm({ ...assignForm, quantity: v })} />
          <Field label="Date" type="date" value={assignForm.date} onChange={(v) => setAssignForm({ ...assignForm, date: v })} />
          <button disabled={loading} className="bg-olive-600 hover:bg-olive-500 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-md">
            {loading ? 'Saving...' : 'Assign Asset'}
          </button>
        </form>
      ) : (
        <form onSubmit={submitExpenditure} className="bg-base-900 border border-base-700 rounded-lg p-4 grid md:grid-cols-6 gap-3 items-end">
          <Select label="Base" value={expendForm.baseId} onChange={(v) => setExpendForm({ ...expendForm, baseId: v })} options={bases} disabled={baseIdLocked} />
          <Select label="Equipment" value={expendForm.equipmentTypeId} onChange={(v) => setExpendForm({ ...expendForm, equipmentTypeId: v })} options={equipmentTypes} />
          <Field label="Quantity" type="number" value={expendForm.quantity} onChange={(v) => setExpendForm({ ...expendForm, quantity: v })} />
          <Field label="Reason" value={expendForm.reason} onChange={(v) => setExpendForm({ ...expendForm, reason: v })} />
          <Field label="Date" type="date" value={expendForm.date} onChange={(v) => setExpendForm({ ...expendForm, date: v })} />
          <button disabled={loading} className="bg-olive-600 hover:bg-olive-500 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-md">
            {loading ? 'Saving...' : 'Record Expenditure'}
          </button>
        </form>
      )}
      {msg.text && <p className={msg.type === 'error' ? 'text-red-400 text-sm' : 'text-olive-400 text-sm'}>{msg.text}</p>}

      <div className="bg-base-900 border border-base-700 rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-stone-500 border-b border-base-700 font-mono text-xs uppercase">
              <Th>ID</Th><Th>Base</Th><Th>Equipment</Th><Th>Qty</Th>
              {tab === 'assignments' ? <Th>Personnel</Th> : <Th>Reason</Th>}
              <Th>Date</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-base-800 hover:bg-base-800/50">
                <Td>{r.id}</Td><Td>{r.base?.name}</Td><Td>{r.equipmentType?.name}</Td><Td>{r.quantity}</Td>
                <Td>{tab === 'assignments' ? r.assignee : (r.reason || '—')}</Td>
                <Td>{new Date(r.assignedAt || r.expendedAt).toLocaleDateString()}</Td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="text-center text-stone-600 py-6">No records yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Field({ label, ...props }) {
  return (
    <div>
      <label className="block text-xs uppercase tracking-wide text-stone-500 mb-1.5">{label}</label>
      <input {...props} onChange={(e) => props.onChange(e.target.value)} className="w-full bg-base-800 border border-base-700 rounded px-3 py-2 text-sm text-stone-100" />
    </div>
  );
}
function Select({ label, options, value, onChange, disabled }) {
  return (
    <div>
      <label className="block text-xs uppercase tracking-wide text-stone-500 mb-1.5">{label}</label>
      <select disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)} className="w-full bg-base-800 border border-base-700 rounded px-3 py-2 text-sm text-stone-100 disabled:opacity-60">
        <option value="">Select {label}</option>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </div>
  );
}
function Th({ children }) { return <th className="px-4 py-3">{children}</th>; }
function Td({ children }) { return <td className="px-4 py-2.5 text-stone-300">{children}</td>; }
