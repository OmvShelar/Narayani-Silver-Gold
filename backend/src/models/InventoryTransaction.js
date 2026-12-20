import mongoose from 'mongoose';

const inventoryTransactionSchema = new mongoose.Schema(
  {
    transactionNo: { type: String, required: true, unique: true, index: true },
    type: {
      type: String,
      enum: [
        'stock_in',
        'sale',
        'supplier_return',
        'branch_transfer',
        'damaged',
        'adjustment',
        'customer_return',
        'exchange',
      ],
      required: true,
      index: true,
    },
    reason: { type: String, required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    inventoryItem: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
    quantityDelta: { type: Number, required: true },
    weightDelta: { type: Number, default: 0 },
    unitCost: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    referenceInvoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice' },
    referenceInvoiceNo: { type: String, default: '' },
    supplierName: { type: String, default: '' },
    branchTo: { type: String, default: '' },
    notes: { type: String, default: '' },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export default mongoose.model('InventoryTransaction', inventoryTransactionSchema);
