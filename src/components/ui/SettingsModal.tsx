import { useEffect, useRef, useState } from 'preact/hooks'
import { createPortal } from 'preact/compat'
import { choices, connectSettings, defaults, saveSettings, useSettings, type Settings } from '@/stores/settingsStore'
import { MODALS, openModal, closeModal } from '@/stores/modalStore'
import { Icon } from './Icon'
import { IconCamera, IconCart, IconPackage, IconPrinter, IconSearch, IconTable, IconX } from './Icons'

const sections = [
  { title: 'Apariencia', icon: IconTable, fields: ['theme', 'density', 'pageSize'] },
  { title: 'Ventas', icon: IconCart, fields: ['currency', 'documentType', 'payment'] },
  { title: 'Productos', icon: IconPackage, fields: ['thumbnails', 'packages', 'packageAutoOpen', 'packageDisplay'] },
  { title: 'Cámara', icon: IconCamera, fields: ['camera', 'front', 'continuous'] },
  { title: 'Impresión', icon: IconPrinter, fields: ['roll'] }
] as const

const fields: Record<keyof Settings, [string, string, string[]?]> = {
  theme: ['Tema', 'Sistema sigue la apariencia de tu dispositivo.', ['Oscuro', 'Claro', 'Autumn', 'Sunset', 'Sistema']],
  density: ['Densidad de tablas', 'Espacio entre filas en las tablas de escritorio.', ['Cómoda', 'Compacta']],
  pageSize: ['Filas por página', 'Cantidad inicial al abrir una lista paginada.'],
  currency: ['Moneda', 'Se aplica a la venta nueva y a su primer pago.'],
  documentType: ['Documento inicial', 'Los borradores existentes conservan su documento.', ['Ticket', 'Factura']],
  payment: ['Medio de pago', 'Primer pago de las ventas nuevas.', ['Efectivo', 'Débito', 'Crédito', 'Transferencia']],
  packages: ['Cajas y unidades', 'Mostrar presentaciones en este equipo. Al ocultarlas, los productos en modo heredado pasan a apertura manual en este equipo.'],
  packageAutoOpen: ['Abrir cajas automáticamente', 'Abrir las necesarias al vender unidades. Cada producto puede tener su propia regla. El stock negativo siempre está permitido.'],
  packageDisplay: ['Formato de existencias', 'Cada artículo conserva su propio stock.', ['Solo cantidad', 'Cantidad y presentación']],
  thumbnails: ['Miniaturas', 'Mostrar imágenes junto al nombre en el catálogo.'],
  camera: ['Modo inicial', 'Usar Lens cuando la búsqueda visual esté disponible.', ['Códigos', 'Lens']],
  front: ['Cámara frontal', 'Preferir la cámara frontal al abrir el visor.'],
  continuous: ['Escaneo continuo', 'Si lo desactivás, la cámara de la venta se pausa después de agregar un artículo.'],
  roll: ['Ancho del ticket', 'Se usa al imprimir o descargar tickets. Las facturas usan A4.', ['80 mm', '58 mm']]
}

function normalize (text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

function SettingsIcon () {
  return <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round'>
    <path d='M3 7h4m5 0h9M3 17h9m5 0h4'/>
    <circle cx='9.5' cy='7' r='2.5'/><circle cx='14.5' cy='17' r='2.5'/>
  </svg>
}

export function SettingsModal () {
  const settings = useSettings()
  const [mounted, setMounted] = useState(false)
  const [active, setActive] = useState('Apariencia')
  const [query, setQuery] = useState('')
  const [reset, setReset] = useState(false)
  const [failed, setFailed] = useState(false)
  const search = useRef<HTMLInputElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const term = normalize(query)

  function open () {
    if (document.querySelector('dialog[open]')) return
    const sidebar = document.querySelector<HTMLInputElement>('#sidebar-checkbox')
    if (sidebar) sidebar.checked = false
    openModal(MODALS.SETTINGS)
    if (window.matchMedia('(pointer: fine)').matches) search.current?.focus()
  }

  useEffect(() => {
    setMounted(true)
    const disconnect = connectSettings()
    function shortcut (event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey) || event.key !== ',') return
      event.preventDefault()
      open()
    }
    window.addEventListener('keydown', shortcut)
    return () => {
      disconnect()
      window.removeEventListener('keydown', shortcut)
    }
  }, [])

  function save (next: Settings) {
    setFailed(!saveSettings(next))
    setReset(false)
  }

  function filter (value: string) {
    setQuery(value)
    setReset(false)
    content.current?.scrollTo(0, 0)
  }

  const groups = sections.map(section => ({
    ...section,
    visible: section.fields.filter(key => term
      ? normalize([section.title, ...fields[key], ...choices[key]].join(' ')).includes(term)
      : active === section.title)
  })).filter(section => section.visible.length)

  return <>
    <button type='button' class='btn btn-ghost w-full justify-start gap-3' onClick={open} aria-keyshortcuts='Control+, Meta+,'>
      <Icon class='size-5'><SettingsIcon /></Icon> Configuración
      <kbd class='kbd kbd-xs ml-auto hidden lg:inline-flex'>Ctrl ,</kbd>
    </button>
    {mounted && createPortal(
      <dialog id='settings-modal' aria-labelledby='settings-title'
        class='fixed inset-0 m-auto p-0 w-full h-dvh max-w-none max-h-none sm:w-[92vw] sm:max-w-4xl sm:h-[min(78dvh,610px)] sm:rounded-xl bg-base-100 text-base-content border border-base-300 backdrop:bg-black/50 open:flex flex-col'
        onKeyDown={event => {
          event.stopPropagation()
          if (event.key === 'Escape' && (reset || query)) {
            event.preventDefault()
            if (reset) setReset(false)
            else filter('')
          }
        }}
        onKeyUp={event => event.stopPropagation()}
        onClose={() => filter('')}
        onClick={event => {
          if (event.target !== event.currentTarget) return
          const box = event.currentTarget.getBoundingClientRect()
          if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeModal(MODALS.SETTINGS)
        }}>
        <div class='flex items-center gap-3 px-4 py-3 border-b border-base-300'>
          <Icon class='size-5'><SettingsIcon /></Icon>
          <h2 id='settings-title' class='font-semibold flex-1'>Configuración</h2>
          <button class='btn btn-sm btn-square btn-ghost' aria-label='Cerrar' onClick={() => closeModal(MODALS.SETTINGS)}><Icon class='size-5'><IconX /></Icon></button>
        </div>
        <div class='flex flex-col sm:flex-row min-h-0 flex-1'>
          <nav aria-label='Configuración' class='bg-base-200 p-3 sm:w-56 shrink-0 border-base-300 border-b sm:border-b-0 sm:border-r sm:overflow-auto'>
            <label class='input input-sm w-full mb-3'>
              <Icon class='size-4'><IconSearch /></Icon>
              <input type='search' ref={search} placeholder='Buscar ajustes' aria-label='Buscar ajustes' value={query} onInput={event => filter(event.currentTarget.value)} />
            </label>
            <div class='flex sm:flex-col gap-1 overflow-x-auto'>
              {sections.map(({ title, icon: Symbol }) => (
                <button key={title} aria-pressed={!term && active === title}
                  class='btn btn-ghost btn-sm shrink-0 justify-start gap-2 aria-pressed:bg-base-100 aria-pressed:text-primary'
                  onClick={() => { setActive(title); filter('') }}>
                  <Icon class='size-4'><Symbol /></Icon>{title}
                </button>
              ))}
            </div>
          </nav>
          <div ref={content} class='flex-1 min-h-0 overflow-auto px-5 py-5 sm:px-7'>
            {!groups.length && <p class='text-sm'>No se encontraron ajustes. <button class='link' onClick={() => filter('')}>Limpiar búsqueda</button></p>}
            {groups.map(({ title, visible }) => <section key={title} class='mb-5'>
              <h3 class='text-lg font-semibold pb-2'>{title}</h3>
              {visible.map(key => {
                const [label, description, labels] = fields[key]
                const value = settings[key]
                return <label key={key} class='flex items-center gap-4 justify-between border-b border-base-300 py-4 text-sm flex-wrap'>
                  <span class='flex-1 min-w-40'>
                    <span class='font-medium'>{label}</span>
                    <span class='block mt-1 text-xs leading-5 opacity-70'>{description}</span>
                  </span>
                  {typeof value === 'boolean'
                    ? <input disabled={key === 'packageAutoOpen' && !settings.packages} aria-label={label} type='checkbox' class='toggle toggle-primary toggle-sm' checked={value}
                      onChange={() => save({ ...settings, [key]: !value })} />
                    : <select disabled={key === 'packageDisplay' && !settings.packages} aria-label={label} class='select select-sm w-40' value={String(value)}
                      onChange={event => save({ ...settings, [key]: choices[key][event.currentTarget.selectedIndex] })}>
                      {choices[key].map((option, index) => <option key={String(option)} value={String(option)}>{labels?.[index] ?? String(option)}</option>)}
                    </select>}
                </label>
              })}
            </section>)}
          </div>
        </div>
        <div class='flex items-center justify-between gap-2 px-4 py-3 border-t border-base-300 text-xs'>
          <span role='status' class={failed ? 'text-error' : 'opacity-70'}>
            {failed ? 'No se pudo guardar. Revisá el almacenamiento del navegador.' : reset ? '¿Restablecer todos los ajustes?' : 'Guardado automático en este navegador'}
          </span>
          {reset && <button class='btn btn-sm btn-ghost' onClick={() => setReset(false)}>Cancelar</button>}
          <button class={reset ? 'btn btn-sm btn-error' : 'btn btn-sm btn-ghost'} onClick={() => reset ? save(defaults) : setReset(true)}>
            {reset ? 'Confirmar' : 'Restablecer'}
          </button>
        </div>
      </dialog>, document.body)}
  </>
}
