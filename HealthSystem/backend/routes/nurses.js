const express = require('express');
const router = express.Router();
const nurseController = require('../controllers/nurseController');
const { verifyToken, verifyRole } = require('../middleware/auth');

// Public routes
router.get('/', nurseController.getAllNurses);
router.get('/department/:departmentId', nurseController.getNursesByDepartment);
router.get('/:id', nurseController.getNurseById);

// Protected routes - admin
router.put('/:id', verifyToken, verifyRole(['admin']), nurseController.updateNurse);
router.delete('/:id', verifyToken, verifyRole(['admin']), nurseController.deleteNurse);

module.exports = router;

