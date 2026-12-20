import dotenv from 'dotenv';
dotenv.config();

const BASE_URL = `http://localhost:${process.env.PORT || 5000}/api`;

const request = async (path, options = {}) => {
  const res = await fetch(`${BASE_URL}${path}`, options);
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/pdf')) {
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, pdfHeader: buf.subarray(0, 5).toString('utf8'), size: buf.length };
  }
  const data = await res.json();
  return { status: res.status, data };
};

const run = async () => {
  console.log('--- Starting E2E Verification ---');

  // 1. Health
  const health = await request('/health');
  console.log('1. Health:', health.status, health.data.status);

  // 2. Login Admin & Cashier
  const adminLogin = await request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@narayanijewels.com', password: 'Admin@123' }),
  });
  const adminToken = adminLogin.data.token;
  console.log('2a. Admin Login:', adminLogin.status, !!adminToken);

  const cashierLogin = await request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'cashier@narayanijewels.com', password: 'Cashier@123' }),
  });
  const cashierToken = cashierLogin.data.token;
  console.log('2b. Cashier Login:', cashierLogin.status, !!cashierToken);

  // 3. Fetch Inventory
  const invRes = await request('/inventory/items?status=available', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const availableItems = invRes.data.items;
  const individualItem = availableItems.find((i) => i.trackingType === 'individual');
  console.log('3. Available Items:', availableItems.length, 'Test Piece:', individualItem.pieceSku);

  // 4. Scanner Lookup (Role-based purchaseDetails check)
  const adminLookup = await request(`/scanner/lookup/${encodeURIComponent(individualItem.qrToken)}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const cashierLookup = await request(`/scanner/lookup/${encodeURIComponent(individualItem.qrToken)}`, {
    headers: { Authorization: `Bearer ${cashierToken}` },
  });
  console.log(
    '4. QR Lookup Security:',
    'Admin sees purchaseDetails:',
    !!adminLookup.data.item.purchaseDetails,
    '| Cashier sees purchaseDetails:',
    !!cashierLookup.data.item.purchaseDetails
  );

  // 5. Barcode PDF Print
  const pdfRes = await request('/barcodes/print', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ inventoryItemIds: [individualItem._id], copies: 1 }),
  });
  console.log('5. Barcode PDF Print:', pdfRes.status, pdfRes.pdfHeader, `${pdfRes.size} bytes`);

  // 6. POS Billing
  const billRes = await request('/billing/invoices', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cashierToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      customerName: 'E2E Test Customer',
      customerPhone: '9876543210',
      paymentMethod: 'upi',
      items: [{ inventoryItemId: individualItem._id, quantity: 1, discount: 0 }],
    }),
  });
  console.log('6a. POS Invoice Created:', billRes.status, billRes.data.invoice?.invoiceNo, 'Total:', billRes.data.invoice?.grandTotal);

  // 6b. Attempt double-sale of same individual piece
  const doubleBillRes = await request('/billing/invoices', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cashierToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      customerName: 'Duplicate Attempt',
      items: [{ inventoryItemId: individualItem._id, quantity: 1 }],
    }),
  });
  console.log('6b. Prevent Double-Sale:', doubleBillRes.status, doubleBillRes.data.error);

  // 7. Return & Inspection
  const retRes = await request('/returns', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cashierToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inventoryItemId: individualItem._id,
      scannedCode: individualItem.barcodeValue,
      condition: 'good',
      notes: 'E2E return test',
    }),
  });
  const returnId = retRes.data.returnRecord?._id;
  console.log('7a. Return Logged (pending inspection):', retRes.status, retRes.data.returnRecord?.returnNo);

  const inspectRes = await request(`/returns/${returnId}/inspect`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ decision: 'approved_restock', notes: 'E2E restock approved' }),
  });
  console.log('7b. Inspection Approved Restock:', inspectRes.status, inspectRes.data.returnRecord?.items?.[0]?.inspectionStatus);

  console.log('--- E2E Verification Complete ---');
};

run().catch((err) => {
  console.error('E2E failed:', err);
  process.exit(1);
});
