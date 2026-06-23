# Webhook Hub

Система приёма webhook'ов с повторными попытками доставки и панелью мониторинга.

## Быстрый старт

### Запуск всех сервисов в одном терминале

```bash
npm install
npm run init
npm run dev
```
## Сервисы будут доступны по адресам:

API: http://localhost:4002

Web панель: http://localhost:3000

Mock-подписчик: http://localhost:5001

## Пошаговый запуск (отдельные терминалы)

### 1. API
````bash
cd api
cp .env.example .env
npm install
npm run dev
````

# 2. Mock подписчик
````bash
cd mock-subscriber
npm install
npm start
````

# 3. Web панель
````bash
cd web
cp .env.example .env
npm install
npm run dev
````

## Запуск тестов
### Все тесты
```bash
npm run test
```

### Тесты по отдельности
```bash 
# API
cd api
npm test

# Mock подписчик
cd mock-subscriber
npm test

# Web панель
cd web
npm test
```


## Тестирование через Postman
### В корне проекта есть конфиг для импорта Webhook ```HUB.postman_collection.json```

1. Импортируйте JSON в Postman
2. Выполните запрос ```API Sources``` → получите ```sourceId```
3. Скопируйте ```sourceId```
4. Выполните запрос ```Webhook With ID``` → подставив ```sourceId``` в URL
5. Выполните запрос ```API Events``` → увидите список событий
6. Скопируйте ```eventId``` из списка
7. Выполните запрос ```API Event By ID``` → детали события
7. Выполните запрос ```API Event Retry``` → ручной retry
