const prisma = require('../config/prisma');

const getAllDishes = async (req, res, next) => {
  try {
    const { category, restaurantId, maxPrice, page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {};
    if (category) where.category = { contains: category, mode: 'insensitive' };
    if (restaurantId) where.restaurantId = Number(restaurantId);
    if (maxPrice) where.price = { lte: Number(maxPrice) };

    const [items, total] = await Promise.all([
      prisma.dish.findMany({
        where,
        skip,
        take: Number(limit),
        include: { restaurant: { select: { id: true, name: true } } },
        orderBy: { id: 'asc' },
      }),
      prisma.dish.count({ where }),
    ]);

    res.json({
      data: items,
      meta: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

const getDishById = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const dish = await prisma.dish.findUnique({
      where: { id },
      include: { restaurant: true },
    });

    if (!dish) {
      return res.status(404).json({ message: 'Блюдо не найдено' });
    }
    res.json(dish);
  } catch (err) {
    next(err);
  }
};

const createDish = async (req, res, next) => {
  try {
    const { name, description, price, category, restaurantId, isAvailable } = req.body;
    if (!name || price === undefined || !category || !restaurantId) {
      return res.status(400).json({ message: 'Обязательны поля: name, price, category, restaurantId' });
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: Number(restaurantId) },
    });
    if (!restaurant) {
      return res.status(404).json({ message: 'Указанный ресторан не найден' });
    }

    if (restaurant.ownerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Можно добавлять блюда только в свой ресторан' });
    }

    const dish = await prisma.dish.create({
      data: {
        name,
        description,
        price: Number(price),
        category,
        isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
        restaurantId: Number(restaurantId),
      },
    });

    res.status(201).json(dish);
  } catch (err) {
    next(err);
  }
};

const updateDish = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const dish = await prisma.dish.findUnique({
      where: { id },
      include: { restaurant: true },
    });

    if (!dish) {
      return res.status(404).json({ message: 'Блюдо не найдено' });
    }

    if (dish.restaurant.ownerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Вы не владелец ресторана этого блюда' });
    }

    const updated = await prisma.dish.update({
      where: { id },
      data: req.body,
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

const deleteDish = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const dish = await prisma.dish.findUnique({
      where: { id },
      include: { restaurant: true },
    });

    if (!dish) {
      return res.status(404).json({ message: 'Блюдо не найдено' });
    }

    if (dish.restaurant.ownerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Вы не владелец ресторана этого блюда' });
    }

    await prisma.dish.delete({ where: { id } });
    res.json({ message: 'Блюдо удалено' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllDishes,
  getDishById,
  createDish,
  updateDish,
  deleteDish,
};
