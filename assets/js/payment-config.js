/* WE EHS payment configuration
   ---------------------------------------------------------------------------
   Monthly INR prices below are confirmed. UPI and bank settlement details
   remain placeholders until they are supplied. Do not invent UPI IDs or
   bank account numbers.

   products[slug].priceLabel  shown on the catalogue and /pay
   products[slug].amount      monthly amount in INR
   upi.id                     UPI VPA, e.g. name@bank
   upi.qrImage                path to a QR image, e.g. 'assets/img/upi-qr.png'
   bank.*                     NEFT / IMPS / RTGS settlement details

   Product slugs must match assets/js/products.js:
     fire-marshal, hecp, permit-to-work, iso-45001-auditor, hira, ohs-suite
--------------------------------------------------------------------------- */
window.PAYMENT_CONFIG = {
  currency: 'INR',
  products: {
    'fire-marshal': {
      priceLabel: '₹5,000 / month',
      amount: 5000
    },
    'hecp': {
      priceLabel: '₹5,000 / month',
      amount: 5000
    },
    'permit-to-work': {
      priceLabel: '₹5,000 / month',
      amount: 5000
    },
    'iso-45001-auditor': {
      priceLabel: '₹5,000 / month',
      amount: 5000
    },
    'hira': {
      priceLabel: '₹5,000 / month',
      amount: 5000
    },
    'ohs-suite': {
      priceLabel: '₹25,000 / month',
      amount: 25000
    }
  },
  upi: {
    id: 'UPI ID pending setup',
    payeeName: 'WE EHS',
    qrImage: null
  },
  bank: {
    accountName: 'Account details pending setup',
    accountNumber: 'Account details pending setup',
    ifsc: 'Account details pending setup',
    bankName: 'Account details pending setup',
    branch: 'Account details pending setup'
  }
};
