/* WE EHS payment configuration
   ---------------------------------------------------------------------------
   Fill this file when the commercial amounts and settlement details are ready.
   Do not invent prices, UPI IDs, or bank account numbers.

   products[slug].priceLabel  shown on the catalogue and /pay
   products[slug].amount      optional numeric amount in INR; leave null until confirmed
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
      priceLabel: 'Price to be confirmed',
      amount: null
    },
    'hecp': {
      priceLabel: 'Price to be confirmed',
      amount: null
    },
    'permit-to-work': {
      priceLabel: 'Price to be confirmed',
      amount: null
    },
    'iso-45001-auditor': {
      priceLabel: 'Price to be confirmed',
      amount: null
    },
    'hira': {
      priceLabel: 'Price to be confirmed',
      amount: null
    },
    'ohs-suite': {
      priceLabel: 'Price to be confirmed',
      amount: null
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
