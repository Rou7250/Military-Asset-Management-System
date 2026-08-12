import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext.jsx';
import StatCard from '../components/StatCard.jsx';
import NetMoveModal from '../components/NetMoveModal.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [bases, setBases] = useState([]);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  const [filters, setFilters] = useState({ baseId: '', equipmentTypeId: '', startDate: '', endDate: '' });
  const [data, setData] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {

    api.get('/assets').then((res) => {
      const b = new Map();
      const e = new Map();
      res.data.forEach((a) => {
        b.set(a.baseId, a.baseName);
        e.set(a.equipmentTypeId, a.equipmentName);
      });
      setBases([...b.entries()]);
      setEquipmentTypes([...e.entries()]);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    const params = {};
    if (filters.baseId) params.baseId = filters.baseId;
    if (filters.equipmentTypeId) params.equipmentTypeId = filters.equipmentTypeId;
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;

    api
      .get('/assets/dashboard', { params })
      .then((res) => setData(res.data))
      .catch(() => setError('Failed to load dashboard data.'))
      .finally(() => setLoading(false));
  }, [filters]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-stone-100">Inventory Dashboard</h1>
        <p className="text-sm text-stone-500">Live balances derived from transactional history.</p>
      </div>

      <div className="flex flex-wrap gap-3 bg-base-900 border border-base-700 rounded-lg p-4">
        {user.role !== 'BASE_COMMANDER' && (
          <select
            value={filters.baseId}
            onChange={(e) => setFilters({ ...filters, baseId: e.target.value })}
            className="bg-base-800 border border-base-700 rounded px-3 py-1.5 text-sm text-stone-200"
          >
            <option value="">All Bases</option>
            {bases.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        )}
        <select
          value={filters.equipmentTypeId}
          onChange={(e) => setFilters({ ...filters, equipmentTypeId: e.target.value })}
          className="bg-base-800 border border-base-700 rounded px-3 py-1.5 text-sm text-stone-200"
        >
          <option value="">All Equipment</option>
          {equipmentTypes.map(([id, name]) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </select>
        <input
          type="date"
          value={filters.startDate}
          onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
          className="bg-base-800 border border-base-700 rounded px-3 py-1.5 text-sm text-stone-200"
        />
        <input
          type="date"
          value={filters.endDate}
          onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          className="bg-base-800 border border-base-700 rounded px-3 py-1.5 text-sm text-stone-200"
        />
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}
      {loading && <p className="text-stone-500 text-sm">Loading...</p>}

      {data && !loading && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <StatCard label="Opening Balance" value={data.openingBalance} />
            <StatCard label="Net Movement" value={data.netMovement} accent onClick={() => setShowModal(true)} hint="Click for breakdown" />
            <StatCard label="Assigned" value={data.assigned} />
            <StatCard label="Expended" value={data.expended} />
            <StatCard label="Closing Balance" value={data.closingBalance} accent />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-base-900 border border-base-700 rounded-lg p-4">
              <h3 className="text-sm font-medium text-stone-300 mb-3">Inventory by Base</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.charts.byBase}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#232B20" />
                  <XAxis dataKey="baseName" tick={{ fill: '#8A8F82', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#8A8F82', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#171D16', border: '1px solid #232B20' }} />
                  <Bar dataKey="closingBalance" fill="#6E8248" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-base-900 border border-base-700 rounded-lg p-4">
              <h3 className="text-sm font-medium text-stone-300 mb-3">Inventory by Equipment</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.charts.byCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#232B20" />
                  <XAxis dataKey="equipmentName" tick={{ fill: '#8A8F82', fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} />
                  <YAxis tick={{ fill: '#8A8F82', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#171D16', border: '1px solid #232B20' }} />
                  <Bar dataKey="closingBalance" fill="#D9A441" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {showModal && <NetMoveModal data={data} onClose={() => setShowModal(false)} />}
        </>
      )}
    </div>
  );
}
