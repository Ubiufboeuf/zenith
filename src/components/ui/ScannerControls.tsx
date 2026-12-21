const icons = {
  back: 'M20 12H4m7-7-7 7 7 7',
  scan: 'M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M7 8v8m3-8v8m4-8v8m3-8v8',
  lens: 'M3 8V6a3 3 0 0 1 3-3h3m6 0h3a3 3 0 0 1 3 3v2M3 16v2a3 3 0 0 0 3 3h3m7-9a4 4 0 1 1-8 0 4 4 0 1 1 8 0m3 6v4m-2-2h4',
  light: 'M14 2 4 14h7l-1 8 10-12h-7z',
  camera: 'M3 8a2 2 0 0 1 2-2h3l2-3h4l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  gallery: 'M3 6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 17l5-5 4 4 4-6 5 6M10 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4v16l13-8z',
  undo: 'M9 4 3 10l6 6M4 10h10a6 6 0 0 1 6 6v3',
  retry: 'M4 4v6h6M4 10a8 8 0 1 1 1 7',
  swap: 'M3 8h17l-4-4m5 12H4l4 4',
  close: 'M6 6l12 12M18 6 6 18'
}

export function Glyph ({ name }: { name: keyof typeof icons }) {
  return <svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-linecap='round'
    stroke-linejoin='round' stroke-width={name === 'pause' ? 3 : 1.8} aria-hidden='true'><path d={icons[name]} /></svg>
}

export function ScanActions ({ paused, toggle, message, total, error, repeat, undo, sale }: {
  paused: boolean
  toggle: () => void
  message: string
  total?: string | number
  error?: boolean
  repeat?: () => void
  undo?: () => void
  sale?: boolean
}) {
  return <div class='sc-actions'>
    <div class='sc-notice' role='status' data-error={!!error}>
      <span title={message}>{paused ? 'Lectura en pausa' : message}</span>
      {total && <b>{total}</b>}
    </div>
    <div class='sc-row'>
      <button type='button' class={paused ? 'sc-primary' : ''} onClick={toggle}>
        <Glyph name={paused ? 'play' : 'pause'} />{paused ? 'Continuar' : 'Pausar'}
      </button>
      {sale && <>
        <button type='button' title='Sumar otra unidad del último artículo' disabled={!repeat || paused} onClick={repeat}>+1</button>
        <button type='button' disabled={!undo} onClick={undo}><Glyph name='undo' />Deshacer</button>
      </>}
    </div>
  </div>
}
