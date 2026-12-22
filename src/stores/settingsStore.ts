import { create } from 'zustand'
import { PAGE_SIZES } from '@/lib/search/pagination'
import { CURRENCIES } from '@/constants/currencyConstants'

export const choices = {
  theme: ['dark', 'light', 'autumn', 'sunset', 'system'],
  density: ['normal', 'compact'],
  pageSize: PAGE_SIZES,
  currency: CURRENCIES,
  payment: ['CASH', 'DEBIT_CARD', 'CREDIT_CARD', 'BANK_TRANSFER'],
  documentType: ['RECEIPT', 'INVOICE'],
  roll: ['80mm', '58mm'],
  thumbnails: [true, false],
  packages: [true, false],
  packageAutoOpen: [true, false],
  packageDisplay: ['units', 'mixed'],
  camera: ['scanner', 'lens'],
  front: [false, true],
  continuous: [true, false]
} as const

export type Settings = { -readonly [K in keyof typeof choices]: typeof choices[K][number] }
export const defaults: Settings = {
  theme: 'dark', density: 'normal', pageSize: 20,
  currency: 'UYU', payment: 'CASH', documentType: 'RECEIPT', roll: '80mm',
  packages: true, packageAutoOpen: true, packageDisplay: 'mixed',
  thumbnails: true, camera: 'scanner', front: false, continuous: true
}

const key = 'zenith:settings:v1'

export function validateSettings (input: unknown): Settings {
  const result = { ...defaults }
  if (!input || typeof input !== 'object') return result
  for (const field of Object.keys(choices) as (keyof Settings)[]) {
    const value = Reflect.get(input, field)
    if (choices[field].some(option => option === value)) Object.assign(result, { [field]: value })
  }
  return result
}

function readSettings () {
  if (typeof document === 'undefined') return defaults
  const theme = document.documentElement.dataset.theme
  try {
    return validateSettings({ theme, ...JSON.parse(localStorage.getItem(key) ?? '{}') })
  } catch {
    return validateSettings({ theme })
  }
}

export const useSettings = create<Settings>(() => readSettings())

export function saveSettings (settings: Settings) {
  const next = validateSettings(settings)
  try {
    localStorage.setItem(key, JSON.stringify(next))
  } catch {
    return false
  }
  useSettings.setState(next)
  return true
}

export function connectSettings () {
  const system = window.matchMedia('(prefers-color-scheme: dark)')
  function apply () {
    const { theme, density } = useSettings.getState()
    const resolved = theme === 'system' ? (system.matches ? 'dark' : 'light') : theme
    document.documentElement.dataset.theme = resolved
    document.documentElement.dataset.density = density
    try {
      document.cookie = `_znt-thm=${resolved}; Path=/; Max-Age=31536000; SameSite=Lax`
    } catch {
      // El tema sigue disponible en localStorage aunque se bloqueen las cookies.
    }
  }
  function sync (event: StorageEvent) {
    if (event.key === key || event.key === null) useSettings.setState(event.newValue ? readSettings() : defaults)
  }
  apply()
  const unsubscribe = useSettings.subscribe(apply)
  system.addEventListener('change', apply)
  window.addEventListener('storage', sync)
  return () => {
    unsubscribe()
    system.removeEventListener('change', apply)
    window.removeEventListener('storage', sync)
  }
}
