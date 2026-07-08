const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { verifyToken, verifyRole } = require('../middleware/auth');

// record a payment (patient or admin)
router.post('/pay', verifyToken, paymentController.recordPayment);

// get current patient's payment status
router.get('/me/status', verifyToken, verifyRole(['patient']), paymentController.getMyPaymentStatus);

module.exports = router;
