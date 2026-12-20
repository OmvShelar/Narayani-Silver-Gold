import crypto from 'crypto';

const METAL_CODES = {
  Gold: 'GOLD',
  Silver: 'SLVR',
  Platinum: 'PLAT',
  Diamond: 'DIAM',
};

const CATEGORY_CODES = {
  Ring: 'RNG',
  Chain: 'CHN',
  Necklace: 'NCK',
  Bangle: 'BNG',
  Bracelet: 'BRC',
  Earring: 'EAR',
  Pendant: 'PND',
  Coin: 'COIN',
  Anklet: 'ANK',
  Other: 'OTH',
};

export const generateProductId = (seq) => {
  return `NSG-PRD-${String(seq).padStart(4, '0')}`;
};

export const generateBaseSku = (metalType, category, seq) => {
  const m = METAL_CODES[metalType] || 'JEWL';
  const c = CATEGORY_CODES[category] || 'OTH';
  return `NSG-${m}-${c}-${String(seq).padStart(4, '0')}`;
};

export const generatePieceSku = (baseSku, pieceIndex) => {
  return `${baseSku}-P${String(pieceIndex).padStart(3, '0')}`;
};

export const generateInternalRef = () => {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const year = new Date().getFullYear();
  return `INT-${year}-${rand}`;
};

export const generateCode128Value = (pieceSku) => {
  // Clean uppercase alphanumeric for crisp Code 128 rendering
  return pieceSku.replace(/[^A-Z0-9-]/gi, '').toUpperCase();
};

export const computeEan13CheckDigit = (twelveDigits) => {
  const digits = String(twelveDigits).replace(/\D/g, '').slice(0, 12).padStart(12, '0');
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const num = parseInt(digits[i], 10);
    sum += i % 2 === 0 ? num : num * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return `${digits}${check}`;
};

export const generateEan13Value = (numericSeed) => {
  // Prefix 890 (India GS1 prefix) + 9 digits
  const body = String(numericSeed).replace(/\D/g, '').slice(-9).padStart(9, '0');
  return computeEan13CheckDigit(`890${body}`);
};

export const generateOpaqueQrToken = () => {
  const randomPart = crypto.randomBytes(8).toString('hex').toUpperCase();
  const token = `NSGQR-${randomPart}`;
  const secret = process.env.QR_HMAC_SECRET || 'nsg_qr_opaque_hmac_secret_2026';
  const signature = crypto.createHmac('sha256', secret).update(token).digest('hex');
  return { token, signature };
};

export const verifyQrSignature = (token, signature) => {
  const secret = process.env.QR_HMAC_SECRET || 'nsg_qr_opaque_hmac_secret_2026';
  const expected = crypto.createHmac('sha256', secret).update(token).digest('hex');
  return expected === signature;
};

export const generateDocNumber = (prefix) => {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
};
