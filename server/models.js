import mongoose from 'mongoose';
const { Schema } = mongoose;

// NOTE: a field literally named "type" must be declared as { type: String } inside
// its own sub-schema, otherwise Mongoose reads it as the schema's type keyword.
const ColumnSchema = new Schema(
  { name: String, type: { type: String }, uniq: [String] },
  { _id: false }
);

const Dataset = mongoose.model('Dataset', new Schema({
  name: String,
  rowCount: Number,
  columns: [ColumnSchema],
}, { timestamps: true }));

// each row keeps its values in an array "v" (same order as columns) so that
// odd column names (dots, $, spaces) never break MongoDB queries
const Row = mongoose.model('Row', new Schema({
  dataset: { type: Schema.Types.ObjectId, ref: 'Dataset', index: true },
  v: { type: [Schema.Types.Mixed] },
}));

export { Dataset, Row };