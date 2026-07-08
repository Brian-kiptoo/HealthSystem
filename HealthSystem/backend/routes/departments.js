const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/departmentController');
const { verifyToken, verifyRole } = require('../middleware/auth');

// Public - get all
router.get('/', departmentController.getAllDepartments);
router.get('/:id', departmentController.getDepartmentById);

// Protected routes - admin only
router.post('/', verifyToken, verifyRole(['admin']), departmentController.createDepartment);
router.put('/:id', verifyToken, verifyRole(['admin']), departmentController.updateDepartment);
router.delete('/:id', verifyToken, verifyRole(['admin']), departmentController.deleteDepartment);

module.exports = router;
