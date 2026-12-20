import mongoose from 'mongoose';

const qrCodeSchema = new mongoose.Schema(
  {
    token: { type: String, required: true, unique: true, index: true },
    signature: { type: String, required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    inventoryItem: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
    identifier: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductIdentifier', required: true },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    lastScannedAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('QRCode', qrCodeSchema);
