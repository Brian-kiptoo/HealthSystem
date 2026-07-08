const express = require('express');
const router = express.Router();
const patientController = require('../controllers/patientController');
const { verifyToken, verifyRole } = require('../middleware/auth');

// Public - get all
router.get('/', patientController.getAllPatients);

// Admin: list unattended/unassigned patients
router.get('/unassigned', verifyToken, verifyRole(['admin']), patientController.getUnassignedPatients);

// Admin: list users who don't yet have a patients profile
router.get('/unprofiled', verifyToken, verifyRole(['admin']), patientController.getUsersMissingPatientProfile);

// Get patients assigned to the logged-in doctor or nurse
router.get('/assigned', verifyToken, patientController.getAssignedPatients);

// Convenience: get assignment for current authenticated patient
router.get('/me/assignment', verifyToken, patientController.getAssignmentForCurrentPatient);
// Get the patient profile for the current authenticated user
router.get('/me', verifyToken, patientController.getMyPatientProfile);

// Get assignment for a specific patient (admin/doctor/nurse/patient)
router.get('/:id/assignment', verifyToken, patientController.getAssignmentByPatient);

// Doctor/Nurse: create medical record for a patient
router.post('/:id/medical_records', verifyToken, verifyRole(['doctor', 'nurse']), patientController.createMedicalRecord);

// Doctor: create prescription for a patient
router.post('/:id/prescriptions', verifyToken, verifyRole(['doctor']), patientController.createPrescription);

// List medical records and prescriptions for a patient
router.get('/:id/medical_records', verifyToken, patientController.getMedicalRecordsByPatient);
router.get('/:id/prescriptions', verifyToken, patientController.getPrescriptionsByPatient);

// Admin: assign doctor/nurse to patient
router.put('/:id/assign', verifyToken, verifyRole(['admin']), patientController.assignStaffToPatient);

// Get single patient by id (keep after specific routes to avoid accidental capture)
router.get('/:id', patientController.getPatientById);

// Protected routes
router.post('/', verifyToken, patientController.createPatient);
router.put('/:id', verifyToken, verifyRole(['admin', 'patient']), patientController.updatePatient);

module.exports = router;
