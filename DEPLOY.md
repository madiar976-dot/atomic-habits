# Публикация

- Сайт: GitHub Pages, https://madiar976-dot.github.io/atomic-habits/ (ветка `gh-pages`)
- Данные и вход: Firebase, проект `atomnye-privychki-3633`, бесплатный тариф, база во Франкфурте
- Рассылка напоминаний: Google Apps Script, код в `reminders/`
- Секретных ключей в проекте нет

```
npm run deploy                             # обновить сайт
firebase.cmd deploy --only firestore:rules # обновить правила доступа
```
