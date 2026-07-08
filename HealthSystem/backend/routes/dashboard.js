const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { verifyToken, verifyRole } = require('../middleware/auth');

// Protected routes - admin and receptionist only
router.get('/stats', verifyToken, verifyRole(['admin', 'receptionist']), dashboardController.getDashboardStats);
router.get('/recent-appointments', verifyToken, verifyRole(['admin', 'receptionist']), dashboardController.getRecentAppointments);
router.get('/departments-summary', verifyToken, verifyRole(['admin', 'receptionist']), dashboardController.getDoctorsByDepartmentSummary);
router.get('/reports', verifyToken, verifyRole(['admin']), dashboardController.getReports);

module.exports = router;
