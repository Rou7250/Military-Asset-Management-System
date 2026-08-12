export default function StatCard({ label, value, accent = false, onClick, hint }) {
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={`text-left bg-base-900 border rounded-lg p-4 transition-colors ${
        accent ? 'border-signal/50' : 'border-base-700'
      } ${onClick ? 'hover:border-signal cursor-pointer' : 'cursor-default'}`}
    >
      <div className="text-xs uppercase tracking-wider text-stone-500 font-mono mb-1">{label}</div>
      <div className={`text-2xl font-semibold font-mono ${accent ? 'text-signal' : 'text-stone-100'}`}>
        {value?.toLocaleString?.() ?? value}
      </div>
      {hint && <div className="text-[11px] text-stone-600 mt-1">{hint}</div>}
    </button>
  );
}
