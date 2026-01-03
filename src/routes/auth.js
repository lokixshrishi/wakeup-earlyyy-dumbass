const express = require('express');
const AuthController = require('../controllers/authController');
const { validate, loginSchema, signupSchema } = require('../middleware/validation');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.post('/login', validate(loginSchema), AuthController.login);
router.post('/signup', validate(signupSchema), AuthController.signup);

// Protected routes
router.post('/logout', authenticateToken, AuthController.logout);
router.get('/profile', authenticateToken, AuthController.profile);

module.exports = router;