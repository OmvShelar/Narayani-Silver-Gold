import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true, unique: true, index: true },
    baseSku: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ['Ring', 'Chain', 'Necklace', 'Bangle', 'Bracelet', 'Earring', 'Pendant', 'Coin', 'Anklet', 'Other'],
    },
    metalType: {
      type: String,
      required: true,
      enum: ['Gold', 'Silver', 'Platinum', 'Diamond'],
    },
    purity: { type: String, required: true, trim: true }, // e.g., 22K, 24K, 18K, 925, 999
    trackingType: {
      type: String,
      enum: ['individual', 'quantity'],
      default: 'individual',
    },
    defaultGrossWeight: { type: Number, required: true, min: 0 },
    defaultNetWeight: { type: Number, required: true, min: 0 },
    defaultStoneWeight: { type: Number, default: 0, min: 0 },
    metalRatePerGram: { type: Number, required: true, min: 0 },
    makingChargesType: {
      type: String,
      enum: ['per_gram', 'flat', 'percent'],
      default: 'per_gram',
    },
    makingChargesValue: { type: Number, default: 0, min: 0 },
    wastagePercent: { type: Number, default: 0, min: 0 },
    gstPercent: { type: Number, default: 3, min: 0 },
    images: [{ type: String }],
    description: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);
