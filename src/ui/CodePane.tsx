import { useEffect, useRef, useState } from 'react'
import type { Stack, Step } from '../core/lesson'
import type { highlight } from './highlight'
import { Icon } from './Icon'
import styles from './CodePane.module.css'

interface PaneProps {
  stack: Stack
  active: Step['active'][Stack]
  files: Record<string, string>
}

interface ListingProps {
  file: string
  code: string
  active?: PaneProps['active']
}

export function Listing({ file, active, code }: ListingProps) {
  const [lines, setLines] = useState<Awaited<ReturnType<typeof highlight>>>()
  useEffect(() => {
    let current = true
    import('./highlight').then(({ highlight }) => highlight(code, file)).then(tokens => {
      if (current) setLines(tokens)
    }).catch(console.error)
    return () => { current = false }
  }, [code, file])

  return (
    <pre className={styles.source} tabIndex={active ? 0 : undefined} aria-label={file}>
      <code>
        {code.split(/\r\n?|\n/).map((text, i) => {
          const number = i + 1
          const selected = active && number >= active.start && number <= active.end
          return (
            <span className={styles.line} key={number} aria-current={selected ? 'step' : undefined}>
              <span className={styles.number} aria-hidden="true">{number}</span>
              <span>{lines?.[i]?.map(token => (
                <span key={token.offset} style={{ color: token.color }}>{token.content}</span>
              )) ?? text}</span>
            </span>
          )
        })}
      </code>
    </pre>
  )
}

export function CodePane({ stack, active, files }: PaneProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const code = files[active.file] ?? ''
  const django = stack === 'django'
  const name = django ? 'Django' : 'Express'
  useEffect(() => {
    if (!copyStatus) return
    const timeout = setTimeout(() => setCopyStatus(''), 1800)
    return () => clearTimeout(timeout)
  }, [copyStatus])

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopyStatus('Copied')
    } catch {
      setCopyStatus('Copy failed')
    }
  }

  const title = (
    <>
      <span className={django ? styles.dj : styles.ex} aria-hidden="true">{django ? 'dj' : 'ex'}</span>
      <h2>{name}</h2>
      <span className={styles.version}>{django ? '6.1' : '5.3'}</span>
      <span className={styles.file}><Icon name="file" size={15} />{active.file}</span>
    </>
  )
  const listing = <Listing key={active.file} file={active.file} active={active} code={code} />
  return (
    <section className={styles.pane} aria-label={name}>
      <div className={styles.toolbar}>
        {title}
        <span role="status">{copyStatus}</span>
        <button title="Copy code" aria-label={`Copy ${name} code`} onClick={copy}>
          <Icon name={copyStatus === 'Copied' ? 'check' : 'copy'} />
        </button>
        <button title="Expand code" aria-label={`Expand ${name} code`}
          onClick={() => { setExpanded(true); dialog.current?.showModal() }}>
          <Icon name="expand" />
        </button>
      </div>
      {listing}
      <dialog ref={dialog} aria-label={`${name} code`} onClose={() => setExpanded(false)}>
        <div className={styles.toolbar}>
          {title}
          <button aria-label="Close code" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
        </div>
        {expanded && listing}
      </dialog>
    </section>
  )
}
