const router = require('express').Router();
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const {
  getAllDishes,
  getDishById,
  createDish,
  updateDish,
  deleteDish,
} = require('../controllers/dish.controller');

router.get('/', getAllDishes);
router.get('/:id', getDishById);
router.post('/', authenticate, authorizeRoles('RESTAURANT_OWNER', 'ADMIN'), createDish);
router.patch('/:id', authenticate, authorizeRoles('RESTAURANT_OWNER', 'ADMIN'), updateDish);
router.delete('/:id', authenticate, authorizeRoles('RESTAURANT_OWNER', 'ADMIN'), deleteDish);

module.exports = router;
