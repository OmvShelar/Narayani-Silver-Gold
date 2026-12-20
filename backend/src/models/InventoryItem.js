import mongoose from 'mongoose';

const inventoryItemSchema = new mongoose.Schema(
  {
    internalRef: { type: String, required: true, unique: true, index: true },
    pieceSku: { type: String, required: true, unique: true, index: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    trackingType: {
      type: String,
      enum: ['individual', 'quantity'],
      required: true,
    },
    grossWeight: { type: Number, required: true, min: 0 },
    netWeight: { type: Number, required: true, min: 0 },
    stoneWeight: { type: Number, default: 0, min: 0 },
    purity: { type: String, required: true },
    metalRatePerGram: { type: Number, required: true, min: 0 },
    makingCharges: { type: Number, default: 0, min: 0 },
    wastagePercent: { type: Number, default: 0, min: 0 },
    wastageAmount: { type: Number, default: 0, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    // Sensitive purchase fields: only returned to authorized roles
    purchaseCost: { type: Number, default: 0, min: 0 },
    supplierName: { type: String, default: '' },
    purchaseInvoiceNo: { type: String, default: '' },
    purchaseDate: { type: Date },
    huid: { type: String, default: '', trim: true },
    location: { type: String, default: 'Main Vault - Tray A' },
    status: {
      type: String,
      enum: ['available', 'sold', 'reserved', 'returned_pending_inspection', 'damaged', 'transferred'],
      default: 'available',
      index: true,
    },
    quantity: { type: Number, default: 1, min: 0 },
    availableQuantity: { type: Number, default: 1, min: 0 },
    soldAt: { type: Date },
    soldInvoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice' },
  },
  { timestamps: true }
);

export default mongoose.model('InventoryItem', inventoryItemSchema);
