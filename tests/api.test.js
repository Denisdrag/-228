const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');

let ownerToken;
let secondOwnerToken;
let customerToken;
let restaurantId;
let dishId;
let orderId;

beforeAll(async () => {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.dish.deleteMany();
  await prisma.restaurant.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Food Delivery API Integration Tests', () => {
  test('1. POST /api/auth/register — регистрация владельца ресторана', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'owner1@test.com',
      password: 'password123',
      name: 'Owner One',
      role: 'RESTAURANT_OWNER',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('accessToken');
    expect(res.body).toHaveProperty('refreshToken');
    expect(res.body.user.role).toBe('RESTAURANT_OWNER');
    ownerToken = res.body.accessToken;
  });

  test('2. POST /api/auth/register — регистрация покупателя и второго владельца', async () => {
    const resCustomer = await request(app).post('/api/auth/register').send({
      email: 'customer@test.com',
      password: 'password123',
      name: 'Customer One',
      role: 'CUSTOMER',
    });
    expect(resCustomer.statusCode).toBe(201);
    customerToken = resCustomer.body.accessToken;

    const resOwner2 = await request(app).post('/api/auth/register').send({
      email: 'owner2@test.com',
      password: 'password123',
      name: 'Owner Two',
      role: 'RESTAURANT_OWNER',
    });
    expect(resOwner2.statusCode).toBe(201);
    secondOwnerToken = resOwner2.body.accessToken;
  });

  test('3. POST /api/auth/login — успешная авторизация', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'owner1@test.com',
      password: 'password123',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('accessToken');
    ownerToken = res.body.accessToken;
  });

  test('4. POST /api/restaurants — запрет создания ресторана для роли CUSTOMER (403)', async () => {
    const res = await request(app)
      .post('/api/restaurants')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Forbidden Cafe',
        cuisine: 'Европейская',
        address: 'ул. Мира, 1',
      });

    expect(res.statusCode).toBe(403);
  });

  test('5. POST /api/restaurants — создание ресторана владельцем (201)', async () => {
    const res = await request(app)
      .post('/api/restaurants')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Бакинский бульвар',
        description: 'Шашлыки и люля-кебаб',
        cuisine: 'Кавказская',
        address: 'пр. Буденновский, 25',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.name).toBe('Бакинский бульвар');
    restaurantId = res.body.id;
  });

  test('6. PATCH /api/restaurants/:id — запрет редактирования чужого ресторана (403)', async () => {
    const res = await request(app)
      .patch(`/api/restaurants/${restaurantId}`)
      .set('Authorization', `Bearer ${secondOwnerToken}`)
      .send({ name: 'Чужое название' });

    expect(res.statusCode).toBe(403);
  });

  test('7. POST & PATCH /api/dishes — создание и редактирование блюда владельцем', async () => {
    const createRes = await request(app)
      .post('/api/dishes')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Люля-кебаб из баранины',
        price: 450,
        category: 'Мангал',
        restaurantId,
      });

    expect(createRes.statusCode).toBe(201);
    dishId = createRes.body.id;

    const patchRes = await request(app)
      .patch(`/api/dishes/${dishId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ price: 490 });

    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.price).toBe(490);
  });

  test('8. GET /api/dishes — фильтрация по категории и пагинация', async () => {
    const res = await request(app).get('/api/dishes?category=Мангал&page=1&limit=5');

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(1);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 5, total: 1 });
  });

  test('9. POST & GET /api/orders — создание заказа и защита от просмотра чужого заказа', async () => {
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        restaurantId,
        deliveryAddress: 'с. Чалтырь, ул. Ростовская, 14',
        items: [{ dishId, quantity: 2 }],
      });

    expect(orderRes.statusCode).toBe(201);
    expect(orderRes.body.totalPrice).toBe(980);
    orderId = orderRes.body.id;

    const forbiddenOrderRes = await request(app)
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${secondOwnerToken}`);

    expect(forbiddenOrderRes.statusCode).toBe(403);
  });

  test('10. DELETE /api/dishes/:id & /api/restaurants/:id — удаление ресурсов владельцем', async () => {
    const delDish = await request(app)
      .delete(`/api/dishes/${dishId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(delDish.statusCode).toBe(200);

    const delRest = await request(app)
      .delete(`/api/restaurants/${restaurantId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(delRest.statusCode).toBe(200);
  });
});
