# OPG Gift Sync Server (APK ↔ Telegram Web)

Лёгкий сервер без внешних зависимостей для синхронизации подарков и NFT между Android APK модом и Telegram Web модом.

## Локальный запуск
```bash
node server.mjs
```
Сервер запустится на `http://localhost:8787` (дашборд — `GET /`).

## Как выложить на GitHub + бесплатный хостинг (Render / Railway)
1. Создай репозиторий на GitHub и загрузи в него файлы из этой папки (`package.json`, `server.mjs`, `index.html`, `README.md`).
2. Зайди на [Render](https://render.com) → **New Web Service** → подключи этот GitHub-репозиторий.
3. Укажи:
   - **Build Command**: *(пусто)*
   - **Start Command**: `node server.mjs`
4. Скопируй выданный URL (например `https://opg-sync.onrender.com`) и вставь его в Telegram Web: **Настройки → Мод → Сервер синхронизации**.

## Контракт API для Android APK мода
- `POST /api/gifts/send`
  ```json
  {
    "fromUserId": "123456",
    "fromName": "Alex",
    "fromUsername": "alex",
    "toUserId": "987654",
    "toUsername": "friend",
    "gift": { "type": "starGiftUnique", "id": "...", "title": "...", "attributes": [] },
    "message": { "text": "Привет!", "entities": [] },
    "date": 1735280000
  }
  ```
- `GET /api/gifts/inbox?userId=987654&username=friend` — возвращает `{ "gifts": [...] }`.
- `GET /api/health` — проверка доступности.
