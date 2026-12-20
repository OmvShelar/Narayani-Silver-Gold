import express from 'express';
import ProductIdentifier from '../models/ProductIdentifier.js';
import InventoryItem from '../models/InventoryItem.js';
import Product from '../models/Product.js';
import Barcode from '../models/Barcode.js';
import LabelTemplate from '../models/LabelTemplate.js';
import ScanLog from '../models/ScanLog.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import {
  createIdentifiersForItem,
  regenerateIdentifiersForItem,
} from '../services/identifierService.js';
import {
  renderBarcodeDataUrl,
  renderQrDataUrl,
  generateLabelsPdfBuffer,
} from '../services/barcodeService.js';

const router = express.Router();

// POST /api/barcodes/generate
router.post('/generate', authenticate, requirePermission('regenerateLabels'), async (req, res) => {
  try {
    const { inventoryItemId, barcodeFormat = 'CODE128', regenerate = false } = req.body;
    if (!inventoryItemId) {
      return res.status(400).json({ error: 'inventoryItemId is required' });
    }

    const item = await InventoryItem.findById(inventoryItemId);
    if (!item) return res.status(404).json({ error: 'Inventory item not found' });

    const product = await Product.findById(item.product);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    let identifier = await ProductIdentifier.findOne({ inventoryItem: item._id });
    if (!identifier) {
      identifier = await createIdentifiersForItem({
        product,
        inventoryItem: item,
        barcodeFormat,
        userId: req.user._id,
      });
    } else if (regenerate) {
      identifier = await regenerateIdentifiersForItem({
        inventoryItemId: item._id,
        barcodeFormat,
        userId: req.user._id,
      });
    }

    const barcodeDataUrl = await renderBarcodeDataUrl(identifier.barcodeValue, identifier.barcodeFormat);
    const qrDataUrl = await renderQrDataUrl(identifier.qrToken);

    res.json({ identifier, barcodeDataUrl, qrDataUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/barcodes/bulk-generate
router.post('/bulk-generate', authenticate, requirePermission('regenerateLabels'), async (req, res) => {
  try {
    const { inventoryItemIds = [], barcodeFormat = 'CODE128' } = req.body;
    if (!Array.isArray(inventoryItemIds) || inventoryItemIds.length === 0) {
      return res.status(400).json({ error: 'inventoryItemIds array is required' });
    }

    const results = [];
    for (const id of inventoryItemIds) {
      const item = await InventoryItem.findById(id);
      if (!item) continue;
      const product = await Product.findById(item.product);
      if (!product) continue;

      const identifier = await createIdentifiersForItem({
        product,
        inventoryItem: item,
        barcodeFormat,
        userId: req.user._id,
      });
      results.push(identifier);
    }

    res.json({ count: results.length, identifiers: results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/barcodes/templates
router.get('/templates', authenticate, async (req, res) => {
  try {
    const templates = await LabelTemplate.find().sort({ widthMm: 1 });
    res.json({ templates });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/barcodes/templates
router.post('/templates', authenticate, requirePermission('regenerateLabels'), async (req, res) => {
  try {
    const template = await LabelTemplate.create(req.body);
    res.status(201).json({ template });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/barcodes/:productId/label
// Supports either Product._id or InventoryItem._id
router.get('/:productId/label', authenticate, async (req, res) => {
  try {
    const id = req.params.productId;
    let identifiers = await ProductIdentifier.find({
      $or: [{ product: id }, { inventoryItem: id }],
      isActive: true,
    })
      .populate('product')
      .populate('inventoryItem');

    if (identifiers.length === 0) {
      return res.status(404).json({ error: 'No labels found for this product/item' });
    }

    const labels = await Promise.all(
      identifiers.map(async (ident) => {
        const barcodeDataUrl = await renderBarcodeDataUrl(ident.barcodeValue, ident.barcodeFormat);
        const qrDataUrl = await renderQrDataUrl(ident.qrToken);
        return {
          identifierId: ident._id,
          inventoryItemId: ident.inventoryItem._id,
          productId: ident.product._id,
          productName: ident.product.name,
          sku: ident.sku,
          purity: ident.inventoryItem.purity,
          metalType: ident.product.metalType,
          grossWeight: ident.inventoryItem.grossWeight,
          netWeight: ident.inventoryItem.netWeight,
          sellingPrice: ident.inventoryItem.sellingPrice,
          huid: ident.inventoryItem.huid,
          barcodeValue: ident.barcodeValue,
          barcodeFormat: ident.barcodeFormat,
          qrToken: ident.qrToken,
          barcodeDataUrl,
          qrDataUrl,
        };
      })
    );

    res.json({ labels });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/barcodes/print
router.post('/print', authenticate, async (req, res) => {
  try {
    const {
      inventoryItemIds = [],
      templateId,
      customTemplate,
      copies = 1,
    } = req.body;

    if (!Array.isArray(inventoryItemIds) || inventoryItemIds.length === 0) {
      return res.status(400).json({ error: 'Select at least one inventory item to print' });
    }

    let template = customTemplate || null;
    if (!template && templateId) {
      template = await LabelTemplate.findById(templateId).lean();
    }
    if (!template) {
      template = await LabelTemplate.findOne({ isDefault: true }).lean();
    }

    const identifiers = await ProductIdentifier.find({
      inventoryItem: { $in: inventoryItemIds },
      isActive: true,
    })
      .populate('product')
      .populate('inventoryItem');

    if (identifiers.length === 0) {
      return res.status(404).json({ error: 'No valid identifiers found for selected items' });
    }

    const labelPayloads = [];
    const copyCount = Math.min(Math.max(1, Number(copies) || 1), 20);

    for (const ident of identifiers) {
      for (let c = 0; c < copyCount; c++) {
        labelPayloads.push({
          productName: ident.product.name,
          sku: ident.sku,
          purity: ident.inventoryItem.purity,
          grossWeight: ident.inventoryItem.grossWeight,
          netWeight: ident.inventoryItem.netWeight,
          sellingPrice: ident.inventoryItem.sellingPrice,
          huid: ident.inventoryItem.huid,
          barcodeValue: ident.barcodeValue,
          barcodeFormat: ident.barcodeFormat,
          qrToken: ident.qrToken,
        });
      }

      await Barcode.findOneAndUpdate(
        { identifier: ident._id },
        { lastPrintedAt: new Date() }
      );

      await ScanLog.create({
        scannedCode: ident.barcodeValue,
        codeType: 'barcode',
        product: ident.product._id,
        inventoryItem: ident.inventoryItem._id,
        scannedBy: req.user._id,
        operationType: 'label_print',
        result: 'success',
        message: `Printed ${copyCount} label(s)`,
      });
    }

    const pdfBuffer = await generateLabelsPdfBuffer(labelPayloads, template);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="narayani-jewellery-labels.pdf"');
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
