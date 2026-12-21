import { policy, setPolicy } from '@/lib/link/permissions'

export function Permissions ({ guest }: { guest: string }) {
  const options = [['navigate', 'Cambiar de página'], ['sale', 'Abrir y compartir venta'], ['scan', 'Agregar artículos y deshacer lecturas'], ['edit', 'Editar precios, cantidades y descuentos'], ['code', 'Añadir códigos al producto abierto'], ['catalog', 'Buscar por código en Productos']] as const
  return <details class='text-sm'>
    <summary class='font-semibold cursor-pointer'>Permisos de este dispositivo</summary>
    {options.map(([kind, label]) => <label key={kind} class='flex flex-col gap-1 mt-3'>
      {label}
      <select class='select w-full' value={policy(guest, kind)} onChange={e => setPolicy(guest, kind, e.currentTarget.value)}>
        <option value='ask'>Preguntar</option>
        <option value='allow'>Permitir durante esta sesión</option>
        <option value='deny'>Denegar</option>
      </select>
    </label>)}
  </details>
}
