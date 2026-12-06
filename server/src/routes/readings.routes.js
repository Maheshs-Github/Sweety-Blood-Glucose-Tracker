const express = require('express');
const requireAuth = require('../middleware/auth');
const readingsController = require('../controllers/readings.controller');

const router = express.Router();

router.use(requireAuth);

router.post('/', readingsController.create);
router.get('/', readingsController.list);
router.get('/:id', readingsController.getOne);
router.put('/:id', readingsController.update);
router.delete('/:id', readingsController.remove);

module.exports = router;

