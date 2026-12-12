import { Icon } from '@/components/ui/Icon'
import { IconTag } from '@/components/ui/Icons'
import { Select, type SelectOption } from '@/components/ui/Select'

interface Props {
  categories: string[]
  brands: string[]
  category: string
  brand: string
  onCategoryChange: (value: string) => void
  onBrandChange: (value: string) => void
}

function getOptions (values: string[]): SelectOption[] {
  return [
    { id: '', label: 'Cualquiera' },
    ...values.map((value) => ({
      id: value.toLowerCase(),
      label: value
    }))
  ]
}

export function ClasificationSection ({
  categories,
  brands,
  category,
  brand,
  onCategoryChange,
  onBrandChange
}: Props) {
  return (
    <section class='flex flex-col gap-4'>
      <span class='flex items-center justify-center gap-2 w-fit h-fit text-sm text-base-content/70 font-semibold'>
        <Icon class='size-4'>
          <IconTag />
        </Icon>
        Clasificación
      </span>

      <div class='flex flex-wrap gap-2'>
        <label class='flex flex-1 flex-col gap-1 min-w-32'>
          <span class='text-xs text-base-content/50 font-semibold'>
            Categoría
          </span>
          <Select
            options={getOptions(categories)}
            value={category}
            onChange={({ id }) => onCategoryChange(id)}
            class='select-sm w-full'
          />
        </label>

        <label class='flex flex-1 flex-col gap-1 min-w-32'>
          <span class='text-xs text-base-content/50 font-semibold'>
            Marca
          </span>
          <Select
            options={getOptions(brands)}
            value={brand}
            onChange={({ id }) => onBrandChange(id)}
            class='select-sm w-full'
          />
        </label>
      </div>
    </section>
  )
}
