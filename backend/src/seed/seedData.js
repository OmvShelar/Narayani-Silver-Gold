import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import InventoryItem from '../models/InventoryItem.js';
import ProductIdentifier from '../models/ProductIdentifier.js';
import Barcode from '../models/Barcode.js';
import QRCode from '../models/QRCode.js';
import LabelTemplate from '../models/LabelTemplate.js';
import InventoryTransaction from '../models/InventoryTransaction.js';
import {
  generateProductId,
  generateBaseSku,
  generatePieceSku,
  generateInternalRef,
  generateDocNumber,
} from '../utils/idGenerator.js';
import { calculateJewelleryPricing } from '../utils/pricing.js';
import { createIdentifiersForItem } from '../services/identifierService.js';

dotenv.config();

export const seedDatabase = async (exitOnFinish = true) => {
  await connectDB();

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    console.log('Database already seeded.');
    if (exitOnFinish) process.exit(0);
    return;
  }

  console.log('Seeding Narayani Silver & Gold ERP database...');

  const adminPass = await User.hashPassword('Admin@123');
  const cashierPass = await User.hashPassword('Cashier@123');
  const staffPass = await User.hashPassword('Staff@123');

  const [admin, cashier, staff] = await User.create([
    {
      name: 'Narayani Admin',
      email: 'admin@narayanijewels.com',
      passwordHash: adminPass,
      role: 'admin',
      permissions: {
        viewPurchaseCost: true,
        manageInventory: true,
        approveReturns: true,
        regenerateLabels: true,
        processBilling: true,
      },
    },
    {
      name: 'Priya Sharma (Cashier)',
      email: 'cashier@narayanijewels.com',
      passwordHash: cashierPass,
      role: 'cashier',
      permissions: {
        viewPurchaseCost: false,
        manageInventory: false,
        approveReturns: false,
        regenerateLabels: false,
        processBilling: true,
      },
    },
    {
      name: 'Ramesh Verma (Inventory)',
      email: 'inventory@narayanijewels.com',
      passwordHash: staffPass,
      role: 'inventory_staff',
      permissions: {
        viewPurchaseCost: false,
        manageInventory: true,
        approveReturns: false,
        regenerateLabels: true,
        processBilling: false,
      },
    },
  ]);

  await LabelTemplate.create([
    {
      name: 'Compact Jewellery Tag (50x25mm)',
      type: 'compact_tag',
      widthMm: 50,
      heightMm: 25,
      fields: {
        branding: true,
        productName: true,
        sku: true,
        barcode: true,
        qrCode: true,
        purity: true,
        weight: true,
        sellingPrice: false,
        huid: false,
      },
      isDefault: false,
    },
    {
      name: 'Standard Retail Label (60x35mm)',
      type: 'standard_label',
      widthMm: 60,
      heightMm: 35,
      fields: {
        branding: true,
        productName: true,
        sku: true,
        barcode: true,
        qrCode: true,
        purity: true,
        weight: true,
        sellingPrice: true,
        huid: true,
      },
      isDefault: true,
    },
    {
      name: 'Large Inventory Box Label (80x50mm)',
      type: 'large_inventory',
      widthMm: 80,
      heightMm: 50,
      fields: {
        branding: true,
        productName: true,
        sku: true,
        barcode: true,
        qrCode: true,
        purity: true,
        weight: true,
        sellingPrice: true,
        huid: true,
      },
      isDefault: false,
    },
  ]);

  const sampleProducts = [
    {
      name: 'Traditional 22K Gold Ring',
      category: 'Ring',
      metalType: 'Gold',
      purity: '22K',
      trackingType: 'individual',
      defaultGrossWeight: 5.2,
      defaultNetWeight: 5.0,
      defaultStoneWeight: 0.2,
      metalRatePerGram: 7150,
      makingChargesType: 'per_gram',
      makingChargesValue: 650,
      wastagePercent: 2.5,
      gstPercent: 3,
      pieces: 3,
      huidPrefix: 'HUID22G',
      location: 'Gold Showcase - Tray A1',
      supplierName: 'Rajkot Gold Artisans Pvt Ltd',
      purchaseCost: 34200,
    },
    {
      name: '22K Gold Mangalsutra Chain',
      category: 'Chain',
      metalType: 'Gold',
      purity: '22K',
      trackingType: 'individual',
      defaultGrossWeight: 18.45,
      defaultNetWeight: 17.8,
      defaultStoneWeight: 0.65,
      metalRatePerGram: 7150,
      makingChargesType: 'per_gram',
      makingChargesValue: 700,
      wastagePercent: 3.0,
      gstPercent: 3,
      pieces: 2,
      huidPrefix: 'HUID22C',
      location: 'Gold Showcase - Tray B2',
      supplierName: 'Zaveri Heritage Jewels',
      purchaseCost: 121500,
    },
    {
      name: '925 Sterling Silver Box Chain',
      category: 'Chain',
      metalType: 'Silver',
      purity: '925',
      trackingType: 'quantity',
      defaultGrossWeight: 24.0,
      defaultNetWeight: 24.0,
      defaultStoneWeight: 0,
      metalRatePerGram: 98,
      makingChargesType: 'flat',
      makingChargesValue: 450,
      wastagePercent: 0,
      gstPercent: 3,
      pieces: 15, // 15 units in quantity-tracked batch
      huidPrefix: '',
      location: 'Silver Counter - Rack S1',
      supplierName: 'Salem Silver House',
      purchaseCost: 2250,
    },
    {
      name: '22K Gold Antique Kundan Necklace',
      category: 'Necklace',
      metalType: 'Gold',
      purity: '22K',
      trackingType: 'individual',
      defaultGrossWeight: 42.6,
      defaultNetWeight: 38.4,
      defaultStoneWeight: 4.2,
      metalRatePerGram: 7150,
      makingChargesType: 'percent',
      makingChargesValue: 12,
      wastagePercent: 3.5,
      gstPercent: 3,
      pieces: 2,
      huidPrefix: 'HUID22N',
      location: 'Bridal Vault - Safe 1',
      supplierName: 'Jaipur Kundan Guild',
      purchaseCost: 268000,
    },
    {
      name: '999 Pure Silver Laxmi Coin (10g)',
      category: 'Coin',
      metalType: 'Silver',
      purity: '999',
      trackingType: 'quantity',
      defaultGrossWeight: 10.0,
      defaultNetWeight: 10.0,
      defaultStoneWeight: 0,
      metalRatePerGram: 102,
      makingChargesType: 'flat',
      makingChargesValue: 150,
      wastagePercent: 0,
      gstPercent: 3,
      pieces: 25,
      huidPrefix: '',
      location: 'Bullion Drawer - D3',
      supplierName: 'MMTC-PAMP Authorized',
      purchaseCost: 1040,
    },
  ];

  let prodSeq = 1;
  for (const sp of sampleProducts) {
    const productId = generateProductId(prodSeq);
    const baseSku = generateBaseSku(sp.metalType, sp.category, prodSeq);
    prodSeq++;

    const product = await Product.create({
      productId,
      baseSku,
      name: sp.name,
      category: sp.category,
      metalType: sp.metalType,
      purity: sp.purity,
      trackingType: sp.trackingType,
      defaultGrossWeight: sp.defaultGrossWeight,
      defaultNetWeight: sp.defaultNetWeight,
      defaultStoneWeight: sp.defaultStoneWeight,
      metalRatePerGram: sp.metalRatePerGram,
      makingChargesType: sp.makingChargesType,
      makingChargesValue: sp.makingChargesValue,
      wastagePercent: sp.wastagePercent,
      gstPercent: sp.gstPercent,
      images: [],
      description: `${sp.purity} ${sp.metalType} ${sp.category} crafted for Narayani Silver & Gold`,
    });

    const pricing = calculateJewelleryPricing({
      netWeight: sp.defaultNetWeight,
      metalRatePerGram: sp.metalRatePerGram,
      makingChargesType: sp.makingChargesType,
      makingChargesValue: sp.makingChargesValue,
      wastagePercent: sp.wastagePercent,
      gstPercent: sp.gstPercent,
    });

    if (sp.trackingType === 'individual') {
      for (let i = 1; i <= sp.pieces; i++) {
        const pieceSku = generatePieceSku(baseSku, i);
        const internalRef = generateInternalRef();
        const item = await InventoryItem.create({
          internalRef,
          pieceSku,
          product: product._id,
          trackingType: 'individual',
          grossWeight: sp.defaultGrossWeight,
          netWeight: sp.defaultNetWeight,
          stoneWeight: sp.defaultStoneWeight,
          purity: sp.purity,
          metalRatePerGram: sp.metalRatePerGram,
          makingCharges: pricing.makingCharges,
          wastagePercent: sp.wastagePercent,
          wastageAmount: pricing.wastageAmount,
          sellingPrice: pricing.unitSellingPrice,
          purchaseCost: sp.purchaseCost,
          supplierName: sp.supplierName,
          purchaseInvoiceNo: `PUR-2026-00${prodSeq}`,
          purchaseDate: new Date(),
          huid: sp.huidPrefix ? `${sp.huidPrefix}${100 + i}` : '',
          location: sp.location,
          status: 'available',
          quantity: 1,
          availableQuantity: 1,
        });

        await createIdentifiersForItem({
          product,
          inventoryItem: item,
          barcodeFormat: 'CODE128',
          userId: admin._id,
        });

        await InventoryTransaction.create({
          transactionNo: generateDocNumber('TXN'),
          type: 'stock_in',
          reason: 'Initial opening stock',
          product: product._id,
          inventoryItem: item._id,
          quantityDelta: 1,
          weightDelta: item.netWeight,
          unitCost: sp.purchaseCost,
          totalAmount: sp.purchaseCost,
          supplierName: sp.supplierName,
          performedBy: admin._id,
        });
      }
    } else {
      const pieceSku = `${baseSku}-LOT1`;
      const internalRef = generateInternalRef();
      const item = await InventoryItem.create({
        internalRef,
        pieceSku,
        product: product._id,
        trackingType: 'quantity',
        grossWeight: sp.defaultGrossWeight,
        netWeight: sp.defaultNetWeight,
        stoneWeight: sp.defaultStoneWeight,
        purity: sp.purity,
        metalRatePerGram: sp.metalRatePerGram,
        makingCharges: pricing.makingCharges,
        wastagePercent: sp.wastagePercent,
        wastageAmount: pricing.wastageAmount,
        sellingPrice: pricing.unitSellingPrice,
        purchaseCost: sp.purchaseCost,
        supplierName: sp.supplierName,
        purchaseInvoiceNo: `PUR-2026-00${prodSeq}`,
        purchaseDate: new Date(),
        huid: '',
        location: sp.location,
        status: 'available',
        quantity: sp.pieces,
        availableQuantity: sp.pieces,
      });

      await createIdentifiersForItem({
        product,
        inventoryItem: item,
        barcodeFormat: 'CODE128',
        userId: admin._id,
      });

      await InventoryTransaction.create({
        transactionNo: generateDocNumber('TXN'),
        type: 'stock_in',
        reason: 'Initial opening batch stock',
        product: product._id,
        inventoryItem: item._id,
        quantityDelta: sp.pieces,
        weightDelta: item.netWeight * sp.pieces,
        unitCost: sp.purchaseCost,
        totalAmount: sp.purchaseCost * sp.pieces,
        supplierName: sp.supplierName,
        performedBy: admin._id,
      });
    }
  }

  console.log('Seed completed successfully!');
  if (exitOnFinish) process.exit(0);
};

if (process.argv[1] && process.argv[1].endsWith('seedData.js')) {
  seedDatabase(true).catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
