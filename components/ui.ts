const base =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 font-semibold transition-all duration-200 ease-in-out active:scale-95 disabled:pointer-events-none disabled:opacity-40';

export const button = {
  primary: `${base} bg-blood text-bone hover:bg-blood-hover`,
  ghost: `${base} border border-line text-bone hover:border-mist hover:bg-raised`,
};

export const field =
  'min-h-12 w-full min-w-0 rounded-lg border border-line bg-ink px-4 text-bone placeholder:text-mist/70 transition-all duration-200 ease-in-out focus:border-bone';

export const panel = 'rounded-2xl border border-line bg-panel p-4 sm:p-6';
