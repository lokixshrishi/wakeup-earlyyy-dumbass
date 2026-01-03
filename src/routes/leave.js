const express = require('express');
const LeaveController = require('../controllers/leaveController');
const { authenticateToken, requireEmployee } = require('../middleware/auth');
const { validate, leaveRequestSchema } = require('../middleware/validation');

const router = express.Router();

// All leave routes require authentication
router.use(authenticateToken);
router.use(requireEmployee);

// Employee leave actions
router.post('/apply', validate(leaveRequestSchema), LeaveController.applyLeave);
router.get('/my-requests', LeaveController.getMyRequests);

module.exports = router;