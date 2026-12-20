import mongoose from 'mongoose';

const labelTemplateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    type: {
      type: String,
      enum: ['compact_tag', 'standard_label', 'large_inventory'],
      default: 'standard_label',
    },
    widthMm: { type: Number, required: true },
    heightMm: { type: Number, required: true },
    fields: {
      branding: { type: Boolean, default: true },
      productName: { type: Boolean, default: true },
      sku: { type: Boolean, default: true },
      barcode: { type: Boolean, default: true },
      qrCode: { type: Boolean, default: true },
      purity: { type: Boolean, default: true },
      weight: { type: Boolean, default: true },
      sellingPrice: { type: Boolean, default: true },
      huid: { type: Boolean, default: false },
    },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('LabelTemplate', labelTemplateSchema);
