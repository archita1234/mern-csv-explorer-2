import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import cors from 'cors';
import { parse } from 'csv-parse/sync';
import { Dataset, Row } from './models.js';

const app = express();
app.use(cors());
app.use(express.json());
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---- column type detection: number | date | cat (few distinct values) | text
function detect(head, body) {
  return head.map((name, i) => {
    const vals = body.map((r) => r[i]).filter((v) => v !== '');
    let type = 'text';
    if (vals.length) {
      if (vals.every((v) => !isNaN(Number(v)))) type = 'number';
      else if (vals.every((v) => /^\d{4}-\d{2}-\d{2}$/.test(v))) type = 'date';
      else if (new Set(vals).size <= 25) type = 'cat';
    }
    return { name, type, uniq: type === 'cat' ? [...new Set(vals)].sort() : [] };
  });
}

// ---- POST /api/upload  (multipart, field "file")
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const recs = parse(req.file.buffer, { bom: true, trim: true, skip_empty_lines: true, relax_column_count: true });
    if (recs.length < 2) return res.status(400).json({ error: 'CSV has no data rows' });
    const head = recs[0].map((h, i) => h || `Column ${i + 1}`);
    const body = recs.slice(1).map((r) => head.map((_, i) => r[i] ?? ''));
    const columns = detect(head, body);
    const ds = await Dataset.create({ name: req.file.originalname, columns, rowCount: body.length });
    const docs = body.map((r) => ({
      dataset: ds._id,
      v: r.map((x, i) => (x === '' ? null : columns[i].type === 'number' ? Number(x) : x)),
    }));
    for (let i = 0; i < docs.length; i += 5000) await Row.insertMany(docs.slice(i, i + 5000), { ordered: false });
    res.json(ds);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// ---- turn one filter {col, op, v1, v2} into a MongoDB condition
function condition(columns, f) {
  const c = columns[f.col];
  if (!c) return null;
  const k = `v.${f.col}`;
  const { op, v1: a, v2: b } = f;
  if (op === 'empty') return { [k]: null };
  if (op === 'nempty') return { [k]: { $ne: null } };
  if (c.type === 'number' || c.type === 'date') {
    const cast = c.type === 'number' ? Number : String;
    const x = cast(a), y = cast(b);
    const M = { eq: { $eq: x }, ne: { $ne: x }, gt: { $gt: x }, gte: { $gte: x }, lt: { $lt: x }, lte: { $lte: x } };
    if (op === 'btw') {
      const r = {};
      if (a !== '' && a != null) r.$gte = x;
      if (b !== '' && b != null) r.$lte = y;
      return { [k]: r };
    }
    return M[op] ? { [k]: M[op] } : null;
  }
  const M = {
    contains: { $regex: esc(a), $options: 'i' },
    ncontains: { $not: new RegExp(esc(a), 'i') },
    eq: { $regex: `^${esc(a)}$`, $options: 'i' },
    starts: { $regex: `^${esc(a)}`, $options: 'i' },
    is: { $eq: a },
    isnot: { $ne: a },
  };
  return M[op] ? { [k]: M[op] } : null;
}

// ---- GET /api/datasets/:id/rows?page&limit&mode&filters=[...]&sortCol&sortDir
app.get('/api/datasets/:id/rows', async (req, res) => {
  try {
    const ds = await Dataset.findById(req.params.id).lean();
    if (!ds) return res.status(404).json({ error: 'Dataset not found' });
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(500, Math.max(1, parseInt(req.query.limit) || 50));
    const filters = JSON.parse(req.query.filters || '[]');
    const conds = filters.map((f) => condition(ds.columns, f)).filter(Boolean);
    const q = { dataset: ds._id };
    if (conds.length) q[req.query.mode === 'any' ? '$or' : '$and'] = conds;
    const sc = parseInt(req.query.sortCol);
    const sort = sc >= 0 ? { [`v.${sc}`]: parseInt(req.query.sortDir) === -1 ? -1 : 1, _id: 1 } : { _id: 1 };
    const [rows, total] = await Promise.all([
      Row.find(q).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      Row.countDocuments(q),
    ]);
    res.json({ rows: rows.map((r) => r.v), total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/csv_explorer');
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
