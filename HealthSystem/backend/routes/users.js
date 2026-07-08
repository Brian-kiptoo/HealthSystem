const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { verifyToken, verifyRole } = require('../middleware/auth');

// Public routes
router.post('/register', userController.register);
router.post('/login', userController.login);
router.post('/register-doctor', verifyToken, verifyRole(['admin']), userController.registerDoctor);
router.post('/register-nurse', verifyToken, verifyRole(['admin']), userController.registerNurse);
router.put('/:id/approve', verifyToken, verifyRole(['admin']), userController.approveUser);
router.get('/', verifyToken, verifyRole(['admin']), userController.getAllUsers);
// Admin: get users with patient role
router.get('/patients', verifyToken, verifyRole(['admin']), userController.getPatientUsers);

module.exports = router;
