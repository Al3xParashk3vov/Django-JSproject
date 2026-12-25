import { createHighlighterCore } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import theme from 'shiki/themes/one-dark-pro.mjs'

const highlighter = createHighlighterCore({
  themes: [theme],
  langs: [
    import('shiki/langs/python.mjs'),
    import('shiki/langs/javascript.mjs'),
    import('shiki/langs/typescript.mjs'),
  ],
  engine: createJavaScriptRegexEngine(),
})

export async function highlight(code: string, file: string) {
  const lang = file.endsWith('.py') ? 'python' : /\.[cm]?ts$/.test(file) ? 'typescript' : 'javascript'
  return (await highlighter).codeToTokens(code, { lang, theme: 'one-dark-pro' }).tokens
}
