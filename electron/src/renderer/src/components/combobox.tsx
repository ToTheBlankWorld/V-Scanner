import { Check, ChevronsUpDown } from 'lucide-react'
import * as React from 'react'

import { cn } from '@renderer/lib/utils'
import { Button } from '@renderer/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@renderer/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@renderer/components/ui/popover'

export type ComboboxOption = {
  value: string
  label: string
  hint?: string
}

type ComboboxProps = {
  options: ComboboxOption[]
  /** Current text value. Free text is committed when the popover closes
   *  or Enter is pressed, so typed package names keep working. */
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  disabled?: boolean
  className?: string
}

/** shadcn Combobox recipe (Popover + Command) for pick-from-list with
 *  free-text entry — used for the scan-target package picker. */
function Combobox({
  options,
  value,
  onValueChange,
  placeholder = 'Select…',
  searchPlaceholder = 'Search…',
  emptyText = 'No matches.',
  disabled,
  className,
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState('')

  const selected = options.find((option) => option.value === value)

  function openChange(next: boolean) {
    setOpen(next)
    if (!next) {
      const typed = query.trim()
      if (typed && typed !== value) onValueChange(typed)
      setQuery('')
    } else {
      setQuery(value)
    }
  }

  function choose(optionValue: string) {
    onValueChange(optionValue)
    setQuery('')
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={openChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn('h-9 w-full justify-between px-3 font-normal', className)}
        >
          <span className="min-w-0">
            <span className={cn('block truncate text-xs', !value && 'text-muted-foreground/70')}>
              {value ? (selected?.label ?? value) : placeholder}
            </span>
          </span>
          <ChevronsUpDown className="ml-2 size-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command>
          <CommandInput
            placeholder={searchPlaceholder}
            value={query}
            onValueChange={setQuery}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                openChange(false)
              }
            }}
            className="mono text-xs"
          />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={`${option.label} ${option.value}`}
                  onSelect={() => choose(option.value)}
                  className="aria-selected:bg-accent"
                >
                  <Check
                    className={cn(
                      'mr-2 size-3.5 shrink-0',
                      value === option.value ? 'opacity-100' : 'opacity-0',
                    )}
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-xs">{option.label}</span>
                    <span className="mono block truncate text-[10px] text-muted-foreground">
                      {option.value}
                    </span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export { Combobox }
