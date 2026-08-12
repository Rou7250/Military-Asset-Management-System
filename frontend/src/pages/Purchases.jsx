import { useEffect, useState } from 'react';
import api from '../services/api';

export default function Purchases() {
  const [rows, setRows] = useState([]);
  const [bases, setBases] = useState([]);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [form, setForm] = useState({ baseId: '', equipmentTypeId: '', quantity: '', date: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  function loadLookups() {
    api.get('/assets').then((res) => {
      const b = new Map(), e = new Map();
      res.data.forEach((a) => { b.set(a.baseId, a.baseName); e.set(a.equipmentTypeId, a.equipmentName); });
      setBases([...b.entries()]);
      setEquipmentTypes([...e.entries()]);
    });
  }

  function loadPurchases() {
    api.get('/purchases').then((res) => setRows(res.data)).catch(() => {});
  }

  useEffect(() => { loadLookups(); loadPurchases(); }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    if (!form.baseId || !form.equipmentTypeId || !form.quantity) {
      setMsg({ type: 'error', text: 'All fields except date are required.' });
      return;
    }
    setLoading(true);
    try {
      await api.post('/purchases', { ...form, quantity: Number(form.quantity) });
      setMsg({ type: 'success', text: 'Purchase recorded.' });
      setForm({ baseId: '', equipmentTypeId: '', quantity: '', date: '' });
      loadPurchases();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Failed to create purchase.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-stone-100">Purchases</h1>

      <form onSubmit={handleSubmit} className="bg-base-900 border border-base-700 rounded-lg p-4 grid md:grid-cols-5 gap-3 items-end">
        <Select label="Base" value={form.baseId} onChange={(v) => setForm({ ...form, baseId: v })} options={bases} />
        <Select label="Equipment" value={form.equipmentTypeId} onChange={(v) => setForm({ ...form, equipmentTypeId: v })} options={equipmentTypes} />
        <Field label="Quantity" type="number" value={form.quantity} onChange={(v) => setForm({ ...form, quantity: v })} />
        <Field label="Date" type="date" value={form.date} onChange={(v) => setForm({ ...form, date: v })} />
        <button disabled={loading} className="bg-olive-600 hover:bg-olive-500 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-md">
          {loading ? 'Saving...' : 'Record Purchase'}
        </button>
      </form>
      {msg.text && <p className={msg.type === 'error' ? 'text-red-400 text-sm' : 'text-olive-400 text-sm'}>{msg.text}</p>}

      <div className="bg-base-900 border border-base-700 rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-stone-500 border-b border-base-700 font-mono text-xs uppercase">
              <Th>ID</Th><Th>Base</Th><Th>Equipment</Th><Th>Qty</Th><Th>Date</Th><Th>Created By</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-base-800 hover:bg-base-800/50">
                <Td>{r.id}</Td><Td>{r.base?.name}</Td><Td>{r.equipmentType?.name}</Td><Td>{r.quantity}</Td>
                <Td>{new Date(r.createdAt).toLocaleDateString()}</Td><Td>{r.purchasedBy?.username || '—'}</Td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="text-center text-stone-600 py-6">No purchases recorded yet.</td></tr>}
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

function Select({ label, options, value, onChange }) {
  return (
    <div>
      <label className="block text-xs uppercase tracking-wide text-stone-500 mb-1.5">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full bg-base-800 border border-base-700 rounded px-3 py-2 text-sm text-stone-100">
        <option value="">Select {label}</option>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </div>
  );
}

function Th({ children }) { return <th className="px-4 py-3">{children}</th>; }
function Td({ children }) { return <td className="px-4 py-2.5 text-stone-300">{children}</td>; }
