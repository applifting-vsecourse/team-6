import { cn } from "@/lib/utils"

export function FormCard({
  n,
  title,
  picked,
  suggestions,
}: {
  n: 1 | 2 | 3
  title: string
  picked: string
  suggestions: string[]
}) {
  return (
    <section className={`ci-fcard ci-fc${n}`}>
      <h4>{title}</h4>
      <div className="ci-frow">
        <span className={`ci-fchip ci-on ci-p${n}`}>{picked}</span>
      </div>
      <div className="ci-frow">
        {suggestions.map((label, i) => (
          <span
            key={label}
            className={cn("ci-fchip ci-s", i === 0 && `ci-p${n}s`)}
          >
            {label}
          </span>
        ))}
      </div>
    </section>
  )
}
