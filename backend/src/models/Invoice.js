import mongoose from 'mongoose';

const invoiceItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    inventoryItem: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
    sku: { type: String, required: true },
    name: { type: String, required: true },
    metalType: { type: String, required: true },
    purity: { type: String, required: true },
    trackingType: { type: String, enum: ['individual', 'quantity'], required: true },
    quantity: { type: Number, required: true, min: 1 },
    grossWeight: { type: Number, required: true },
    netWeight: { type: Number, required: true },
    metalRatePerGram: { type: Number, required: true },
    metalValue: { type: Number, required: true },
    makingCharges: { type: Number, required: true },
    wastageAmount: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    taxableAmount: { type: Number, required: true },
    gstPercent: { type: Number, default: 3 },
    gstAmount: { type: Number, required: true },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNo: { type: String, required: true, unique: true, index: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, default: '', trim: true },
    customerGstin: { type: String, default: '', trim: true },
    items: [invoiceItemSchema],
    subtotal: { type: Number, required: true },
    totalDiscount: { type: Number, default: 0 },
    totalGst: { type: Number, required: true },
    grandTotal: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'upi', 'bank_transfer', 'mixed'],
      default: 'cash',
    },
    paymentStatus: {
      type: String,
      enum: ['paid', 'partial', 'pending'],
      default: 'paid',
    },
    status: {
      type: String,
      enum: ['finalized', 'cancelled', 'partially_returned', 'returned'],
      default: 'finalized',
    },
    cashier: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Invoice', invoiceSchema);
