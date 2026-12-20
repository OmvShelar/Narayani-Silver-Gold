import express from 'express';
import Product from '../models/Product.js';
import InventoryItem from '../models/InventoryItem.js';
import { calculateJewelleryPricing } from '../utils/pricing.js';

const router = express.Router();

// GET /api/public/catalog
// Public storefront catalog: NEVER exposes purchaseCost, supplierName, internalRef, or qrToken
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
        'productId baseSku name category metalType purity trackingType defaultGrossWeight defaultNetWeight defaultStoneWeight metalRatePerGram makingChargesType makingChargesValue wastagePercent gstPercent images description'
      )
      .sort({ createdAt: -1 })
      .lean();

    const availableItems = await InventoryItem.find({
      product: { $in: products.map((p) => p._id) },
      status: 'available',
    })
      .select('product availableQuantity sellingPrice huid')
      .lean();

    const catalog = products.map((p) => {
      const matching = availableItems.filter((i) => String(i.product) === String(p._id));
      const availableQuantity = matching.reduce((acc, i) => acc + (i.availableQuantity || 0), 0);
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
        productId: p.productId,
        sku: p.baseSku,
        name: p.name,
        category: p.category,
        metalType: p.metalType,
        purity: p.purity,
        grossWeight: p.defaultGrossWeight,
        netWeight: p.defaultNetWeight,
        stoneWeight: p.defaultStoneWeight,
        metalRatePerGram: p.metalRatePerGram,
        makingCharges: pricing.makingCharges,
        sellingPrice: matching[0]?.sellingPrice ?? pricing.unitSellingPrice,
        gstPercent: p.gstPercent,
        availableQuantity,
        inStock: availableQuantity > 0,
        hasHuid: matching.some((m) => !!m.huid),
        images: p.images || [],
        description: p.description,
      };
    });

    // Derive live metal rates summary from active products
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
