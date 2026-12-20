import express from 'express';
import mongoose from 'mongoose';
import Invoice from '../models/Invoice.js';
import InventoryItem from '../models/InventoryItem.js';
import Product from '../models/Product.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import ScanLog from '../models/ScanLog.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { generateDocNumber } from '../utils/idGenerator.js';
import { calculateJewelleryPricing, round2 } from '../utils/pricing.js';

const router = express.Router();

// GET /api/billing/invoices
router.get('/invoices', authenticate, async (req, res) => {
  try {
    const invoices = await Invoice.find()
      .populate('cashier', 'name email')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ invoices });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/billing/invoices/:invoiceNo
router.get('/invoices/:invoiceNo', authenticate, async (req, res) => {
  try {
    const invoice = await Invoice.findOne({ invoiceNo: req.params.invoiceNo })
      .populate('cashier', 'name email');
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    res.json({ invoice });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/billing/invoices
// Atomic checkout with stock validation, duplicate individual-piece protection, and GST calculation
router.post('/invoices', authenticate, requirePermission('processBilling'), async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const {
      customerName,
      customerPhone = '',
      customerGstin = '',
      items = [],
      paymentMethod = 'cash',
      paymentStatus = 'paid',
    } = req.body;

    if (!customerName || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Customer name and at least one billing item are required' });
    }

    // Prevent duplicate individual inventoryItemIds in the same invoice
    const seenIndividualIds = new Set();
    for (const line of items) {
      if (!line.inventoryItemId) {
        return res.status(400).json({ error: 'Every billing item must include inventoryItemId' });
      }
      if (seenIndividualIds.has(String(line.inventoryItemId))) {
        return res.status(400).json({ error: 'Duplicate inventory item in invoice' });
      }
      seenIndividualIds.add(String(line.inventoryItemId));
    }

    let createdInvoice = null;

    await session.withTransaction(async () => {
      const invoiceItems = [];
      let subtotal = 0;
      let totalDiscount = 0;
      let totalGst = 0;
      let grandTotal = 0;

      const invoiceNo = generateDocNumber('INV');

      for (const line of items) {
        const item = await InventoryItem.findById(line.inventoryItemId).session(session);
        if (!item) {
          throw new Error(`Inventory item not found: ${line.inventoryItemId}`);
        }
        const product = await Product.findById(item.product).session(session);
        if (!product) {
          throw new Error(`Product not found for item: ${item.pieceSku}`);
        }

        const requestedQty = item.trackingType === 'individual' ? 1 : Math.max(1, Number(line.quantity) || 1);

        if (item.trackingType === 'individual' && Number(line.quantity || 1) !== 1) {
          throw new Error(`Individually tracked piece ${item.pieceSku} can only have quantity 1`);
        }

        if (item.status !== 'available' || item.availableQuantity < requestedQty) {
          throw new Error(
            `Item ${item.pieceSku} is not available for sale (status: ${item.status}, available: ${item.availableQuantity})`
          );
        }

        // Atomic stock deduction
        if (item.trackingType === 'individual') {
          const updated = await InventoryItem.findOneAndUpdate(
            { _id: item._id, status: 'available', availableQuantity: 1 },
            {
              $set: {
                status: 'sold',
                availableQuantity: 0,
                soldAt: new Date(),
              },
            },
            { new: true, session }
          );
          if (!updated) {
            throw new Error(`Concurrent sale conflict for ${item.pieceSku}`);
          }
        } else {
          const newAvail = item.availableQuantity - requestedQty;
          const updated = await InventoryItem.findOneAndUpdate(
            { _id: item._id, status: 'available', availableQuantity: { $gte: requestedQty } },
            {
              $inc: { availableQuantity: -requestedQty },
              $set: {
                status: newAvail === 0 ? 'sold' : 'available',
              },
            },
            { new: true, session }
          );
          if (!updated) {
            throw new Error(`Insufficient stock for ${item.pieceSku}`);
          }
        }

        const discount = Number(line.discount) || 0;
        const pricing = calculateJewelleryPricing({
          netWeight: item.netWeight,
          metalRatePerGram: item.metalRatePerGram,
          makingChargesType: product.makingChargesType,
          makingChargesValue: product.makingChargesValue,
          wastagePercent: item.wastagePercent,
          gstPercent: product.gstPercent,
          discount,
          quantity: requestedQty,
        });

        subtotal = round2(subtotal + pricing.unitSellingPrice * requestedQty);
        totalDiscount = round2(totalDiscount + discount);
        totalGst = round2(totalGst + pricing.gstAmount);
        grandTotal = round2(grandTotal + pricing.lineTotal);

        invoiceItems.push({
          product: product._id,
          inventoryItem: item._id,
          sku: item.pieceSku,
          name: product.name,
          metalType: product.metalType,
          purity: item.purity,
          trackingType: item.trackingType,
          quantity: requestedQty,
          grossWeight: item.grossWeight,
          netWeight: item.netWeight,
          metalRatePerGram: item.metalRatePerGram,
          metalValue: pricing.metalValue,
          makingCharges: pricing.makingCharges,
          wastageAmount: pricing.wastageAmount,
          discount,
          taxableAmount: pricing.taxableAmount,
          gstPercent: product.gstPercent,
          gstAmount: pricing.gstAmount,
          lineTotal: pricing.lineTotal,
        });
      }

      const [inv] = await Invoice.create(
        [
          {
            invoiceNo,
            customerName,
            customerPhone,
            customerGstin,
            items: invoiceItems,
            subtotal,
            totalDiscount,
            totalGst,
            grandTotal,
            paymentMethod,
            paymentStatus,
            status: 'finalized',
            cashier: req.user._id,
          },
        ],
        { session }
      );

      for (const invItem of invoiceItems) {
        if (invItem.trackingType === 'individual') {
          await InventoryItem.findByIdAndUpdate(
            invItem.inventoryItem,
            { $set: { soldInvoiceId: inv._id } },
            { session }
          );
        }

        await InventoryTransaction.create(
          [
            {
              transactionNo: generateDocNumber('TXN'),
              type: 'sale',
              reason: `POS Sale (${inv.invoiceNo})`,
              product: invItem.product,
              inventoryItem: invItem.inventoryItem,
              quantityDelta: -invItem.quantity,
              weightDelta: -(invItem.netWeight * invItem.quantity),
              unitCost: invItem.taxableAmount / invItem.quantity,
              totalAmount: invItem.lineTotal,
              referenceInvoiceId: inv._id,
              referenceInvoiceNo: inv.invoiceNo,
              performedBy: req.user._id,
            },
          ],
          { session }
        );

        await ScanLog.create(
          [
            {
              scannedCode: invItem.sku,
              codeType: 'barcode',
              product: invItem.product,
              inventoryItem: invItem.inventoryItem,
              scannedBy: req.user._id,
              operationType: 'billing',
              relatedInvoiceId: inv._id,
              result: 'success',
              message: `Sold in invoice ${inv.invoiceNo}`,
            },
          ],
          { session }
        );
      }

      createdInvoice = inv;
    });

    res.status(201).json({ invoice: createdInvoice });
  } catch (err) {
    res.status(400).json({ error: err.message });
  } finally {
    session.endSession();
  }
});

export default router;
