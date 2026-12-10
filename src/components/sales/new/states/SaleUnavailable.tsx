import { Button } from '@/components/ui/Button'

interface Props {
  title: string
  message: string
  error?: boolean
}

export function SaleUnavailable ({ title, message, error = false }: Props) {
  return (
    <div class='flex-1 flex flex-col items-center justify-center gap-4 p-6 text-center'>
      <strong>{title}</strong>
      <span role={error ? 'alert' : undefined} class={`text-sm ${error ? 'text-error' : 'text-base-content/60'}`}>
        {message}
      </span>
      <Button onClick={() => location.reload()}>
        Reintentar
      </Button>
    </div>
  )
}
