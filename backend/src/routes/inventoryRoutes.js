import express from 'express';
import InventoryItem from '../models/InventoryItem.js';
import Product from '../models/Product.js';
import ProductIdentifier from '../models/ProductIdentifier.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import ScanLog from '../models/ScanLog.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import {
  generatePieceSku,
  generateInternalRef,
  generateDocNumber,
} from '../utils/idGenerator.js';
import { calculateJewelleryPricing } from '../utils/pricing.js';
import { createIdentifiersForItem } from '../services/identifierService.js';

const router = express.Router();

// GET /api/inventory/items
router.get('/items', authenticate, async (req, res) => {
  try {
    const { status, productId, search, limit = 150 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (productId) filter.product = productId;
    if (search) {
      filter.$or = [
        { pieceSku: { $regex: search, $options: 'i' } },
        { internalRef: { $regex: search, $options: 'i' } },
        { huid: { $regex: search, $options: 'i' } },
      ];
    }

    const items = await InventoryItem.find(filter)
      .populate('product')
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 150, 500))
      .lean();

    const identifiers = await ProductIdentifier.find({
      inventoryItem: { $in: items.map((i) => i._id) },
    }).lean();

    const canViewPurchase = req.user.role === 'admin' || req.user.permissions?.viewPurchaseCost;

    const enriched = items.map((item) => {
      const ident = identifiers.find((id) => String(id.inventoryItem) === String(item._id));
      const obj = {
        ...item,
        barcodeValue: ident?.barcodeValue || '',
        barcodeFormat: ident?.barcodeFormat || 'CODE128',
        qrToken: ident?.qrToken || '',
      };
      if (!canViewPurchase) {
        delete obj.purchaseCost;
        delete obj.supplierName;
        delete obj.purchaseInvoiceNo;
      }
      return obj;
    });

    res.json({ items: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/inventory/stock-in
router.post('/stock-in', authenticate, requirePermission('manageInventory'), async (req, res) => {
  try {
    const {
      productId,
      inventoryItemId,
      quantity = 1,
      grossWeight,
      netWeight,
      stoneWeight = 0,
      purchaseCost = 0,
      supplierName = '',
      purchaseInvoiceNo = '',
      location = 'Main Vault - Tray A',
      huid = '',
      barcodeFormat = 'CODE128',
    } = req.body;

    if (!productId) {
      return res.status(400).json({ error: 'productId is required for stock-in' });
    }
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const qty = Math.max(1, Number(quantity) || 1);
    const gw = Number(grossWeight ?? product.defaultGrossWeight);
    const nw = Number(netWeight ?? product.defaultNetWeight);
    const sw = Number(stoneWeight ?? product.defaultStoneWeight);

    const pricing = calculateJewelleryPricing({
      netWeight: nw,
      metalRatePerGram: product.metalRatePerGram,
      makingChargesType: product.makingChargesType,
      makingChargesValue: product.makingChargesValue,
      wastagePercent: product.wastagePercent,
      gstPercent: product.gstPercent,
    });

    const createdItems = [];

    if (product.trackingType === 'quantity' && inventoryItemId) {
      // Increment existing quantity-tracked lot
      const existingItem = await InventoryItem.findById(inventoryItemId);
      if (!existingItem) return res.status(404).json({ error: 'Inventory lot not found' });

      existingItem.quantity += qty;
      existingItem.availableQuantity += qty;
      existingItem.status = 'available';
      if (purchaseCost) existingItem.purchaseCost = Number(purchaseCost);
      if (supplierName) existingItem.supplierName = supplierName;
      if (purchaseInvoiceNo) existingItem.purchaseInvoiceNo = purchaseInvoiceNo;
      await existingItem.save();

      const txn = await InventoryTransaction.create({
        transactionNo: generateDocNumber('TXN'),
        type: 'stock_in',
        reason: 'Stock inward (existing batch)',
        product: product._id,
        inventoryItem: existingItem._id,
        quantityDelta: qty,
        weightDelta: nw * qty,
        unitCost: Number(purchaseCost) || 0,
        totalAmount: (Number(purchaseCost) || 0) * qty,
        supplierName,
        notes: purchaseInvoiceNo ? `Purchase Inv: ${purchaseInvoiceNo}` : '',
        performedBy: req.user._id,
      });

      await ScanLog.create({
        scannedCode: existingItem.pieceSku,
        codeType: 'barcode',
        product: product._id,
        inventoryItem: existingItem._id,
        scannedBy: req.user._id,
        operationType: 'stock_in',
        relatedTransactionId: txn._id,
        result: 'success',
        message: `Added ${qty} units to batch ${existingItem.pieceSku}`,
      });

      return res.json({ items: [existingItem], transaction: txn });
    }

    // Create new individual piece(s) or new lot
    const existingCount = await InventoryItem.countDocuments({ product: product._id });
    const countToCreate = product.trackingType === 'individual' ? qty : 1;

    for (let i = 1; i <= countToCreate; i++) {
      const seq = existingCount + i;
      const pieceSku =
        product.trackingType === 'individual'
          ? generatePieceSku(product.baseSku, seq)
          : `${product.baseSku}-LOT${seq}`;

      const item = await InventoryItem.create({
        internalRef: generateInternalRef(),
        pieceSku,
        product: product._id,
        trackingType: product.trackingType,
        grossWeight: gw,
        netWeight: nw,
        stoneWeight: sw,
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
        huid: countToCreate === 1 ? huid : huid ? `${huid}-${i}` : '',
        location,
        status: 'available',
        quantity: product.trackingType === 'individual' ? 1 : qty,
        availableQuantity: product.trackingType === 'individual' ? 1 : qty,
      });

      const identifier = await createIdentifiersForItem({
        product,
        inventoryItem: item,
        barcodeFormat,
        userId: req.user._id,
      });

      const itemQty = product.trackingType === 'individual' ? 1 : qty;
      const txn = await InventoryTransaction.create({
        transactionNo: generateDocNumber('TXN'),
        type: 'stock_in',
        reason: 'Stock inward registration',
        product: product._id,
        inventoryItem: item._id,
        quantityDelta: itemQty,
        weightDelta: nw * itemQty,
        unitCost: Number(purchaseCost) || 0,
        totalAmount: (Number(purchaseCost) || 0) * itemQty,
        supplierName,
        notes: purchaseInvoiceNo ? `Purchase Inv: ${purchaseInvoiceNo}` : '',
        performedBy: req.user._id,
      });

      await ScanLog.create({
        scannedCode: identifier.barcodeValue,
        codeType: 'barcode',
        product: product._id,
        inventoryItem: item._id,
        scannedBy: req.user._id,
        operationType: 'stock_in',
        relatedTransactionId: txn._id,
        result: 'success',
        message: `Stock-in created ${item.pieceSku}`,
      });

      createdItems.push({ item, identifier });
    }

    res.status(201).json({ created: createdItems });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/inventory/stock-out
router.post('/stock-out', authenticate, requirePermission('manageInventory'), async (req, res) => {
  try {
    const {
      inventoryItemId,
      type = 'adjustment',
      reason,
      quantity = 1,
      branchTo = '',
      supplierName = '',
      notes = '',
    } = req.body;

    if (!inventoryItemId || !reason) {
      return res.status(400).json({ error: 'inventoryItemId and reason are required' });
    }

    const allowedTypes = ['sale', 'supplier_return', 'branch_transfer', 'damaged', 'adjustment'];
    if (!allowedTypes.includes(type)) {
      return res.status(400).json({ error: 'Invalid stock-out type' });
    }

    const item = await InventoryItem.findById(inventoryItemId);
    if (!item) return res.status(404).json({ error: 'Inventory item not found' });

    const qty = item.trackingType === 'individual' ? 1 : Math.max(1, Number(quantity) || 1);
    if (item.availableQuantity < qty) {
      return res.status(400).json({ error: `Insufficient available quantity (${item.availableQuantity})` });
    }

    item.availableQuantity -= qty;
    if (item.availableQuantity === 0) {
      if (type === 'damaged') item.status = 'damaged';
      else if (type === 'branch_transfer') item.status = 'transferred';
      else if (type === 'sale') item.status = 'sold';
      else item.status = 'reserved';
    }
    await item.save();

    const txn = await InventoryTransaction.create({
      transactionNo: generateDocNumber('TXN'),
      type,
      reason,
      product: item.product,
      inventoryItem: item._id,
      quantityDelta: -qty,
      weightDelta: -(item.netWeight * qty),
      unitCost: item.sellingPrice,
      totalAmount: item.sellingPrice * qty,
      supplierName,
      branchTo,
      notes,
      performedBy: req.user._id,
    });

    await ScanLog.create({
      scannedCode: item.pieceSku,
      codeType: 'barcode',
      product: item.product,
      inventoryItem: item._id,
      scannedBy: req.user._id,
      operationType: 'stock_out',
      relatedTransactionId: txn._id,
      result: 'success',
      message: `Stock-out (${type}): ${reason}`,
    });

    res.json({ item, transaction: txn });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/inventory/transactions
router.get('/transactions', authenticate, async (req, res) => {
  try {
    const { type, limit = 100 } = req.query;
    const filter = {};
    if (type) filter.type = type;

    const transactions = await InventoryTransaction.find(filter)
      .populate('product', 'name baseSku metalType purity')
      .populate('inventoryItem', 'pieceSku internalRef status')
      .populate('performedBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 100, 500));

    res.json({ transactions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
