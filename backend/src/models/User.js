import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['admin', 'manager', 'cashier', 'inventory_staff'],
      default: 'cashier',
    },
    permissions: {
      viewPurchaseCost: { type: Boolean, default: false },
      manageInventory: { type: Boolean, default: true },
      approveReturns: { type: Boolean, default: false },
      regenerateLabels: { type: Boolean, default: true },
      processBilling: { type: Boolean, default: true },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

userSchema.statics.hashPassword = async function (plainPassword) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plainPassword, salt);
};

export default mongoose.model('User', userSchema);
