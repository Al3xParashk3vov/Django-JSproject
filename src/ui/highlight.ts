import { createHighlighterCore } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import theme from 'shiki/themes/one-dark-pro.mjs'

const highlighter = createHighlighterCore({
  themes: [theme],
  langs: [
    import('shiki/langs/python.mjs'),
    import('shiki/langs/javascript.mjs'),
  ],
  engine: createJavaScriptRegexEngine(),
})

export async function highlight(code: string, file: string) {
  const lang = file.endsWith('.py') ? 'python' : /\.[cm]?ts$/.test(file) ? 'typescript' : 'javascript'
  const shiki = await highlighter
  if (lang === 'typescript' && !shiki.getLoadedLanguages().includes(lang)) {
    await shiki.loadLanguage(import('shiki/langs/typescript.mjs'))
  }
  return shiki.codeToTokens(code, { lang, theme: 'one-dark-pro' }).tokens
}
