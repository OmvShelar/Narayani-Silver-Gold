import mongoose from 'mongoose';

const productIdentifierSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    inventoryItem: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true, unique: true },
    sku: { type: String, required: true, unique: true, index: true },
    internalRef: { type: String, required: true, unique: true, index: true },
    barcodeValue: { type: String, required: true, unique: true, index: true },
    barcodeFormat: { type: String, enum: ['CODE128', 'EAN13'], default: 'CODE128' },
    qrToken: { type: String, required: true, unique: true, index: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('ProductIdentifier', productIdentifierSchema);
