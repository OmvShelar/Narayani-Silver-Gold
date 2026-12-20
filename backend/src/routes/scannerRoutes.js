import express from 'express';
import ProductIdentifier from '../models/ProductIdentifier.js';
import InventoryItem from '../models/InventoryItem.js';
import Product from '../models/Product.js';
import QRCode from '../models/QRCode.js';
import ScanLog from '../models/ScanLog.js';
import { authenticate } from '../middleware/auth.js';
import { verifyQrSignature } from '../utils/idGenerator.js';

const router = express.Router();

const resolveIdentifierByCode = async (rawCode) => {
  const code = String(rawCode || '').trim();
  if (!code) return null;

  // 1. Direct match on ProductIdentifier (barcodeValue, qrToken, sku, internalRef)
  let identifier = await ProductIdentifier.findOne({
    isActive: true,
    $or: [
      { barcodeValue: code },
      { qrToken: code },
      { sku: code },
      { internalRef: code },
    ],
  })
    .populate('product')
    .populate('inventoryItem');

  if (identifier) {
    let codeType = 'sku';
    if (identifier.qrToken === code) codeType = 'qr';
    else if (identifier.barcodeValue === code) codeType = 'barcode';
    return { identifier, codeType };
  }

  // 2. Fallback: if user scanned or typed a baseSku, find first available item for that product
  const product = await Product.findOne({
    $or: [{ baseSku: code }, { productId: code }],
  });
  if (product) {
    const firstItem =
      (await InventoryItem.findOne({ product: product._id, status: 'available' })) ||
      (await InventoryItem.findOne({ product: product._id }));
    if (firstItem) {
      identifier = await ProductIdentifier.findOne({ inventoryItem: firstItem._id })
        .populate('product')
        .populate('inventoryItem');
      if (identifier) {
        return { identifier, codeType: 'sku' };
      }
    }
  }

  return null;
};

const formatAuthorizedItemResponse = (identifier, user) => {
  const item = identifier.inventoryItem;
  const product = identifier.product;
  const canViewPurchase = user?.role === 'admin' || user?.permissions?.viewPurchaseCost;

  const payload = {
    identifierId: identifier._id,
    productId: product._id,
    productCode: product.productId,
    inventoryItemId: item._id,
    sku: identifier.sku,
    baseSku: product.baseSku,
    internalRef: identifier.internalRef,
    barcodeValue: identifier.barcodeValue,
    barcodeFormat: identifier.barcodeFormat,
    qrToken: identifier.qrToken,
    name: product.name,
    category: product.category,
    metalType: product.metalType,
    purity: item.purity,
    trackingType: item.trackingType,
    grossWeight: item.grossWeight,
    netWeight: item.netWeight,
    stoneWeight: item.stoneWeight,
    metalRatePerGram: item.metalRatePerGram,
    makingCharges: item.makingCharges,
    makingChargesType: product.makingChargesType,
    makingChargesValue: product.makingChargesValue,
    wastagePercent: item.wastagePercent,
    wastageAmount: item.wastageAmount,
    gstPercent: product.gstPercent,
    sellingPrice: item.sellingPrice,
    status: item.status,
    quantity: item.quantity,
    availableQuantity: item.availableQuantity,
    location: item.location,
    huid: item.huid,
    images: product.images || [],
    soldInvoiceId: item.soldInvoiceId || null,
  };

  if (canViewPurchase) {
    payload.purchaseDetails = {
      purchaseCost: item.purchaseCost,
      supplierName: item.supplierName,
      purchaseInvoiceNo: item.purchaseInvoiceNo,
      purchaseDate: item.purchaseDate,
    };
  }

  return payload;
};

// GET /api/scanner/lookup/:code
router.get('/lookup/:code', authenticate, async (req, res) => {
  try {
    const code = decodeURIComponent(req.params.code);
    const resolved = await resolveIdentifierByCode(code);
    if (!resolved) {
      return res.status(404).json({ error: `No jewellery item found for code: ${code}` });
    }

    const { identifier, codeType } = resolved;

    if (codeType === 'qr') {
      const qrDoc = await QRCode.findOne({ token: identifier.qrToken });
      if (qrDoc && !verifyQrSignature(qrDoc.token, qrDoc.signature)) {
        return res.status(403).json({ error: 'QR signature verification failed' });
      }
      if (qrDoc) {
        qrDoc.lastScannedAt = new Date();
        await qrDoc.save();
      }
    }

    const data = formatAuthorizedItemResponse(identifier, req.user);
    res.json({ codeType, item: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/scanner/resolve
router.post('/resolve', authenticate, async (req, res) => {
  try {
    const { code, operationType = 'lookup', deviceInfo = 'Web Browser', sessionId = '' } = req.body;
    if (!code) {
      return res.status(400).json({ error: 'Scanned code is required' });
    }

    const resolved = await resolveIdentifierByCode(code);
    if (!resolved) {
      await ScanLog.create({
        scannedCode: code,
        codeType: 'unknown',
        scannedBy: req.user._id,
        deviceInfo,
        sessionId,
        operationType,
        result: 'not_found',
        message: 'Code not found in jewellery registry',
      });
      return res.status(404).json({ error: `No jewellery item found for code: ${code}` });
    }

    const { identifier, codeType } = resolved;
    const item = identifier.inventoryItem;

    let result = 'success';
    let message = 'Item resolved successfully';

    if (operationType === 'billing') {
      if (item.status === 'sold') {
        result = 'already_sold';
        message = 'This jewellery piece is already sold';
      } else if (item.status !== 'available' || item.availableQuantity <= 0) {
        result = 'unavailable';
        message = `Item is unavailable (status: ${item.status})`;
      }
    }

    await ScanLog.create({
      scannedCode: code,
      codeType,
      product: identifier.product._id,
      inventoryItem: item._id,
      scannedBy: req.user._id,
      deviceInfo,
      sessionId,
      operationType,
      result,
      message,
    });

    const data = formatAuthorizedItemResponse(identifier, req.user);
    if (result !== 'success') {
      return res.status(409).json({ error: message, result, item: data });
    }

    res.json({ codeType, result, item: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/scanner/log
router.post('/log', authenticate, async (req, res) => {
  try {
    const {
      scannedCode,
      codeType = 'unknown',
      productId,
      inventoryItemId,
      deviceInfo = 'Web Browser',
      sessionId = '',
      operationType = 'lookup',
      relatedTransactionId,
      relatedInvoiceId,
      result = 'success',
      message = '',
    } = req.body;

    const log = await ScanLog.create({
      scannedCode,
      codeType,
      product: productId || undefined,
      inventoryItem: inventoryItemId || undefined,
      scannedBy: req.user._id,
      deviceInfo,
      sessionId,
      operationType,
      relatedTransactionId: relatedTransactionId || undefined,
      relatedInvoiceId: relatedInvoiceId || undefined,
      result,
      message,
    });

    res.status(201).json({ log });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/scanner/logs
router.get('/logs', authenticate, async (req, res) => {
  try {
    const { operationType, result, limit = 100 } = req.query;
    const filter = {};
    if (operationType) filter.operationType = operationType;
    if (result) filter.result = result;

    const logs = await ScanLog.find(filter)
      .populate('product', 'name baseSku metalType purity')
      .populate('inventoryItem', 'pieceSku status')
      .populate('scannedBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 100, 500));

    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
