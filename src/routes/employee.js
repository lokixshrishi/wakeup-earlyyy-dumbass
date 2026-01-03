const express = require('express');
const EmployeeController = require('../controllers/employeeController');
const { authenticateToken, requireEmployee } = require('../middleware/auth');
const { validate, employeeUpdateSchema } = require('../middleware/validation');

const router = express.Router();

// Employee routes - require authentication
router.use(authenticateToken);
router.use(requireEmployee);

// Employee profile management
router.get('/profile', EmployeeController.getProfile);
router.put('/profile', validate(employeeUpdateSchema), EmployeeController.updateProfile);
router.get('/dashboard', EmployeeController.getDashboard);

module.exports = router;