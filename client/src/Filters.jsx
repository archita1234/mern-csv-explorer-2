export const OPS = {
  text: [['contains', 'contains'], ['ncontains', 'does not contain'], ['eq', 'equals'], ['starts', 'starts with'], ['empty', 'is empty'], ['nempty', 'is not empty']],
  cat: [['is', 'is'], ['isnot', 'is not'], ['empty', 'is empty'], ['nempty', 'is not empty']],
  number: [['eq', '='], ['ne', '≠'], ['gt', '>'], ['gte', '≥'], ['lt', '<'], ['lte', '≤'], ['btw', 'between'], ['empty', 'is empty'], ['nempty', 'is not empty']],
  date: [['eq', 'on'], ['lt', 'before'], ['gt', 'after'], ['btw', 'between'], ['empty', 'is empty'], ['nempty', 'is not empty']],
};

export const isActive = (f) =>
  f.op === 'empty' || f.op === 'nempty' || (f.op === 'btw' ? f.v1 !== '' || f.v2 !== '' : f.v1 !== '');

export default function Filters({ columns, filters, setFilters, mode, setMode }) {
  const update = (id, patch) => setFilters(filters.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const add = () =>
    setFilters([...filters, { id: Date.now() + Math.random(), col: 0, op: OPS[columns[0].type][0][0], v1: '', v2: '' }]);
  const remove = (id) => setFilters(filters.filter((f) => f.id !== id));

  const valueInputs = (f) => {
    const c = columns[f.col];
    if (f.op === 'empty' || f.op === 'nempty') return null;
    if (c.type === 'cat')
      return (
        <select value={f.v1} onChange={(e) => update(f.id, { v1: e.target.value })}>
          <option value="">Select value…</option>
          {c.uniq.map((u) => <option key={u}>{u}</option>)}
        </select>
      );
    const t = c.type === 'number' ? 'number' : c.type === 'date' ? 'date' : 'text';
    const inp = (k, ph) => <input type={t} step="any" placeholder={ph} value={f[k]} onChange={(e) => update(f.id, { [k]: e.target.value })} />;
    return f.op === 'btw' ? <>{inp('v1', 'From')}{inp('v2', 'To')}</> : inp('v1', 'Value');
  };

  return (
    <div className="card">
      <div className="bar">
        <h2>Filters</h2>
        <div className="grp">
          <span className="mu">Match</span>
          <div className="seg">
            <button className={mode === 'all' ? 'on' : ''} onClick={() => setMode('all')}>All</button>
            <button className={mode === 'any' ? 'on' : ''} onClick={() => setMode('any')}>Any</button>
          </div>
          <button className="p" onClick={add}>+ Add filter</button>
          <button onClick={() => setFilters([])}>Clear all</button>
        </div>
      </div>
      {filters.length === 0 && <div className="mu">No filters yet — click “Add filter”.</div>}
      {filters.map((f) => (
        <div className="frow" key={f.id}>
          <select value={f.col} onChange={(e) => { const col = +e.target.value; update(f.id, { col, op: OPS[columns[col].type][0][0], v1: '', v2: '' }); }}>
            {columns.map((c, i) => <option key={i} value={i}>{c.name}</option>)}
          </select>
          <select value={f.op} onChange={(e) => update(f.id, { op: e.target.value, v1: '', v2: '' })}>
            {OPS[columns[f.col].type].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          {valueInputs(f)}
          <button className="x" onClick={() => remove(f.id)} title="Remove filter">✕</button>
        </div>
      ))}
    </div>
  );
}
