import { Skeleton } from "@/components/ui/skeleton"

export function ProfileLoading() {
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5 px-4 py-7 pb-10 md:py-12 md:pb-22">
      <div className="flex flex-col items-center gap-4 rounded-xl border border-border bg-card p-5 md:flex-row md:p-7">
        <Skeleton className="size-[88px] rounded-full md:size-24" />
        <div className="flex flex-1 flex-col items-center gap-2 md:items-start">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-5 w-64" />
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    </div>
  )
}
