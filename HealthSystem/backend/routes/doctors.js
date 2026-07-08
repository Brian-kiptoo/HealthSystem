const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');
const { verifyToken, verifyRole } = require('../middleware/auth');

// Public routes
router.get('/', doctorController.getAllDoctors);
router.get('/department/:departmentId', doctorController.getDoctorsByDepartment);
router.get('/:id', doctorController.getDoctorById);

// Protected routes - admin and receptionist
router.post('/', verifyToken, verifyRole(['admin', 'receptionist']), doctorController.createDoctor);
router.put('/:id', verifyToken, verifyRole(['admin', 'doctor']), doctorController.updateDoctor);
router.delete('/:id', verifyToken, verifyRole(['admin']), doctorController.deleteDoctor);

module.exports = router;
