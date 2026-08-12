import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext.jsx';

export default function Transfers() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [bases, setBases] = useState([]);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [form, setForm] = useState({ sourceBaseId: '', destinationBaseId: '', equipmentTypeId: '', quantity: '' });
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
  function loadTransfers() {
    api.get('/transfers').then((res) => setRows(res.data)).catch(() => {});
  }

  useEffect(() => {
    loadLookups();
    loadTransfers();
    if (user.role === 'BASE_COMMANDER') setForm((f) => ({ ...f, sourceBaseId: String(user.baseId) }));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    if (!form.sourceBaseId || !form.destinationBaseId || !form.equipmentTypeId || !form.quantity) {
      setMsg({ type: 'error', text: 'All fields are required.' });
      return;
    }
    if (form.sourceBaseId === form.destinationBaseId) {
      setMsg({ type: 'error', text: 'Source and destination base must differ.' });
      return;
    }
    setLoading(true);
    try {
      await api.post('/transfers', { ...form, quantity: Number(form.quantity) });
      setMsg({ type: 'success', text: 'Transfer completed.' });
      setForm({ ...form, destinationBaseId: '', equipmentTypeId: '', quantity: '' });
      loadTransfers();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Transfer failed.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-stone-100">Transfers</h1>

      <form onSubmit={handleSubmit} className="bg-base-900 border border-base-700 rounded-lg p-4 grid md:grid-cols-5 gap-3 items-end">
        <Select label="Source Base" value={form.sourceBaseId} onChange={(v) => setForm({ ...form, sourceBaseId: v })} options={bases} disabled={user.role === 'BASE_COMMANDER'} />
        <Select label="Destination Base" value={form.destinationBaseId} onChange={(v) => setForm({ ...form, destinationBaseId: v })} options={bases} />
        <Select label="Equipment" value={form.equipmentTypeId} onChange={(v) => setForm({ ...form, equipmentTypeId: v })} options={equipmentTypes} />
        <Field label="Quantity" type="number" value={form.quantity} onChange={(v) => setForm({ ...form, quantity: v })} />
        <button disabled={loading} className="bg-olive-600 hover:bg-olive-500 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-md">
          {loading ? 'Processing...' : 'Initiate Transfer'}
        </button>
      </form>
      {msg.text && <p className={msg.type === 'error' ? 'text-red-400 text-sm' : 'text-olive-400 text-sm'}>{msg.text}</p>}

      <div className="bg-base-900 border border-base-700 rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-stone-500 border-b border-base-700 font-mono text-xs uppercase">
              <Th>ID</Th><Th>Source</Th><Th>Destination</Th><Th>Equipment</Th><Th>Qty</Th><Th>Status</Th><Th>Initiated By</Th><Th>Timestamp</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-base-800 hover:bg-base-800/50">
                <Td>{r.id}</Td><Td>{r.sourceBase?.name}</Td><Td>{r.destinationBase?.name}</Td>
                <Td>{r.equipmentType?.name}</Td><Td>{r.quantity}</Td>
                <Td><span className="px-2 py-0.5 rounded bg-olive-600/20 text-olive-400 text-xs">{r.status}</span></Td>
                <Td>{r.initiatedBy?.username}</Td><Td>{new Date(r.createdAt).toLocaleString()}</Td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={8} className="text-center text-stone-600 py-6">No transfers recorded yet.</td></tr>}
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
