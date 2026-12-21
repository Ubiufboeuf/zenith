import { useRemoteProductScanner } from '@/hooks/link/useRemoteProductScanner'
import { CodeDestination } from '../../products/new/CodeDestination'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { IconScan } from '../../ui/Icons'
import { BarcodeScanner } from '../../ui/BarcodeScanner'
import { ScanActions } from '../../ui/ScannerControls'

export function RemoteProductScanner ({ editor }: { editor?: string }) {
  const { open, input, setInput, paused, setPaused, busy, message, error, pendingCode, setPendingCode, scan, start, close } = useRemoteProductScanner(editor)

  const feedback = <span role='status' class={error ? 'text-error wrap-anywhere' : 'text-accent wrap-anywhere'}>
    {busy ? 'Confirmando…' : error || message}
  </span>
  const choice = pendingCode && <CodeDestination code={pendingCode} cancel={() => setPendingCode('')} choose={target => {
    setPendingCode('')
    void scan(pendingCode, target)
  }} />
  if (!open) return <>
    {choice}
    <Button color='accent' fill='soft' onClick={start}>
      <Icon class='size-5'><IconScan /></Icon>{editor ? 'Escanear código' : 'Escáner / Lens'}
    </Button>
    <form class='hidden sm:flex gap-2' onSubmit={e => { e.preventDefault(); if (input.trim()) void scan(input.trim()) }}>
      <input class='input flex-1 min-w-0' aria-label='Código de producto' placeholder='Código de producto' value={input}
        maxLength={128} readOnly={busy} onInput={e => setInput(e.currentTarget.value)} />
      <button class='btn btn-soft' disabled={!input.trim() || busy}>{editor ? 'Añadir' : 'Buscar'}</button>
    </form>
    {(busy || error || message) && feedback}
  </>

  return <>{choice}<BarcodeScanner continuous lens={editor ? undefined : { onAdd: code => { void scan(code) }, label: 'Buscar' }} blocked={paused || busy || !!pendingCode} onScan={scan} onClose={close}>
    <ScanActions paused={paused} toggle={() => setPaused(!paused)} error={!!error}
      message={busy ? 'Confirmando…' : error || message || (editor ? 'Nuevo producto' : 'Buscar en Productos')} />
  </BarcodeScanner></>
}
