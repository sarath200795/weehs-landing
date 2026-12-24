/* WE EHS payment configuration
   ---------------------------------------------------------------------------
   Monthly INR prices below are confirmed.

   products[slug].priceLabel  shown on the catalogue and /pay
   products[slug].amount      monthly amount in INR
   upi.id                     UPI VPA
   upi.payeeName              name shown beside the UPI ID
   upi.qrImage                path to the cropped UPI QR image
   bank.*                     NEFT / IMPS / RTGS settlement details.
                              Leave blank until account numbers are supplied.
                              /pay then shows invoice-request copy and hides
                              the bank copy buttons. Do not invent account data.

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
    id: '7457006625@yescred',
    payeeName: 'WE EHS (Sarath chandra)',
    qrImage: 'assets/img/upi-qr.png'
  },
  bank: {
    accountName: '',
    accountNumber: '',
    ifsc: '',
    bankName: '',
    branch: ''
  }
};
