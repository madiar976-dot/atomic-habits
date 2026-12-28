# Атомные привычки

Трекер привычек на React, Tailwind CSS и Lucide. Отметки хранятся в браузере, а после входа через Google
синхронизируются между устройствами через Firestore.

```
npm install
npm run dev      # http://localhost:5190
npm test
npm run deploy   # обновить сайт
```

- `src/lib/habits.js`: привычки, примеры, подсчёт голосов
- `src/lib/advice.js`, `advicePrompt.js`: подсказки ИИ (Gemini через Firebase AI Logic, только для аккаунтов из `testers`)
- `src/lib/schedule.js`: расписание, цель на неделю, вредные привычки, архив, серии, вехи, итоги
  (правило цепочки повторено в `reminders/Code.gs`, совпадение проверяют тесты)
- `src/lib/useHabits.js`, `cloud.js`, `merge.js`: синхронизация и слияние устройств
- `src/lib/redirect.js`: вход через страницу Google, без всплывающего окна
- `src/lib/push.js`, `public/sw.js`: напоминания на устройстве
- `reminders/`: рассылка напоминаний (Google Apps Script)
- `firestore.rules`: каждый видит только свои данные
