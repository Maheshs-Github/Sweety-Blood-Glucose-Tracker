const express = require('express');
const requireAuth = require('../middleware/auth');
const reportsController = require('../controllers/reports.controller');

const router = express.Router();

router.use(requireAuth);

router.get('/daily', reportsController.daily);
router.get('/month-to-date', reportsController.monthToDate);
router.get('/monthly', reportsController.monthly);

module.exports = router;

