const prisma = require('../config/prisma');

const getAllRestaurants = async (req, res, next) => {
  try {
    const { cuisine, search, page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {};
    if (cuisine) {
      where.cuisine = { contains: cuisine, mode: 'insensitive' };
    }
    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }

    const [items, total] = await Promise.all([
      prisma.restaurant.findMany({
        where,
        skip,
        take: Number(limit),
        include: { owner: { select: { id: true, name: true, email: true } } },
        orderBy: { id: 'asc' },
      }),
      prisma.restaurant.count({ where }),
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

const getRestaurantById = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const restaurant = await prisma.restaurant.findUnique({
      where: { id },
      include: { dishes: true },
    });

    if (!restaurant) {
      return res.status(404).json({ message: 'Ресторан не найден' });
    }
    res.json(restaurant);
  } catch (err) {
    next(err);
  }
};

const createRestaurant = async (req, res, next) => {
  try {
    const { name, description, cuisine, address } = req.body;
    if (!name || !cuisine || !address) {
      return res.status(400).json({ message: 'Поля name, cuisine и address обязательны' });
    }

    const restaurant = await prisma.restaurant.create({
      data: {
        name,
        description,
        cuisine,
        address,
        ownerId: req.user.id,
      },
    });

    res.status(201).json(restaurant);
  } catch (err) {
    next(err);
  }
};

const updateRestaurant = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const restaurant = await prisma.restaurant.findUnique({ where: { id } });

    if (!restaurant) {
      return res.status(404).json({ message: 'Ресторан не найден' });
    }

    if (restaurant.ownerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Вы не владелец этого ресторана' });
    }

    const updated = await prisma.restaurant.update({
      where: { id },
      data: req.body,
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

const deleteRestaurant = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const restaurant = await prisma.restaurant.findUnique({ where: { id } });

    if (!restaurant) {
      return res.status(404).json({ message: 'Ресторан не найден' });
    }

    if (restaurant.ownerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Вы не владелец этого ресторана' });
    }

    await prisma.restaurant.delete({ where: { id } });
    res.json({ message: 'Ресторан удалён' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
};
