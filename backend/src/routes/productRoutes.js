import express from 'express';
import Product from '../models/Product.js';
import InventoryItem from '../models/InventoryItem.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import {
  generateProductId,
  generateBaseSku,
  generatePieceSku,
  generateInternalRef,
  generateDocNumber,
} from '../utils/idGenerator.js';
import { calculateJewelleryPricing } from '../utils/pricing.js';
import { createIdentifiersForItem } from '../services/identifierService.js';

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const { search, metalType, category } = req.query;
    const filter = { isActive: true };
    if (metalType) filter.metalType = metalType;
    if (category) filter.category = category;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { baseSku: { $regex: search, $options: 'i' } },
        { productId: { $regex: search, $options: 'i' } },
      ];
    }

    const products = await Product.find(filter).sort({ createdAt: -1 }).lean();

    // Attach stock counts per product
    const items = await InventoryItem.find({
      product: { $in: products.map((p) => p._id) },
    }).lean();

    const enriched = products.map((p) => {
      const prodItems = items.filter((i) => String(i.product) === String(p._id));
      const availableQty = prodItems
        .filter((i) => i.status === 'available')
        .reduce((acc, i) => acc + (i.availableQuantity || 0), 0);
      const totalQty = prodItems.reduce((acc, i) => acc + (i.quantity || 0), 0);
      return {
        ...p,
        availableQuantity: availableQty,
        totalQuantity: totalQty,
        pieceCount: prodItems.length,
      };
    });

    res.json({ products: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', authenticate, requirePermission('manageInventory'), async (req, res) => {
  try {
    const {
      name,
      category,
      metalType,
      purity,
      trackingType = 'individual',
      defaultGrossWeight,
      defaultNetWeight,
      defaultStoneWeight = 0,
      metalRatePerGram,
      makingChargesType = 'per_gram',
      makingChargesValue = 0,
      wastagePercent = 0,
      gstPercent = 3,
      images = [],
      description = '',
      initialQuantity = 1,
      purchaseCost = 0,
      supplierName = '',
      purchaseInvoiceNo = '',
      location = 'Main Vault - Tray A',
      huid = '',
      barcodeFormat = 'CODE128',
    } = req.body;

    if (!name || !category || !metalType || !purity) {
      return res.status(400).json({ error: 'Name, category, metalType, and purity are required' });
    }

    const count = await Product.countDocuments();
    const seq = count + 1;
    const productId = generateProductId(seq);
    const baseSku = generateBaseSku(metalType, category, seq);

    const product = await Product.create({
      productId,
      baseSku,
      name,
      category,
      metalType,
      purity,
      trackingType,
      defaultGrossWeight: Number(defaultGrossWeight),
      defaultNetWeight: Number(defaultNetWeight),
      defaultStoneWeight: Number(defaultStoneWeight),
      metalRatePerGram: Number(metalRatePerGram),
      makingChargesType,
      makingChargesValue: Number(makingChargesValue),
      wastagePercent: Number(wastagePercent),
      gstPercent: Number(gstPercent),
      images,
      description,
    });

    const pricing = calculateJewelleryPricing({
      netWeight: product.defaultNetWeight,
      metalRatePerGram: product.metalRatePerGram,
      makingChargesType: product.makingChargesType,
      makingChargesValue: product.makingChargesValue,
      wastagePercent: product.wastagePercent,
      gstPercent: product.gstPercent,
    });

    const createdItems = [];
    const qty = Math.max(1, Number(initialQuantity) || 1);

    if (trackingType === 'individual') {
      for (let i = 1; i <= qty; i++) {
        const pieceSku = generatePieceSku(baseSku, i);
        const internalRef = generateInternalRef();
        const item = await InventoryItem.create({
          internalRef,
          pieceSku,
          product: product._id,
          trackingType: 'individual',
          grossWeight: product.defaultGrossWeight,
          netWeight: product.defaultNetWeight,
          stoneWeight: product.defaultStoneWeight,
          purity: product.purity,
          metalRatePerGram: product.metalRatePerGram,
          makingCharges: pricing.makingCharges,
          wastagePercent: product.wastagePercent,
          wastageAmount: pricing.wastageAmount,
          sellingPrice: pricing.unitSellingPrice,
          purchaseCost: Number(purchaseCost) || 0,
          supplierName,
          purchaseInvoiceNo,
          purchaseDate: new Date(),
          huid: qty === 1 ? huid : huid ? `${huid}-${i}` : '',
          location,
          status: 'available',
          quantity: 1,
          availableQuantity: 1,
        });

        const identifier = await createIdentifiersForItem({
          product,
          inventoryItem: item,
          barcodeFormat,
          userId: req.user._id,
        });

        await InventoryTransaction.create({
          transactionNo: generateDocNumber('TXN'),
          type: 'stock_in',
          reason: 'New product creation',
          product: product._id,
          inventoryItem: item._id,
          quantityDelta: 1,
          weightDelta: item.netWeight,
          unitCost: Number(purchaseCost) || 0,
          totalAmount: Number(purchaseCost) || 0,
          supplierName,
          performedBy: req.user._id,
        });

        createdItems.push({ item, identifier });
      }
    } else {
      const pieceSku = `${baseSku}-LOT1`;
      const internalRef = generateInternalRef();
      const item = await InventoryItem.create({
        internalRef,
        pieceSku,
        product: product._id,
        trackingType: 'quantity',
        grossWeight: product.defaultGrossWeight,
        netWeight: product.defaultNetWeight,
        stoneWeight: product.defaultStoneWeight,
        purity: product.purity,
        metalRatePerGram: product.metalRatePerGram,
        makingCharges: pricing.makingCharges,
        wastagePercent: product.wastagePercent,
        wastageAmount: pricing.wastageAmount,
        sellingPrice: pricing.unitSellingPrice,
        purchaseCost: Number(purchaseCost) || 0,
        supplierName,
        purchaseInvoiceNo,
        purchaseDate: new Date(),
        huid,
        location,
        status: 'available',
        quantity: qty,
        availableQuantity: qty,
      });

      const identifier = await createIdentifiersForItem({
        product,
        inventoryItem: item,
        barcodeFormat,
        userId: req.user._id,
      });

      await InventoryTransaction.create({
        transactionNo: generateDocNumber('TXN'),
        type: 'stock_in',
        reason: 'New quantity-tracked product creation',
        product: product._id,
        inventoryItem: item._id,
        quantityDelta: qty,
        weightDelta: item.netWeight * qty,
        unitCost: Number(purchaseCost) || 0,
        totalAmount: (Number(purchaseCost) || 0) * qty,
        supplierName,
        performedBy: req.user._id,
      });

      createdItems.push({ item, identifier });
    }

    res.status(201).json({ product, items: createdItems });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
