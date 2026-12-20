import mongoose from 'mongoose';

const barcodeSchema = new mongoose.Schema(
  {
    value: { type: String, required: true, unique: true, index: true },
    format: { type: String, enum: ['CODE128', 'EAN13'], default: 'CODE128' },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    inventoryItem: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
    identifier: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductIdentifier', required: true },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    regeneratedCount: { type: Number, default: 0 },
    lastPrintedAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('Barcode', barcodeSchema);
