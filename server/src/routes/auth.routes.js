const express = require('express');
const authController = require('../controllers/auth.controller');
const requireAuth = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');

const router = express.Router();

const registerLimiter = createRateLimiter({
  prefix: 'auth:register',
  windowSeconds: 3600,
  maxRequests: 10,
  message: 'Too many registration attempts. Please try again later.',
});

const loginLimiter = createRateLimiter({
  prefix: 'auth:login',
  windowSeconds: 900,
  maxRequests: 10,
  message: 'Too many login attempts. Please try again in 15 minutes.',
});

router.post('/register', registerLimiter, authController.register);
router.post('/login', loginLimiter, authController.login);
router.get('/me', requireAuth, authController.me);

module.exports = router;

