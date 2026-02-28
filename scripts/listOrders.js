const axios = require('axios');

(async () => {
  try {
    const res = await axios.get('http://localhost:5000/api/order-requests');
    console.log('Status:', res.status);
    console.log(JSON.stringify(res.data, null, 2));
  } catch (err) {
    console.error(err.message);
    if (err.response) console.error(err.response.data);
  }
})();
