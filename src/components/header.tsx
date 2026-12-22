const control =
  "min-h-11 rounded-[10px] border border-control bg-[#0a1a26] px-4.5 disabled:cursor-not-allowed disabled:text-muted";

export function Header() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-line border-b px-6 py-3.5">
      <div>
        <p className="text-[13px] text-muted">Current goal</p>
        <h1 className="font-display font-semibold text-[22px] leading-tight">
          No goal yet
        </h1>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full border border-line px-3 py-1.5 text-[13px] text-soft">
          Usage credits: not checked yet
        </span>
        <button type="button" disabled className={control}>
          Pause
        </button>
        <button type="button" disabled className={control}>
          Stop
        </button>
      </div>
    </header>
  );
}
