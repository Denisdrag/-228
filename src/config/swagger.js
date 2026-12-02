const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'Food Delivery API',
    version: '1.0.0',
    description: 'REST API для сервиса доставки еды (рестораны, меню, заказы, JWT-авторизация)',
  },
  servers: [{ url: '/api' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          email: { type: 'string', example: 'owner@mail.ru' },
          name: { type: 'string', example: 'Денис' },
          role: { type: 'string', enum: ['CUSTOMER', 'RESTAURANT_OWNER', 'ADMIN'] },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: {
          user: { $ref: '#/components/schemas/User' },
          accessToken: { type: 'string' },
          refreshToken: { type: 'string' },
        },
      },
      Restaurant: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Кавказский дворик' },
          description: { type: 'string', example: 'Традиционная кухня' },
          cuisine: { type: 'string', example: 'Кавказская' },
          address: { type: 'string', example: 'ул. Пушкинская, 10' },
          ownerId: { type: 'integer', example: 1 },
        },
      },
      Dish: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Хинкали с говядиной (3 шт)' },
          description: { type: 'string', example: 'Сочные хинкали со специями' },
          price: { type: 'number', example: 350 },
          category: { type: 'string', example: 'Горячее' },
          isAvailable: { type: 'boolean', example: true },
          restaurantId: { type: 'integer', example: 1 },
        },
      },
      Order: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          status: { type: 'string', enum: ['PENDING', 'PREPARING', 'DELIVERING', 'COMPLETED', 'CANCELLED'] },
          totalPrice: { type: 'number', example: 700 },
          deliveryAddress: { type: 'string', example: 'с. Чалтырь, ул. Ленина, 5' },
          userId: { type: 'integer', example: 2 },
          restaurantId: { type: 'integer', example: 1 },
        },
      },
      Error: {
        type: 'object',
        properties: {
          message: { type: 'string' },
        },
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Регистрация нового пользователя',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password', 'name'],
                properties: {
                  email: { type: 'string', example: 'owner@test.ru' },
                  password: { type: 'string', example: '123456' },
                  name: { type: 'string', example: 'Иван' },
                  role: { type: 'string', enum: ['CUSTOMER', 'RESTAURANT_OWNER', 'ADMIN'], example: 'RESTAURANT_OWNER' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Успешная регистрация', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } } },
          409: { description: 'Email уже занят' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Авторизация пользователя',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'owner@test.ru' },
                  password: { type: 'string', example: '123456' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Успешный вход', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } } },
          401: { description: 'Неверные данные' },
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Обновление пары access/refresh токенов',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refreshToken'],
                properties: { refreshToken: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          200: { description: 'Новые токены' },
          403: { description: 'Невалидный refresh токен' },
        },
      },
    },
    '/restaurants': {
      get: {
        tags: ['Restaurants'],
        summary: 'Список ресторанов (фильтрация и пагинация)',
        parameters: [
          { name: 'cuisine', in: 'query', schema: { type: 'string' }, description: 'Фильтр по кухне' },
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Поиск по названию' },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: { 200: { description: 'Список ресторанов' } },
      },
      post: {
        tags: ['Restaurants'],
        summary: 'Создать ресторан (только RESTAURANT_OWNER или ADMIN)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'cuisine', 'address'],
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  cuisine: { type: 'string' },
                  address: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Создано', content: { 'application/json': { schema: { $ref: '#/components/schemas/Restaurant' } } } },
          403: { description: 'Недостаточно прав' },
        },
      },
    },
    '/restaurants/{id}': {
      get: {
        tags: ['Restaurants'],
        summary: 'Получить ресторан по ID',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Данные ресторана' }, 404: { description: 'Не найдено' } },
      },
      patch: {
        tags: ['Restaurants'],
        summary: 'Обновить ресторан (только владелец или ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Restaurant' } } } },
        responses: { 200: { description: 'Обновлено' }, 403: { description: 'Не владелец' } },
      },
      delete: {
        tags: ['Restaurants'],
        summary: 'Удалить ресторан (только владелец или ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Удалено' }, 403: { description: 'Не владелец' } },
      },
    },
    '/dishes': {
      get: {
        tags: ['Dishes'],
        summary: 'Список блюд (фильтрация и пагинация)',
        parameters: [
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'restaurantId', in: 'query', schema: { type: 'integer' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: { 200: { description: 'Список блюд' } },
      },
      post: {
        tags: ['Dishes'],
        summary: 'Добавить блюдо в свой ресторан',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'price', 'category', 'restaurantId'],
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  price: { type: 'number' },
                  category: { type: 'string' },
                  restaurantId: { type: 'integer' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Блюдо добавлено', content: { 'application/json': { schema: { $ref: '#/components/schemas/Dish' } } } },
          403: { description: 'Не владелец ресторана' },
        },
      },
    },
    '/dishes/{id}': {
      get: {
        tags: ['Dishes'],
        summary: 'Получить блюдо по ID',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Блюдо' }, 404: { description: 'Не найдено' } },
      },
      patch: {
        tags: ['Dishes'],
        summary: 'Обновить блюдо (только владелец ресторана или ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Dish' } } } },
        responses: { 200: { description: 'Обновлено' }, 403: { description: 'Нет прав' } },
      },
      delete: {
        tags: ['Dishes'],
        summary: 'Удалить блюдо (только владелец ресторана или ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Удалено' }, 403: { description: 'Нет прав' } },
      },
    },
    '/orders': {
      get: {
        tags: ['Orders'],
        summary: 'Получить свои заказы',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Список заказов' } },
      },
      post: {
        tags: ['Orders'],
        summary: 'Оформить заказ',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['restaurantId', 'deliveryAddress', 'items'],
                properties: {
                  restaurantId: { type: 'integer', example: 1 },
                  deliveryAddress: { type: 'string', example: 'ул. Садовая, 12' },
                  items: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        dishId: { type: 'integer', example: 1 },
                        quantity: { type: 'integer', example: 2 },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Заказ оформлен', content: { 'application/json': { schema: { $ref: '#/components/schemas/Order' } } } },
        },
      },
    },
    '/orders/{id}': {
      get: {
        tags: ['Orders'],
        summary: 'Получить заказ по ID (только автор заказа, владелец ресторана или ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Детали заказа' }, 403: { description: 'Чужой заказ' } },
      },
    },
  },
};

module.exports = swaggerDocument;
