import { useEffect, useRef, useState } from 'react';
import Filters, { isActive } from './Filters.jsx';
import Table from './Table.jsx';

export default function App() {
  const [ds, setDs] = useState(null);
  const [filters, setFilters] = useState([]);
  const [mode, setMode] = useState('all');
  const [sort, setSort] = useState({ col: -1, dir: 1 });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [data, setData] = useState({ rows: [], total: 0, pages: 1 });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const fileRef = useRef();

  async function upload(file) {
    if (!file) return;
    setErr(''); setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Upload failed');
      setDs(json); setFilters([]); setSort({ col: -1, dir: 1 }); setPage(1);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }

  // refetch (debounced) whenever filters / sort / paging change
  useEffect(() => {
    if (!ds) return;
    const t = setTimeout(async () => {
      const p = new URLSearchParams({
        page, limit, mode, sortCol: sort.col, sortDir: sort.dir,
        filters: JSON.stringify(filters.filter(isActive)),
      });
      try {
        const res = await fetch(`/api/datasets/${ds._id}/rows?${p}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error);
        setData(json);
      } catch (e) { setErr(e.message); }
    }, 300);
    return () => clearTimeout(t);
  }, [ds, filters, mode, sort, page, limit]);

  const changeFilters = (f) => { setFilters(f); setPage(1); };
  const changeMode = (m) => { setMode(m); setPage(1); };

  return (
    <main>
      <h1>CSV Explorer</h1>
      <p className="sub">MERN app — upload a CSV, store it in MongoDB, and filter it with multiple dynamic filters.</p>

      <div
        className={'card drop' + (over ? ' over' : '')}
        onClick={() => fileRef.current.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files[0]); }}
      >
        <b>{busy ? 'Uploading…' : 'Click to choose a CSV file'}</b> {!busy && 'or drag & drop it here'}
        <small>{ds ? `${ds.name} — ${ds.rowCount.toLocaleString()} rows, ${ds.columns.length} columns` : 'Max 25 MB'}</small>
        <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => { upload(e.target.files[0]); e.target.value = ''; }} />
      </div>
      {err && <div className="card err">{err}</div>}

      {ds && (
        <>
          <Filters columns={ds.columns} filters={filters} setFilters={changeFilters} mode={mode} setMode={changeMode} />
          <div className="card">
            <div className="bar">
              <h2>Showing {data.total.toLocaleString()} of {ds.rowCount.toLocaleString()} rows</h2>
            </div>
            <Table columns={ds.columns} rows={data.rows} sort={sort} setSort={(s) => { setSort(s); setPage(1); }} offset={(page - 1) * limit} />
            <div className="pg">
              <div className="grp">
                <span className="mu">Rows per page</span>
                <select value={limit} onChange={(e) => { setLimit(+e.target.value); setPage(1); }}>
                  {[25, 50, 100, 250].map((n) => <option key={n}>{n}</option>)}
                </select>
              </div>
              <div className="grp">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)}>‹ Prev</button>
                <span className="mu">Page {page} / {data.pages}</span>
                <button disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next ›</button>
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
