export const calculateJewelleryPricing = ({
  netWeight,
  metalRatePerGram,
  makingChargesType = 'per_gram',
  makingChargesValue = 0,
  wastagePercent = 0,
  gstPercent = 3,
  discount = 0,
  quantity = 1,
}) => {
  const nw = Number(netWeight) || 0;
  const rate = Number(metalRatePerGram) || 0;
  const qty = Number(quantity) || 1;

  const metalValue = round2(nw * rate);

  let makingCharges = 0;
  if (makingChargesType === 'per_gram') {
    makingCharges = round2(nw * (Number(makingChargesValue) || 0));
  } else if (makingChargesType === 'percent') {
    makingCharges = round2(metalValue * ((Number(makingChargesValue) || 0) / 100));
  } else {
    makingCharges = round2(Number(makingChargesValue) || 0);
  }

  const wastageAmount = round2(metalValue * ((Number(wastagePercent) || 0) / 100));
  const unitSellingPrice = round2(metalValue + makingCharges + wastageAmount);

  const grossLine = round2(unitSellingPrice * qty);
  const disc = round2(Math.min(Number(discount) || 0, grossLine));
  const taxableAmount = round2(grossLine - disc);
  const gstAmount = round2(taxableAmount * ((Number(gstPercent) || 0) / 100));
  const lineTotal = round2(taxableAmount + gstAmount);

  return {
    metalValue,
    makingCharges,
    wastageAmount,
    unitSellingPrice,
    taxableAmount,
    gstAmount,
    lineTotal,
  };
};

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
