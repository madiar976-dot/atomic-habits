# Публикация

- Сайт: GitHub Pages, https://madiar976-dot.github.io/atomic-habits/ (ветка `gh-pages`)
- Данные и вход: Firebase, проект `atomnye-privychki-3633`, бесплатный тариф, база во Франкфурте
- Рассылка напоминаний: Google Apps Script, код в `reminders/`
- Секретных ключей в проекте нет

```
npm run deploy                             # обновить сайт
firebase.cmd deploy --only firestore:rules # обновить правила доступа
```

Вход через Google возвращает на адрес сайта, поэтому при смене адреса его нужно добавить в двух местах:

- Google Cloud → Google Auth Platform → Clients → Web client → Authorized redirect URIs
- Firebase → Authentication → Settings → Authorized domains

При публикации файлы прошлой версии удаляются. Открытое старое приложение само
перезапускается в новой версии (`src/lib/update.js`).
