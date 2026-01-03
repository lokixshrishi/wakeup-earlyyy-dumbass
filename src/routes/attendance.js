const express = require('express');
const AttendanceController = require('../controllers/attendanceController');
const { authenticateToken, requireEmployee } = require('../middleware/auth');

const router = express.Router();

// All attendance routes require authentication
router.use(authenticateToken);
router.use(requireEmployee);

// Employee attendance actions
router.post('/check-in', AttendanceController.checkIn);
router.post('/check-out', AttendanceController.checkOut);
router.get('/my-records', AttendanceController.getMyRecords);
router.get('/today-status', AttendanceController.getTodayStatus);

module.exports = router;