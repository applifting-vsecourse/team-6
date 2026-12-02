import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { Search } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { ROUTES } from "@/app/routes"
import { StateAlert } from "@/components/StateAlert"
import { StateCard } from "@/components/StateCard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatNumber } from "@/lib/date"

import { kvintetFeedQueryOptions } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { referenceQueryOptions } from "@/features/kvintet/api/referenceQueryOptions"
import { FeedFilters } from "@/features/kvintet/components/FeedFilters"
import { KvintetCard } from "@/features/kvintet/components/KvintetCard"
import { KvintetFeedSkeleton } from "@/features/kvintet/components/KvintetFeedSkeleton"
import { StartKvintetDialog } from "@/features/kvintet/components/StartKvintetDialog"
import { useJoinKvintet } from "@/features/kvintet/hooks/useJoinKvintet"
import { isApiError } from "@/features/kvintet/lib/apiError"
import { useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

type KvintetFeedPageProps = {
  /** Category slugs from the URL; ones that are not known categories are ignored. */
  category: string[]
  onCategoryChange: (category: string[]) => void
  /** Seed of the signed-in person's blobatar (username, else id), shown in the start dialog. */
  avatarSeed?: string
}

export function KvintetFeedPage({ category, onCategoryChange, avatarSeed }: KvintetFeedPageProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [isStartOpen, setIsStartOpen] = useState(false)
  const [search, setSearch] = useState("")
  const reference = useQuery(referenceQueryOptions())
  const categories = reference.data?.categories
  const kvintets = useQuery(kvintetFeedQueryOptions())
  const items = kvintets.data?.items
  const join = useJoinKvintet()
  const label = useSlugLabel()

  // The feed answers 409 to someone who is already in a kvintet.
  const isMember = isApiError(kvintets.error, "already_in_kvintet")
  useEffect(() => {
    if (!isMember) return
    toast.info(t("kvintet.alreadyMember"))
    void navigate({ to: ROUTES.overview, replace: true })
  }, [isMember, navigate, t])

  const activeCategories = categories
    ? category.filter((slug) => categories.some((item) => item.slug === slug))
    : category
  // Any picked topic matches; the search looks in the title and the description.
  const needle = search.trim().toLowerCase()
  const visible = items?.filter(
    (kvintet) =>
      (!activeCategories.length ||
        kvintet.categories.some((slug) => activeCategories.includes(slug))) &&
      (!needle || `${kvintet.title} ${kvintet.description}`.toLowerCase().includes(needle)),
  )
  const isFilteredEmpty = Boolean(items?.length) && visible?.length === 0

  // "Nothing in Languages" when only one topic is picked; a generic line for any other mix.
  const [onlyCategory] = activeCategories
  const filteredTitle =
    onlyCategory && activeCategories.length === 1 && !needle
      ? t("kvintet.emptyFiltered.title", { filter: label("categories", onlyCategory) })
      : t("kvintet.emptyFiltered.titleMany")

  const openStart = () => setIsStartOpen(true)
  const clearFilters = () => {
    onCategoryChange([])
    setSearch("")
  }

  return (
    // The padding sits outside the 1200px column, so the content lines up with the header's.
    <div className="px-4 pt-4 pb-22 md:pt-12">
      <div className="mx-auto flex w-full max-w-300 flex-col gap-5 md:gap-7">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-h1-mobile md:text-h1">{t("kvintet.title")}</h1>
            <p className="text-compact text-body md:text-lead">{t("kvintet.subtitle")}</p>
          </div>
          <Button
            className="max-sm:w-full"
            onClick={openStart}
          >
            {t("kvintet.startOwn.button")}
          </Button>
        </header>

        {categories ? (
          <div className="flex flex-col gap-3.5">
            <div className="relative">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                aria-label={t("kvintet.search.label")}
                placeholder={t("kvintet.search.placeholder")}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-11.5 pl-10 md:h-12"
              />
            </div>
            <FeedFilters
              categories={categories}
              category={activeCategories}
              onCategoryChange={onCategoryChange}
            />
          </div>
        ) : null}

        <div className="flex flex-col gap-3.5">
          {kvintets.isPending ? <KvintetFeedSkeleton /> : null}

          {kvintets.isError && !isMember ? (
            <StateAlert
              seed="seat-5"
              title={t("kvintet.error.title")}
              text={t("kvintet.error.text")}
            >
              <Button
                variant="outline"
                className="bg-card text-foreground max-sm:w-full"
                onClick={() => void kvintets.refetch()}
              >
                {t("kvintet.error.retry")}
              </Button>
            </StateAlert>
          ) : null}

          {items?.length === 0 || isFilteredEmpty ? (
            <StateCard
              title={isFilteredEmpty ? filteredTitle : t("kvintet.empty.title")}
              text={isFilteredEmpty ? t("kvintet.emptyFiltered.text") : t("kvintet.empty.text")}
            >
              <Button onClick={openStart}>{t("kvintet.startOwn.button")}</Button>
              {isFilteredEmpty ? (
                <Button
                  variant="ghost"
                  onClick={clearFilters}
                >
                  {t("kvintet.emptyFiltered.showAll")}
                </Button>
              ) : null}
            </StateCard>
          ) : null}

          {visible?.length ? (
            <>
              <p className="font-mono text-meta tracking-meta text-muted-foreground uppercase">
                {t("kvintet.count", {
                  count: visible.length,
                  formatted: formatNumber(visible.length),
                })}
              </p>
              {kvintets.data?.fallback ? (
                <p className="text-sm text-body">{t("kvintet.fallback")}</p>
              ) : null}
              <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((kvintet) => (
                  <li
                    key={kvintet.id}
                    className="min-w-0"
                  >
                    <KvintetCard
                      kvintet={kvintet}
                      isJoining={join.isPending && join.variables === kvintet.id}
                      isDisabled={join.isPending}
                      onJoin={join.mutate}
                    />
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </div>

      <StartKvintetDialog
        isOpen={isStartOpen}
        avatarSeed={avatarSeed}
        onOpenChange={setIsStartOpen}
      />
    </div>
  )
}
