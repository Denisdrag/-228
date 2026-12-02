const prisma = require('../config/prisma');

const createOrder = async (req, res, next) => {
  try {
    const { restaurantId, deliveryAddress, items } = req.body;
    if (!restaurantId || !deliveryAddress || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Передайте restaurantId, deliveryAddress и непустой массив items' });
    }

    const dishIds = items.map((i) => Number(i.dishId));
    const dishes = await prisma.dish.findMany({
      where: { id: { in: dishIds }, restaurantId: Number(restaurantId) },
    });

    if (dishes.length !== dishIds.length) {
      return res.status(400).json({ message: 'Некоторые блюда не найдены в этом ресторане' });
    }

    let totalPrice = 0;
    const orderItemsData = items.map((item) => {
      const dish = dishes.find((d) => d.id === Number(item.dishId));
      const qty = Number(item.quantity) || 1;
      totalPrice += dish.price * qty;
      return {
        dishId: dish.id,
        quantity: qty,
        price: dish.price,
      };
    });

    const order = await prisma.order.create({
      data: {
        userId: req.user.id,
        restaurantId: Number(restaurantId),
        deliveryAddress,
        totalPrice,
        items: { create: orderItemsData },
      },
      include: { items: { include: { dish: true } } },
    });

    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
};

const getMyOrders = async (req, res, next) => {
  try {
    const where = req.user.role === 'ADMIN' ? {} : { userId: req.user.id };
    const orders = await prisma.order.findMany({
      where,
      include: {
        restaurant: { select: { id: true, name: true } },
        items: { include: { dish: { select: { id: true, name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders);
  } catch (err) {
    next(err);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const order = await prisma.order.findUnique({
      where: { id },
      include: { restaurant: true, items: { include: { dish: true } } },
    });

    if (!order) {
      return res.status(404).json({ message: 'Заказ не найден' });
    }

    const isCustomer = order.userId === req.user.id;
    const isRestaurantOwner = order.restaurant.ownerId === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isCustomer && !isRestaurantOwner && !isAdmin) {
      return res.status(403).json({ message: 'Нет доступа к чужому заказу' });
    }

    res.json(order);
  } catch (err) {
    next(err);
  }
};

module.exports = { createOrder, getMyOrders, getOrderById };
