# LevuvaCS Telegram Bot

Проект состоит из двух частей:

- `index.html`, `style.css`, `script.js` - Telegram Mini App для открытия CS2-кейсов.
- `bot.js` - Telegram-бот, который показывает кнопку запуска Mini App и принимает заявки на вывод.

Интерфейс Mini App сейчас на русском языке, валюта - доллары.

## Быстрый запуск

1. Установи зависимости:

```bash
npm install
```

2. Создай файл `.env` на основе `.env.example`:

```env
BOT_TOKEN=токен_из_BotFather
WEBAPP_URL=https://твой-публичный-домен
ADMIN_CHAT_ID=telegram_id_админа
```

3. Запусти бота:

```bash
npm start
```

4. Для локальной проверки вебчасти:

```bash
npm run dev:web
```

После этого страница будет доступна на `http://localhost:4173`.

## Как это работает

- В Telegram пользователь нажимает кнопку "Открыть LevuvaCS".
- Mini App хранит баланс, инвентарь, количество открытых кейсов и заявки в `localStorage` отдельно для каждого Telegram-пользователя.
- При создании заявки на вывод Mini App отправляет данные боту через `Telegram.WebApp.sendData`.
- Бот пересылает заявку в `ADMIN_CHAT_ID`, если этот параметр задан в `.env`.

## Важно

`BOT_TOKEN` не добавляй в репозиторий. Для реального запуска `WEBAPP_URL` должен быть HTTPS-адресом, потому что Telegram Mini App не работает у пользователей через локальный `localhost`.

