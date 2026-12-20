import express from 'express';
import ReturnRecord from '../models/ReturnRecord.js';
import Invoice from '../models/Invoice.js';
import InventoryItem from '../models/InventoryItem.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import ScanLog from '../models/ScanLog.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { generateDocNumber } from '../utils/idGenerator.js';

const router = express.Router();

// GET /api/returns
router.get('/', authenticate, async (req, res) => {
  try {
    const returns = await ReturnRecord.find()
      .populate('originalInvoice', 'invoiceNo customerName grandTotal createdAt')
      .populate('items.product', 'name baseSku metalType purity')
      .populate('items.inventoryItem', 'pieceSku status')
      .populate('processedBy', 'name')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ returns });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/returns
// Initiates a return or exchange. NEVER auto-restocks into saleable inventory without inspection & approval.
router.post('/', authenticate, async (req, res) => {
  try {
    const {
      inventoryItemId,
      scannedCode,
      type = 'return',
      condition = 'good',
      valuationAmount,
      refundMethod = 'credit_note',
      notes = '',
    } = req.body;

    if (!inventoryItemId) {
      return res.status(400).json({ error: 'inventoryItemId is required' });
    }

    const item = await InventoryItem.findById(inventoryItemId).populate('product');
    if (!item) return res.status(404).json({ error: 'Inventory item not found' });

    // Verify whether the item was sold
    let originalInvoice = null;
    if (item.soldInvoiceId) {
      originalInvoice = await Invoice.findById(item.soldInvoiceId);
    } else {
      originalInvoice = await Invoice.findOne({ 'items.inventoryItem': item._id }).sort({ createdAt: -1 });
    }

    if (!originalInvoice) {
      return res.status(400).json({
        error: 'No original sale invoice found for this item. Cannot process customer return.',
      });
    }

    if (item.trackingType === 'individual' && item.status !== 'sold') {
      return res.status(400).json({
        error: `This individual piece (${item.pieceSku}) is currently "${item.status}", not sold.`,
      });
    }

    const creditAmount = Number(valuationAmount ?? item.sellingPrice);

    // Put item into returned_pending_inspection (NOT available!)
    if (item.trackingType === 'individual') {
      item.status = 'returned_pending_inspection';
      await item.save();
    }

    const returnDoc = await ReturnRecord.create({
      returnNo: generateDocNumber('RET'),
      type,
      originalInvoice: originalInvoice._id,
      originalInvoiceNo: originalInvoice.invoiceNo,
      customerName: originalInvoice.customerName,
      items: [
        {
          inventoryItem: item._id,
          product: item.product._id,
          sku: item.pieceSku,
          scannedCode: scannedCode || item.pieceSku,
          condition,
          inspectionStatus: 'pending',
          valuationAmount: creditAmount,
          restocked: false,
        },
      ],
      totalCreditAmount: creditAmount,
      refundMethod,
      processedBy: req.user._id,
      notes,
    });

    await ScanLog.create({
      scannedCode: scannedCode || item.pieceSku,
      codeType: 'barcode',
      product: item.product._id,
      inventoryItem: item._id,
      scannedBy: req.user._id,
      operationType: 'return',
      relatedInvoiceId: originalInvoice._id,
      result: 'success',
      message: `Return ${returnDoc.returnNo} logged for inspection`,
    });

    res.status(201).json({ returnRecord: returnDoc });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/returns/:id/inspect
// Authorized manager/admin approves restock or scrap after physical inspection
router.post('/:id/inspect', authenticate, requirePermission('approveReturns'), async (req, res) => {
  try {
    const { decision = 'approved_restock', notes = '' } = req.body;
    if (!['approved_restock', 'approved_scrap', 'rejected'].includes(decision)) {
      return res.status(400).json({ error: 'Invalid inspection decision' });
    }

    const returnDoc = await ReturnRecord.findById(req.params.id);
    if (!returnDoc) return res.status(404).json({ error: 'Return record not found' });

    for (const line of returnDoc.items) {
      if (line.inspectionStatus !== 'pending') {
        return res.status(400).json({ error: 'Return has already been inspected' });
      }
      line.inspectionStatus = decision;

      const item = await InventoryItem.findById(line.inventoryItem);
      if (item) {
        if (decision === 'approved_restock') {
          item.status = 'available';
          if (item.trackingType === 'individual') {
            item.availableQuantity = 1;
            item.soldInvoiceId = undefined;
          } else {
            item.availableQuantity += 1;
          }
          line.restocked = true;
          await item.save();

          await InventoryTransaction.create({
            transactionNo: generateDocNumber('TXN'),
            type: returnDoc.type === 'exchange' ? 'exchange' : 'customer_return',
            reason: `Inspection approved restock (${returnDoc.returnNo})`,
            product: line.product,
            inventoryItem: line.inventoryItem,
            quantityDelta: 1,
            weightDelta: item.netWeight,
            unitCost: line.valuationAmount,
            totalAmount: line.valuationAmount,
            referenceInvoiceId: returnDoc.originalInvoice,
            referenceInvoiceNo: returnDoc.originalInvoiceNo,
            notes,
            performedBy: req.user._id,
          });
        } else if (decision === 'approved_scrap') {
          item.status = 'damaged';
          await item.save();
        } else if (decision === 'rejected') {
          if (item.trackingType === 'individual') {
            item.status = 'sold';
            await item.save();
          }
        }
      }
    }

    returnDoc.approvedBy = req.user._id;
    if (notes) returnDoc.notes = `${returnDoc.notes ? returnDoc.notes + ' | ' : ''}${notes}`;
    await returnDoc.save();

    res.json({ returnRecord: returnDoc });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
