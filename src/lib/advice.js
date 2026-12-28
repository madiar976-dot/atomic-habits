// Подсказки ИИ. Загружается только по нажатию; доступ даёт запись testers/{uid} в облаке.
import { getApp } from 'firebase/app'
import { ReCaptchaEnterpriseProvider, initializeAppCheck } from 'firebase/app-check'
import { GoogleAIBackend, Schema, ThinkingLevel, getAI, getGenerativeModel } from 'firebase/ai'
import { recaptchaKey } from './firebaseConfig.js'
import { DRAFT_RULES, RULES, describeDraft, describeHabit, parseDraft } from './advicePrompt.js'

// Вторая модель — если первая перегружена. Быстрая идёт первой: старшая в бесплатной версии часто не отвечает
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash']
const DAILY_LIMIT = 10
const LIMIT_KEY = 'atomic-habits:advice'

let ai
function connect() {
  if (ai) return ai
  // Google отвечает только запросам с этого сайта
  initializeAppCheck(getApp(), {
    provider: new ReCaptchaEnterpriseProvider(recaptchaKey),
    isTokenAutoRefreshEnabled: false,
  })
  return (ai = getAI(getApp(), { backend: new GoogleAIBackend() }))
}

const isBusy = (e) => e?.name === 'AbortError' || /\b(429|503)\b|quota|overloaded/i.test(String(e?.message))

async function ask({ rules, prompt, config, read, today }) {
  const [day, count] = (localStorage.getItem(LIMIT_KEY) ?? '').split('|')
  const used = day === today ? Number(count) : 0
  if (used >= DAILY_LIMIT) throw new Error('limit')

  for (const name of MODELS) {
    try {
      const model = getGenerativeModel(
        connect(),
        {
          model: name,
          systemInstruction: rules,
          generationConfig: { maxOutputTokens: 2000, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }, ...config },
        },
        { timeout: 20_000 },
      )
      const { response } = await model.generateContent(prompt)
      const text = response.text().trim()
      if (!text) throw new Error('empty')
      const answer = read(text)
      localStorage.setItem(LIMIT_KEY, `${today}|${used + 1}`)
      return answer
    } catch (e) {
      console.error(e)
      if (!isBusy(e)) throw e
    }
  }
  throw new Error('busy')
}

/** Совет к готовой привычке */
export const getAdvice = (habit, today) =>
  ask({ rules: RULES, prompt: describeHabit(habit, today), read: (text) => text, today })

const text = Schema.string()
const draftConfig = {
  responseMimeType: 'application/json',
  responseSchema: Schema.object({ properties: { identity: text, trigger: text, mini: text } }),
}

/** Варианты полей для новой привычки: { identity, trigger, mini } */
export const getDraft = (draft, today) =>
  ask({ rules: DRAFT_RULES, prompt: describeDraft(draft), config: draftConfig, read: (t) => parseDraft(t, draft.kind), today })
