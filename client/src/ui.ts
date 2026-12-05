// Shared Tailwind class lists, so buttons and inputs look the same everywhere.

export const input =
  'w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted ' +
  'focus:border-clay focus:outline-none focus:ring-2 focus:ring-clay/25'

export const primaryButton =
  'rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-paper transition-colors ' +
  'hover:bg-ink/85 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40'

export const secondaryButton =
  'rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-ink transition-colors ' +
  'hover:bg-bubble active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40'

export const dangerButton =
  'rounded-lg border border-red-200 bg-surface px-3 py-1.5 text-sm text-red-700 transition-colors ' +
  'hover:bg-red-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40'

export const label = 'mb-1.5 block text-sm font-medium text-ink'

export const errorText = 'text-sm text-red-700'

export const link = 'text-sm text-clay-dark underline-offset-4 hover:underline'

export const pageTitle = 'font-serif text-3xl text-ink'

export const sectionTitle = 'font-serif text-xl text-ink'

export const card = 'rounded-2xl border border-line bg-surface'
