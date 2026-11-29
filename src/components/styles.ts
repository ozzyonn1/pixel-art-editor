/** Shared class names. Every interactive control uses FOCUS_RING for a visible keyboard focus state. */
export const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2';

export const BUTTON =
  `inline-flex min-h-9 items-center justify-center rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:border-indigo-600 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-900 ${FOCUS_RING}`;

export const SELECT = `min-h-9 rounded-md border border-slate-300 bg-white px-2 text-sm ${FOCUS_RING}`;
