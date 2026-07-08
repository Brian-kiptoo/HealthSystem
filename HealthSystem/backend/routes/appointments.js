const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const { verifyToken, verifyRole } = require('../middleware/auth');

// Public - get all
router.get('/', appointmentController.getAllAppointments);

// Protected routes
router.post('/', verifyToken, appointmentController.createAppointment);
router.get('/patient/:patientId', verifyToken, appointmentController.getAppointmentsByPatient);
router.get('/doctor/:doctorId', verifyToken, appointmentController.getAppointmentsByDoctor);
router.get('/nurse/:nurseId', verifyToken, appointmentController.getAppointmentsByNurse);
router.put('/:id/status', verifyToken, verifyRole(['admin', 'doctor', 'receptionist']), appointmentController.updateAppointmentStatus);
router.delete('/:id', verifyToken, verifyRole(['admin', 'receptionist']), appointmentController.deleteAppointment);

module.exports = router;
