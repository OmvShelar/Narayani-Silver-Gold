import mongoose from 'mongoose';

const returnItemSchema = new mongoose.Schema(
  {
    inventoryItem: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    sku: { type: String, required: true },
    scannedCode: { type: String, required: true },
    condition: {
      type: String,
      enum: ['good', 'minor_wear', 'damaged', 'scrap'],
      required: true,
    },
    inspectionStatus: {
      type: String,
      enum: ['pending', 'approved_restock', 'approved_scrap', 'rejected'],
      default: 'pending',
    },
    valuationAmount: { type: Number, required: true, min: 0 },
    restocked: { type: Boolean, default: false },
  },
  { _id: false }
);

const returnRecordSchema = new mongoose.Schema(
  {
    returnNo: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ['return', 'exchange'], default: 'return' },
    originalInvoice: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', required: true },
    originalInvoiceNo: { type: String, required: true },
    customerName: { type: String, required: true },
    items: [returnItemSchema],
    totalCreditAmount: { type: Number, required: true },
    refundMethod: {
      type: String,
      enum: ['credit_note', 'cash', 'bank_transfer', 'exchange_adjustment'],
      default: 'credit_note',
    },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('ReturnRecord', returnRecordSchema);
