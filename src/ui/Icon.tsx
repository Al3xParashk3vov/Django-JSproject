const paths = {
  down: 'M6 9l6 6 6-6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  book: 'M12 6C8 3 5 4 2 4.5v15c3-.5 6-1.5 10 1.5 4-3 7-2 10-1.5v-15C19 4 16 3 12 6v15',
  keyboard: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
  both: 'M4 4h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V5q0-1 1-1ZM12 4v16',
  left: 'M4 4h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V5q0-1 1-1ZM10 4v16M6.5 8v8',
  right: 'M4 4h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V5q0-1 1-1ZM14 4v16M17.5 8v8',
  file: 'M13 2H5v20h14V8l-6-6v6h6M9 13h6M9 17h4',
  copy: 'M9 9h12v12H9zM15 5V3H3v12h2',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  close: 'M5 5l14 14M19 5 5 19',
  reset: 'M3 11a9 9 0 1 1 2 7M3 5v6h6',
  prev: 'M14 6l-6 6 6 6',
  next: 'M10 6l6 6-6 6',
  pulse: 'M2 12h5l3-9 4 18 3-9h5',
  database: 'M4 6a8 3.5 0 1 0 16 0 8 3.5 0 1 0-16 0v12a8 3.5 0 0 0 16 0V6M4 12a8 3.5 0 0 0 16 0',
  layers: 'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  request: 'M5 19 19 5M6 5h13v13',
  response: 'M19 5 5 19M18 19H5V6',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
  check: 'M4 12l5 5L20 6',
  predict: 'M4 12a8 8 0 1 1 16 0c0 3-4 4-4 6H8c0-2-4-3-4-6ZM9 22h6',
}

export function Icon({ name, size = 17 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}
