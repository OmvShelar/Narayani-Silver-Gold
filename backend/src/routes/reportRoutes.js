import express from 'express';
import Product from '../models/Product.js';
import InventoryItem from '../models/InventoryItem.js';
import Invoice from '../models/Invoice.js';
import ScanLog from '../models/ScanLog.js';
import ReturnRecord from '../models/ReturnRecord.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/summary', authenticate, async (req, res) => {
  try {
    const [
      totalProducts,
      availableItems,
      soldItems,
      pendingReturns,
      recentInvoices,
      recentScans,
    ] = await Promise.all([
      Product.countDocuments({ isActive: true }),
      InventoryItem.find({ status: 'available' }).populate('product', 'metalType'),
      InventoryItem.countDocuments({ status: 'sold' }),
      ReturnRecord.countDocuments({ 'items.inspectionStatus': 'pending' }),
      Invoice.find().sort({ createdAt: -1 }).limit(10),
      ScanLog.find().sort({ createdAt: -1 }).limit(10).populate('scannedBy', 'name'),
    ]);

    const totalAvailableUnits = availableItems.reduce((acc, i) => acc + (i.availableQuantity || 0), 0);
    const totalInventoryValue = availableItems.reduce(
      (acc, i) => acc + (i.sellingPrice || 0) * (i.availableQuantity || 0),
      0
    );
    const goldWeightGrams = availableItems
      .filter((i) => i.product?.metalType === 'Gold')
      .reduce((acc, i) => acc + (i.netWeight || 0) * (i.availableQuantity || 0), 0);
    const silverWeightGrams = availableItems
      .filter((i) => i.product?.metalType === 'Silver')
      .reduce((acc, i) => acc + (i.netWeight || 0) * (i.availableQuantity || 0), 0);

    const totalSalesRevenue = recentInvoices.reduce((acc, inv) => acc + (inv.grandTotal || 0), 0);

    res.json({
      stats: {
        totalProducts,
        totalAvailableUnits,
        soldItems,
        pendingReturns,
        totalInventoryValue: Math.round(totalInventoryValue),
        goldWeightGrams: Number(goldWeightGrams.toFixed(3)),
        silverWeightGrams: Number(silverWeightGrams.toFixed(3)),
        totalSalesRevenue: Math.round(totalSalesRevenue),
      },
      recentInvoices,
      recentScans,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
