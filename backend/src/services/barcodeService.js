import bwipjs from 'bwip-js';
import QRCodeLib from 'qrcode';
import PDFDocument from 'pdfkit';

export const renderBarcodePng = async (value, format = 'CODE128', options = {}) => {
  const bcid = format === 'EAN13' ? 'ean13' : 'code128';
  return bwipjs.toBuffer({
    bcid,
    text: String(value),
    scale: options.scale || 3,
    height: options.height || 10,
    includetext: options.includetext !== false,
    textxalign: 'center',
    textsize: options.textsize || 9,
    backgroundcolor: 'FFFFFF',
    paddingwidth: 4,
    paddingheight: 2,
  });
};

export const renderBarcodeDataUrl = async (value, format = 'CODE128', options = {}) => {
  const buf = await renderBarcodePng(value, format, options);
  return `data:image/png;base64,${buf.toString('base64')}`;
};

export const renderQrPng = async (qrToken, options = {}) => {
  return QRCodeLib.toBuffer(String(qrToken), {
    type: 'png',
    width: options.width || 160,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#111827',
      light: '#FFFFFF',
    },
  });
};

export const renderQrDataUrl = async (qrToken, options = {}) => {
  return QRCodeLib.toDataURL(String(qrToken), {
    width: options.width || 160,
    margin: 1,
    errorCorrectionLevel: 'M',
  });
};

const mmToPt = (mm) => mm * 2.83465;

/**
 * Generates a PDF containing one or more jewellery labels.
 * Supports compact_tag (50x25mm), standard_label (60x35mm), large_inventory (80x50mm), or custom dimensions.
 */
export const generateLabelsPdfBuffer = async (items, template) => {
  const widthMm = template?.widthMm || 60;
  const heightMm = template?.heightMm || 35;
  const fields = template?.fields || {
    branding: true,
    productName: true,
    sku: true,
    barcode: true,
    qrCode: true,
    purity: true,
    weight: true,
    sellingPrice: true,
    huid: false,
  };

  const pageW = mmToPt(widthMm);
  const pageH = mmToPt(heightMm);

  const doc = new PDFDocument({
    size: [pageW, pageH],
    margin: 0,
    autoFirstPage: false,
  });

  const chunks = [];
  doc.on('data', (chunk) => chunks.push(chunk));

  const donePromise = new Promise((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  for (const item of items) {
    doc.addPage({ size: [pageW, pageH], margin: 0 });
    const pad = 6;
    const innerW = pageW - pad * 2;
    let y = pad;

    // Subtle border for thermal cut alignment
    doc
      .rect(2, 2, pageW - 4, pageH - 4)
      .lineWidth(0.5)
      .strokeColor('#D1D5DB')
      .stroke();

    if (fields.branding) {
      doc
        .font('Helvetica-Bold')
        .fontSize(widthMm <= 52 ? 6.5 : 8)
        .fillColor('#92400E')
        .text('NARAYANI SILVER & GOLD', pad, y, { width: innerW, align: 'left' });
      y += widthMm <= 52 ? 8 : 10;
    }

    const qrSize = fields.qrCode ? (widthMm <= 52 ? 28 : widthMm >= 75 ? 44 : 34) : 0;
    const textW = fields.qrCode ? innerW - qrSize - 4 : innerW;

    if (fields.qrCode && item.qrToken) {
      const qrBuf = await renderQrPng(item.qrToken, { width: 140 });
      doc.image(qrBuf, pageW - pad - qrSize, y - 2, { width: qrSize, height: qrSize });
    }

    if (fields.productName) {
      doc
        .font('Helvetica-Bold')
        .fontSize(widthMm <= 52 ? 7 : 8.5)
        .fillColor('#111827')
        .text(item.productName, pad, y, { width: textW, lineBreak: false, ellipsis: true });
      y += widthMm <= 52 ? 8.5 : 10.5;
    }

    if (fields.sku) {
      doc
        .font('Helvetica')
        .fontSize(widthMm <= 52 ? 5.8 : 7)
        .fillColor('#374151')
        .text(`SKU: ${item.sku}`, pad, y, { width: textW });
      y += widthMm <= 52 ? 7.5 : 9;
    }

    const metaParts = [];
    if (fields.purity && item.purity) metaParts.push(item.purity);
    if (fields.weight && item.grossWeight !== undefined) {
      metaParts.push(`GW:${Number(item.grossWeight).toFixed(3)}g NW:${Number(item.netWeight).toFixed(3)}g`);
    }
    if (metaParts.length > 0) {
      doc
        .font('Helvetica-Bold')
        .fontSize(widthMm <= 52 ? 5.8 : 7)
        .fillColor('#1F2937')
        .text(metaParts.join(' | '), pad, y, { width: textW });
      y += widthMm <= 52 ? 7.5 : 9;
    }

    if (fields.huid && item.huid) {
      doc
        .font('Helvetica')
        .fontSize(5.8)
        .fillColor('#4B5563')
        .text(`HUID: ${item.huid}`, pad, y, { width: textW });
      y += 7.5;
    }

    if (fields.sellingPrice && item.sellingPrice !== undefined) {
      doc
        .font('Helvetica-Bold')
        .fontSize(widthMm <= 52 ? 6.5 : 8)
        .fillColor('#065F46')
        .text(`MRP: Rs.${Number(item.sellingPrice).toLocaleString('en-IN')}`, pad, y, { width: textW });
      y += widthMm <= 52 ? 8 : 10;
    }

    if (fields.barcode && item.barcodeValue) {
      const bcBuf = await renderBarcodePng(item.barcodeValue, item.barcodeFormat || 'CODE128', {
        scale: 2,
        height: widthMm <= 52 ? 7 : 9,
        textsize: 7,
      });
      const bcTop = Math.max(y + 1, pageH - (widthMm <= 52 ? 22 : 28));
      const bcHeight = pageH - bcTop - 4;
      if (bcHeight > 10) {
        doc.image(bcBuf, pad, bcTop, {
          fit: [innerW, bcHeight],
          align: 'center',
        });
      }
    }
  }

  doc.end();
  return donePromise;
};
