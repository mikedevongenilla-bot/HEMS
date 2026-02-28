const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

(async () => {
  try {
    const form = new FormData();
    form.append('quantityDelivered', '1');
    form.append('supplierRemarks', 'Test from node script');
    form.append('document', fs.createReadStream('client/sample-document.txt'));

    const res = await axios.post('http://localhost:5000/api/order-requests/64e9fec5-012a-41f6-be49-52e97acf3957/deliver', form, {
      headers: form.getHeaders(),
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });

    console.log('Status:', res.status);
    console.log('Data:', res.data);
  } catch (err) {
    if (err.response) {
      console.error('Response status:', err.response.status);
      console.error('Response data:', err.response.data);
    } else {
      console.error('Error:', err.message);
    }
    process.exit(1);
  }
})();
