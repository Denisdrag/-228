const router = require('express').Router();
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const {
  getAllRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
} = require('../controllers/restaurant.controller');

router.get('/', getAllRestaurants);
router.get('/:id', getRestaurantById);
router.post('/', authenticate, authorizeRoles('RESTAURANT_OWNER', 'ADMIN'), createRestaurant);
router.patch('/:id', authenticate, authorizeRoles('RESTAURANT_OWNER', 'ADMIN'), updateRestaurant);
router.delete('/:id', authenticate, authorizeRoles('RESTAURANT_OWNER', 'ADMIN'), deleteRestaurant);

module.exports = router;
