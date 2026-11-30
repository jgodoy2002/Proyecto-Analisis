import { useId, type ReactNode } from 'react'

interface Props {
  title: string
  children: ReactNode
}

export function Panel({ title, children }: Props) {
  const titleId = useId()
  return (
    <section aria-labelledby={titleId}>
      <h2 id={titleId}>{title}</h2>
      {children}
    </section>
  )
}
