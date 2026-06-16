# Webhook Hub

## Быстрый старт

```bash
# 1. API
cd api
cp .env.example .env
npm install
npm run dev

# 2. Mock subscriber
cd mock-subscriber
npm install
npm start

# 3. Web
cd web
cp .env.local .env
npm install
npm run dev
```


## Тестирование через Postman

В корне проекта есть конфиг для импорта `Webhook HUB.postman_collection.json`

1. Импортируйте JSON в Postman
2. Выполните запрос `API Sources` → получите `sourceId`
3. Скопируйте `sourceId`
4. Выполните запрос `Webhook With ID` → подставив `sourceId` в URL
5. Выполните запрос `API Events` → увидите список событий
6. Скопируйте `eventId` из списка
7. Выполните запрос `API Event By ID` → детали события
8. Выполните запрос `API Event Retry` → ручной retry


## Что можно улучшить в дальнейшем
1. Интерфейс в вебе
2. Базы данных вместо JSON файлов
3. Избавиться от setTimeout
4. CORS с ограничениями
5. Логирование, для понимания ошибок в проекте
