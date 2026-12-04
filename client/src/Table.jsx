export default function Table({ columns, rows, sort, setSort, offset }) {
  const click = (i) => setSort(sort.col === i ? { col: i, dir: -sort.dir } : { col: i, dir: 1 });
  return (
    <div className="wrap">
      <table>
        <thead>
          <tr>
            <th className="i">#</th>
            {columns.map((c, i) => (
              <th key={i} onClick={() => click(i)}>
                {c.name} <span className="mu">{sort.col === i ? (sort.dir > 0 ? '▲' : '▼') : ''}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td className="empty" colSpan={columns.length + 1}>No rows match the current filters.</td></tr>}
          {rows.map((r, j) => (
            <tr key={j}>
              <td className="i">{offset + j + 1}</td>
              {r.map((v, i) => <td key={i} className={columns[i].type === 'number' ? 'n' : ''}>{v ?? ''}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
