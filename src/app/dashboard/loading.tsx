export default function DashboardLoading() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="h-7 w-40 bg-black/[0.06] dark:bg-white/[0.08] rounded-lg" />
          <div className="h-4 w-32 bg-black/[0.05] dark:bg-white/[0.06] rounded-md" />
        </div>
        <div className="h-9 w-24 bg-black/[0.06] dark:bg-white/[0.08] rounded-full" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="bg-surface border border-hairline rounded-[20px] p-3.5 sm:p-4 space-y-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-20 bg-black/[0.06] dark:bg-white/[0.08] rounded" />
              <div className="h-7 w-7 bg-black/[0.06] dark:bg-white/[0.08] rounded-lg" />
            </div>
            <div className="h-7 w-14 bg-black/[0.06] dark:bg-white/[0.08] rounded" />
          </div>
        ))}
      </div>

      <div className="bg-surface border border-hairline rounded-[20px] p-4 space-y-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="h-11 w-full bg-black/[0.04] dark:bg-white/[0.06] rounded-xl" />
        ))}
      </div>
    </div>
  );
}
