# Сайт ремонтной компании с админ-панелью

- `public/`: сайт (`index.html`) и панель управления (`admin.html`)
- `server.js`: сервер без зависимостей, нужен Node.js 20 или новее
- `data/`: создаётся при запуске. Здесь все изменения: тексты, цены, фото, заявки, пароль. **Делайте резервную копию этой папки.**

## Запуск

```
ADMIN_PASSWORD='свой пароль от 12 символов' node server.js
```

Сайт: `http://localhost:3000`, панель: `http://localhost:3000/admin.html`.
Пароль из переменной нужен только при первом запуске, потом он меняется в панели. Забыли пароль: удалите `data/auth.json` и запустите с новым `ADMIN_PASSWORD`.

| Переменная | Зачем |
| --- | --- |
| `PORT` | порт, по умолчанию 3000 |
| `DATA_DIR` | другая папка для данных (например, постоянный диск хостинга) |
| `SECURE=1` | обязательно, когда сайт открыт по HTTPS |
| `TRUST_PROXY=1` | если сервер стоит за nginx или другим прокси |
| `TG_TOKEN`, `TG_CHAT` | дублировать заявки в Telegram |

Хостинг должен запускать Node.js и хранить папку `data/` между перезапусками. Обычный хостинг только для файлов не подойдёт: панель на нём не сохранит изменения.

Проверка: `npm test`.

## Designs

Three designs share the same content and scripts and are switched in the panel («Главный экран»): `index.html` (wine), `dark.html` (black and yellow), `red.html` (black and red). `red.css` loads after `dark.css`, which loads after `style.css`.
