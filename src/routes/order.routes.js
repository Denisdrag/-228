const router = require('express').Router();
const { authenticate } = require('../middleware/auth.middleware');
const { createOrder, getMyOrders, getOrderById } = require('../controllers/order.controller');

router.post('/', authenticate, createOrder);
router.get('/', authenticate, getMyOrders);
router.get('/:id', authenticate, getOrderById);

module.exports = router;
