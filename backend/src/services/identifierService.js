import ProductIdentifier from '../models/ProductIdentifier.js';
import Barcode from '../models/Barcode.js';
import QRCode from '../models/QRCode.js';
import {
  generateCode128Value,
  generateEan13Value,
  generateOpaqueQrToken,
} from '../utils/idGenerator.js';

export const createIdentifiersForItem = async ({
  product,
  inventoryItem,
  barcodeFormat = 'CODE128',
  userId = null,
}) => {
  const existing = await ProductIdentifier.findOne({ inventoryItem: inventoryItem._id });
  if (existing) {
    return existing;
  }

  const barcodeValue =
    barcodeFormat === 'EAN13'
      ? generateEan13Value(Date.now() + Math.floor(Math.random() * 10000))
      : generateCode128Value(inventoryItem.pieceSku);

  const { token, signature } = generateOpaqueQrToken();

  const identifier = await ProductIdentifier.create({
    product: product._id,
    inventoryItem: inventoryItem._id,
    sku: inventoryItem.pieceSku,
    internalRef: inventoryItem.internalRef,
    barcodeValue,
    barcodeFormat,
    qrToken: token,
    isActive: true,
  });

  await Barcode.create({
    value: barcodeValue,
    format: barcodeFormat,
    product: product._id,
    inventoryItem: inventoryItem._id,
    identifier: identifier._id,
    generatedBy: userId,
  });

  await QRCode.create({
    token,
    signature,
    product: product._id,
    inventoryItem: inventoryItem._id,
    identifier: identifier._id,
    generatedBy: userId,
  });

  return identifier;
};

export const regenerateIdentifiersForItem = async ({
  inventoryItemId,
  barcodeFormat,
  userId = null,
}) => {
  const identifier = await ProductIdentifier.findOne({ inventoryItem: inventoryItemId });
  if (!identifier) {
    throw new Error('Identifier not found for inventory item');
  }

  if (barcodeFormat && barcodeFormat !== identifier.barcodeFormat) {
    const newBarcodeVal =
      barcodeFormat === 'EAN13'
        ? generateEan13Value(Date.now() + Math.floor(Math.random() * 10000))
        : generateCode128Value(identifier.sku);

    identifier.barcodeFormat = barcodeFormat;
    identifier.barcodeValue = newBarcodeVal;
    await identifier.save();

    await Barcode.findOneAndUpdate(
      { identifier: identifier._id },
      {
        value: newBarcodeVal,
        format: barcodeFormat,
        $inc: { regeneratedCount: 1 },
        generatedBy: userId,
      }
    );
  } else {
    await Barcode.findOneAndUpdate(
      { identifier: identifier._id },
      { $inc: { regeneratedCount: 1 } }
    );
  }

  return identifier;
};
