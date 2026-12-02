# Food Delivery API

Backend-сервис для заказа и доставки еды на базе **Node.js**, **Express**, **PostgreSQL** и **Prisma ORM**.

## Функциональность
- **Связанные модели БД:** `User`, `Restaurant`, `Dish`, `Order` (+ `OrderItem`).
- **Аутентификация:** регистрация, вход и обновление пары `access` / `refresh` JWT-токенов.
- **Ролевая модель и проверка владельца:** роли `CUSTOMER`, `RESTAURANT_OWNER`, `ADMIN`. Редактировать или удалять ресторан и его блюда может только владелец ресторана или администратор; просматривать заказ — только заказчик, владелец ресторана или администратор.
- **Фильтрация и пагинация:** в списках ресторанов и блюд (`page`, `limit`, `cuisine`, `search`, `category`, `restaurantId`, `maxPrice`).
- **Swagger UI:** интерактивная документация по адресу `/api/docs`.

## Запуск через Docker Compose
```bash
docker compose up --build -d
```
После запуска:
- API доступно на `http://localhost:3000`
- Swagger UI доступен на `http://localhost:3000/api/docs`

## Локальный запуск и тесты
```bash
npm install
npx prisma db push
npm run dev
```
Запуск тестов (требуется запущенная PostgreSQL):
```bash
npm test
```

## Список эндпоинтов
### Auth
- `POST /api/auth/register` — регистрация пользователя
- `POST /api/auth/login` — вход и получение токенов
- `POST /api/auth/refresh` — обновление токенов

### Restaurants (CRUD)
- `GET /api/restaurants` — список ресторанов (фильтрация + пагинация)
- `GET /api/restaurants/:id` — ресторан по ID с меню
- `POST /api/restaurants` — создать ресторан (`RESTAURANT_OWNER`, `ADMIN`)
- `PATCH /api/restaurants/:id` — обновить ресторан (владелец / `ADMIN`)
- `DELETE /api/restaurants/:id` — удалить ресторан (владелец / `ADMIN`)

### Dishes (CRUD)
- `GET /api/dishes` — список блюд (фильтрация + пагинация)
- `GET /api/dishes/:id` — блюдо по ID
- `POST /api/dishes` — добавить блюдо в ресторан (владелец / `ADMIN`)
- `PATCH /api/dishes/:id` — обновить блюдо (владелец / `ADMIN`)
- `DELETE /api/dishes/:id` — удалить блюдо (владелец / `ADMIN`)

### Orders
- `POST /api/orders` — оформить заказ (авторизованный пользователь)
- `GET /api/orders` — список заказов текущего пользователя
- `GET /api/orders/:id` — детали заказа (автор заказа / владелец ресторана / `ADMIN`)
