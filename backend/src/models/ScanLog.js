import mongoose from 'mongoose';

const scanLogSchema = new mongoose.Schema(
  {
    scannedCode: { type: String, required: true, index: true },
    codeType: {
      type: String,
      enum: ['barcode', 'qr', 'sku', 'manual', 'unknown'],
      default: 'unknown',
    },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    inventoryItem: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem' },
    scannedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    deviceInfo: { type: String, default: 'Web Browser' },
    sessionId: { type: String, default: '' },
    operationType: {
      type: String,
      enum: ['lookup', 'billing', 'stock_in', 'stock_out', 'return', 'label_print'],
      default: 'lookup',
    },
    relatedTransactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryTransaction' },
    relatedInvoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice' },
    result: {
      type: String,
      enum: ['success', 'not_found', 'already_sold', 'unavailable', 'unauthorized', 'error'],
      required: true,
    },
    message: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('ScanLog', scanLogSchema);
