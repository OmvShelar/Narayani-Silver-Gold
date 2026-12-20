import express from 'express';
import Product from '../models/Product.js';
import { calculateJewelleryPricing } from '../utils/pricing.js';

const router = express.Router();

// GET /api/public/catalog
// Public brand showcase only: does NOT query InventoryItem or expose stock counts, SKUs, or purchase data.
router.get('/catalog', async (req, res) => {
  try {
    const { metalType, category, search } = req.query;
    const filter = { isActive: true };
    if (metalType && metalType !== 'All') filter.metalType = metalType;
    if (category && category !== 'All') filter.category = category;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { purity: { $regex: search, $options: 'i' } },
      ];
    }

    const products = await Product.find(filter)
      .select(
        'name category metalType purity defaultGrossWeight defaultNetWeight defaultStoneWeight metalRatePerGram makingChargesType makingChargesValue wastagePercent gstPercent images description'
      )
      .sort({ createdAt: -1 })
      .lean();

    const catalog = products.map((p) => {
      const pricing = calculateJewelleryPricing({
        netWeight: p.defaultNetWeight,
        metalRatePerGram: p.metalRatePerGram,
        makingChargesType: p.makingChargesType,
        makingChargesValue: p.makingChargesValue,
        wastagePercent: p.wastagePercent,
        gstPercent: p.gstPercent,
      });

      return {
        id: p._id,
        name: p.name,
        category: p.category,
        metalType: p.metalType,
        purity: p.purity,
        grossWeight: p.defaultGrossWeight,
        netWeight: p.defaultNetWeight,
        stoneWeight: p.defaultStoneWeight,
        sellingPrice: pricing.unitSellingPrice,
        gstPercent: p.gstPercent,
        images: p.images || [],
        description: p.description,
      };
    });

    const ratesMap = {};
    for (const p of products) {
      const key = `${p.metalType} ${p.purity}`;
      if (!ratesMap[key]) {
        ratesMap[key] = p.metalRatePerGram;
      }
    }

    res.json({
      catalog,
      rates: Object.entries(ratesMap).map(([label, ratePerGram]) => ({ label, ratePerGram })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
