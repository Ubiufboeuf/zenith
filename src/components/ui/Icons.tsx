/* eslint-disable react/no-unknown-property */
import type { SVGProps } from '@/types/ui/iconTypes'
import type { UIDirection } from '@/types/uiTypes'

const Svg = ({
  children, id, viewBox = '0 0 24 24',
  class: className, hidden,
  width = '24', height = '24',
  fill = 'transparent', stroke = 'currentColor', strokeWidth = '2', strokeLinecap = 'round', strokeLinejoin = 'round'
}:
  SVGProps
) => (
  <svg
    xmlns='http://www.w3.org/2000/svg'
    id={id}
    viewBox={viewBox}
    width={width}
    height={height}
    fill={fill}
    stroke={stroke}
    stroke-width={strokeWidth}
    stroke-linejoin={strokeLinejoin}
    stroke-linecap={strokeLinecap}
    hidden={hidden}
    class={`${className} h-full w-full pointer-events-none`}
  >
    {children}
  </svg>
)

export const IconDashboard = () => (
  <Svg>
    <path d='M5 4h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1' />
    <path d='M5 16h4a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1' />
    <path d='M15 12h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1' />
    <path d='M15 4h4a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1' />
  </Svg>
)

export const IconCart = () => (
  <Svg>
    <path d='M4 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0' />
    <path d='M15 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0' />
    <path d='M17 17h-11v-14h-2' />
    <path d='M6 5l14 1l-1 7h-13' />
  </Svg>
)

export const IconDeliveryNote = () => (
  <Svg>
    <path d='M14 3v4a1 1 0 0 0 1 1h4' />
    <path d='M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2' />
    <path d='M9 17h6' />
    <path d='M9 13h6' />
  </Svg>
)

export const IconPackage = () => (
  <Svg>
    <path d='M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5' />
    <path d='M12 12l8 -4.5' />
    <path d='M12 12l0 9' />
    <path d='M12 12l-8 -4.5' />
    <path d='M16 5.25l-8 4.5' />
  </Svg>
)

export const IconUsers = () => (
  <Svg>
    <path d='M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0' />
    <path d='M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2' />
    <path d='M16 3.13a4 4 0 0 1 0 7.75' />
    <path d='M21 21v-2a4 4 0 0 0 -3 -3.85' />
  </Svg>
)

export const IconMetrics = () => (
  <Svg>
    <path d='M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2' />
    <path d='M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2' />
    <path d='M9 17v-5' />
    <path d='M12 17v-1' />
    <path d='M15 17v-3' />
  </Svg>
)

export const IconMail = () => (
  <Svg>
    <path d='M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10' />
    <path d='M3 7l9 6l9 -6' />
  </Svg>
)

export const IconBell = () => (
  <Svg>
    <path d='M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6' />
    <path d='M9 17v1a3 3 0 0 0 6 0v-1' />
  </Svg>
)

export const IconMenu = () => (
  <Svg>
    <path d='M4 6l16 0' />
    <path d='M4 12l16 0' />
    <path d='M4 18l16 0' />
  </Svg>
)

export const IconTrending = ({ trending }: { trending: 'positive' | 'neutral' | 'negative' }) => (
  <Svg>
    { trending === 'positive' && <>
    <path d='M3 17l6 -6l4 4l8 -8' />
    <path d='M14 7l7 0l0 7' />
    </> }
    { trending === 'neutral' && <>
    <path d='M5 12l14 0' />
    <path d='M15 16l4 -4' />
    <path d='M15 8l4 4' />
    </> }
    { trending === 'negative' && <>
    <path d='M3 7l6 6l4 -4l8 8' />
    <path d='M21 10l0 7l-7 0' />
    </> }
  </Svg>
)

export const IconSearch = () => (
  <Svg>
    <path d='M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0' />
    <path d='M21 21l-6 -6' />
  </Svg>
)

export const IconX = () => (
  <Svg>
    <path d='M18 6l-12 12' />
    <path d='M6 6l12 12' />
  </Svg>
)

export const IconMath = () => (
  <Svg>
    <path d='M4 5a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -14' />
    <path d='M8 8a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1v1a1 1 0 0 1 -1 1h-6a1 1 0 0 1 -1 -1l0 -1' />
    <path d='M8 14l0 .01' />
    <path d='M12 14l0 .01' />
    <path d='M16 14l0 .01' />
    <path d='M8 17l0 .01' />
    <path d='M12 17l0 .01' />
    <path d='M16 17l0 .01' />
  </Svg>
)

export const IconAlert = () => (
  <Svg>
    <path d='M12 9v4' />
    <path d='M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0' />
    <path d='M12 16h.01' />
  </Svg>
)

export const IconDollar = () => (
  <Svg>
    <path d='M16.7 8a3 3 0 0 0 -2.7 -2h-4a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6h-4a3 3 0 0 1 -2.7 -2' />
    <path d='M12 3v3m0 12v3' />
  </Svg>
)

export const IconCritical = () => (
  <Svg>
    <path d='M19.875 6.27c.7 .398 1.13 1.143 1.125 1.948v7.284c0 .809 -.443 1.555 -1.158 1.948l-6.75 4.27a2.269 2.269 0 0 1 -2.184 0l-6.75 -4.27a2.225 2.225 0 0 1 -1.158 -1.948v-7.285c0 -.809 .443 -1.554 1.158 -1.947l6.75 -3.98a2.33 2.33 0 0 1 2.25 0l6.75 3.98h-.033' />
    <path d='M12 8v4' />
    <path d='M12 16h.01' />
  </Svg>
)

export const IconPlus = () => (
  <Svg>
    <path d='M12 5l0 14' />
    <path d='M5 12l14 0' />
  </Svg>
)

export const IconFilter = () => (
  <Svg>
    <path d='M4 4h16v2.172a2 2 0 0 1 -.586 1.414l-4.414 4.414v7l-6 2v-8.5l-4.48 -4.928a2 2 0 0 1 -.52 -1.345v-2.227' />
  </Svg>
)

export const IconDots = ({ vertical = false }: { vertical?: boolean }) => (
  <Svg>
    { vertical && <>
      <path d='M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0' />
      <path d='M11 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0' />
      <path d='M11 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0' />
    </> }
    { !vertical && <>
      <path d='M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0' />
      <path d='M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0' />
      <path d='M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0' />
    </> }
  </Svg>
)

export const IconReload = () => (
  <Svg>
    <path d='M19.933 13.041a8 8 0 1 1 -9.925 -8.788c3.899 -1 7.935 1.007 9.425 4.747' />
    <path d='M20 4v5h-5' />
  </Svg>
)

export const IconCheck = () => (
  <Svg>
    <path d='M5 12l5 5l10 -10' />
  </Svg>
)

export const IconTag = () => (
  <Svg>
    <path d='M6.5 7.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0' />
    <path d='M3 6v5.172a2 2 0 0 0 .586 1.414l7.71 7.71a2.41 2.41 0 0 0 3.408 0l5.592 -5.592a2.41 2.41 0 0 0 0 -3.408l-7.71 -7.71a2 2 0 0 0 -1.414 -.586h-5.172a3 3 0 0 0 -3 3' />
  </Svg>
)

export const IconScan = () => (
  <Svg>
    <path d='M5 12h14' />
    <path d='M3 7v-2a2 2 0 0 1 2 -2h2' />
    <path d='M3 17v2a2 2 0 0 0 2 2h2' />
    <path d='M17 3h2a2 2 0 0 1 2 2v2' />
    <path d='M17 21h2a2 2 0 0 0 2 -2v-2' />
  </Svg>
)

export const IconHistory = () => (
  <Svg>
    <path d='M12 8l0 4l2 2' />
    <path d='M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5' />
  </Svg>
)

export const IconBoxes = () => (
  <Svg>
    <path d='M7 16.5l-5 -3l5 -3l5 3v5.5l-5 3l0 -5.5' />
    <path d='M2 13.5v5.5l5 3' />
    <path d='M7 16.545l5 -3.03' />
    <path d='M17 16.5l-5 -3l5 -3l5 3v5.5l-5 3l0 -5.5' />
    <path d='M12 19l5 3' />
    <path d='M17 16.5l5 -3' />
    <path d='M12 13.5v-5.5l-5 -3l5 -3l5 3v5.5' />
    <path d='M7 5.03v5.455' />
    <path d='M12 8l5 -3' />
  </Svg>
)

export const IconTable = () => (
  <Svg>
    <path d='M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14' />
    <path d='M3 10h18' />
    <path d='M10 3v18' />
  </Svg>
)

export const IconClipboard = () => (
  <Svg>
    <path d='M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2' />
    <path d='M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2' />
  </Svg>
)

export const IconChevron = ({ direction = 'up' }: { direction?:  UIDirection }) => {
  const rotations: Record<UIDirection, number> = { up: 0, right: 90, down: 180, left: 270 }
  const rotation = `${rotations[direction]}deg`

  return (
    <Svg>
      <path
        d='M6 15l6 -6l6 6'
        class='origin-center transform-[rotate(var(--rotation))]'
        style={{ '--rotation': rotation }}
      />
    </Svg>
  )
}

export const IconList = () => (
  <Svg fill='currentColor' stroke='1'>
    <path d='M21 6a1 1 0 0 1 -1 1h-10a1 1 0 1 1 0 -2h10a1 1 0 0 1 1 1' />
    <path d='M21 12a1 1 0 0 1 -1 1h-10a1 1 0 0 1 0 -2h10a1 1 0 0 1 1 1' />
    <path d='M21 18a1 1 0 0 1 -1 1h-10a1 1 0 0 1 0 -2h10a1 1 0 0 1 1 1' />
    <path d='M7 5.995v.02c0 1.099 -.895 1.99 -2 1.99s-2 -.891 -2 -1.99v-.02c0 -1.099 .895 -1.99 2 -1.99s2 .891 2 1.99' />
    <path d='M7 11.995v.02c0 1.099 -.895 1.99 -2 1.99s-2 -.891 -2 -1.99v-.02c0 -1.099 .895 -1.99 2 -1.99s2 .891 2 1.99' />
    <path d='M7 17.995v.02c0 1.099 -.895 1.99 -2 1.99s-2 -.891 -2 -1.99v-.02c0 -1.099 .895 -1.99 2 -1.99s2 .891 2 1.99' />
  </Svg>
)

export const IconExit = () => (
  <Svg>
    <path d='M14 8v-2a2 2 0 0 0 -2 -2h-7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2 -2v-2' />
    <path d='M9 12h12l-3 -3' />
    <path d='M18 15l3 -3' />
  </Svg>
)

export const IconSave = () => (
  <Svg>
    <path d='M6 4h10l4 4v10a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2' />
    <path d='M10 14a2 2 0 1 0 4 0a2 2 0 1 0 -4 0' />
    <path d='M14 4l0 4l-6 0l0 -4' />
  </Svg>
)

export const IconTrash = () => (
  <Svg>
    <path d='M4 7l16 0' />
    <path d='M10 11l0 6' />
    <path d='M14 11l0 6' />
    <path d='M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12' />
    <path d='M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3' />
  </Svg>
)

export const IconCash = () => (
  <Svg>
    <path d='M7 15h-3a1 1 0 0 1 -1 -1v-8a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v3' />
    <path d='M7 10a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8' />
    <path d='M12 14a2 2 0 1 0 4 0a2 2 0 0 0 -4 0' />
  </Svg>
)

export const IconPrinter = () => (
  <Svg>
    <path d='M17 17h2a2 2 0 0 0 2 -2v-4a2 2 0 0 0 -2 -2h-14a2 2 0 0 0 -2 2v4a2 2 0 0 0 2 2h2' />
    <path d='M17 9v-4a2 2 0 0 0 -2 -2h-6a2 2 0 0 0 -2 2v4' />
    <path d='M7 15a2 2 0 0 1 2 -2h6a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-6a2 2 0 0 1 -2 -2l0 -4' />
  </Svg>
)

export const IconDownload = () => (
  <Svg>
    <path d='M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2' />
    <path d='M7 11l5 5l5 -5' />
    <path d='M12 4l0 12' />
  </Svg>
)

export const IconSend = () => (
  <Svg>
    <path d='M10 14l11 -11' />
    <path d='M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5' />
  </Svg>
)

const THEME_PATHS = {
  light: 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7',
  dark: 'M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454l0 .008'
} as const

export const IconTheme = ({ theme }: { theme: 'light' | 'dark' }) => (
  <Svg>
    <path d={THEME_PATHS[theme]} />
  </Svg>
)

export const IconArrowLeft = () => (
  <Svg>
    <path d='M5 12l14 0' />
    <path d='M5 12l6 6' />
    <path d='M5 12l6 -6' />
  </Svg>
)

export const IconStar = () => (
  <Svg>
    <path d='M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873l-6.158 -3.245' />
  </Svg>
)

export const IconConnection = () => (
  <Svg>
    <path d='M7 12l5 5l-1.5 1.5a3.536 3.536 0 1 1 -5 -5l1.5 -1.5' />
    <path d='M17 12l-5 -5l1.5 -1.5a3.536 3.536 0 1 1 5 5l-1.5 1.5' />
    <path d='M3 21l2.5 -2.5' />
    <path d='M18.5 5.5l2.5 -2.5' />
    <path d='M10 11l-2 2' />
    <path d='M13 14l-2 2' />
  </Svg>
)

export const IconCamera = () => (
  <Svg>
    <path d='M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2' />
    <path d='M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0' />
  </Svg>
)
