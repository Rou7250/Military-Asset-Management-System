import { X } from 'lucide-react';

export default function NetMoveModal({ data, onClose }) {
  if (!data) return null;
  const { purchases, transfersIn, transfersOut, netMovement } = data;

  const Row = ({ label, value, sign }) => (
    <div className="flex justify-between py-2 border-b border-base-700 last:border-0">
      <span className="text-stone-400 text-sm">{label}</span>
      <span className={`font-mono text-sm ${sign === '-' ? 'text-red-400' : 'text-olive-400'}`}>
        {sign}
        {value.toLocaleString()}
      </span>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-base-900 border border-base-700 rounded-lg w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-stone-100">Net Movement Breakdown</h3>
          <button onClick={onClose} className="text-stone-500 hover:text-stone-200">
            <X size={20} />
          </button>
        </div>
        <Row label="Purchases" value={purchases} sign="+" />
        <Row label="Transfers In" value={transfersIn} sign="+" />
        <Row label="Transfers Out" value={transfersOut} sign="-" />
        <div className="flex justify-between pt-3 mt-2 border-t border-signal/40">
          <span className="text-stone-200 font-medium text-sm">Total Net</span>
          <span className="font-mono text-signal font-semibold">
            {netMovement >= 0 ? '+' : ''}
            {netMovement.toLocaleString()}
          </span>
        </div>
        <button
          onClick={onClose}
          className="mt-5 w-full bg-olive-600 hover:bg-olive-500 text-white text-sm font-medium py-2 rounded-md transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}
