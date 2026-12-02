import { useTranslation } from "react-i18next"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

import { useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

// Radix keeps the pressed items as strings; "All" needs a value of its own.
const ALL = "all"

type FeedFiltersProps = {
  categories: { slug: string }[]
  category: string[]
  onCategoryChange: (next: string[]) => void
}

/** One row of topic chips (Figma K1 / M8): wraps on desktop, scrolls sideways on a phone. */
export function FeedFilters({ categories, category, onCategoryChange }: FeedFiltersProps) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  const value = category.length ? category : [ALL]
  const options = [
    { value: ALL, text: t("kvintet.filter.all") },
    ...categories.map(({ slug }) => ({ value: slug, text: label("categories", slug) })),
  ]

  return (
    <ToggleGroup
      type="multiple"
      variant="outline"
      spacing={2}
      // A group of toggles is not a form field, so it gets a role and its own name.
      role="group"
      aria-label={t("kvintet.filter.topic")}
      value={value}
      onValueChange={(next) => {
        // Pressing "All" while something is picked clears the row; any other chip drops "All".
        const isAllPressed = next.includes(ALL) && !value.includes(ALL)
        onCategoryChange(isAllPressed ? [] : next.filter((item) => item !== ALL))
      }}
      // The padding keeps focus rings from being clipped by the scroll area.
      className="-m-1 w-auto [scrollbar-width:none] justify-start overflow-x-auto p-1 md:flex-wrap md:overflow-visible [&::-webkit-scrollbar]:hidden"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className="h-8 rounded-full border-border bg-card px-3 text-small font-normal text-foreground data-[state=on]:border-highlight data-[state=on]:bg-highlight-soft data-[state=on]:text-highlight"
        >
          {option.text}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
