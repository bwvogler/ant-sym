import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { ESCAPE_LAYER, useEscape } from "./escape.ts";
import { IMAGE_ICONS, iconUrl } from "./iconUrl.ts";

// The page's building blocks (PRD §69, ja-mvo9.1): one section head, one set of buttons and icons, and the drawer that
// holds a surface beside the map (a bottom sheet on a phone). Components use these rather than hand-rolling the
// classes, so the page reads as one design.

/** The floating surface over the map: the HUD, the rail, a drawer, the inspector. */
export const FLOAT = "rounded-xl border border-line bg-panel/95 shadow-lg backdrop-blur-sm";

export function SectionHead({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <h3 className={`flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-fg-3 uppercase ${className}`}>{children}</h3>;
}

type Tone = "primary" | "quiet" | "danger";
const TONE: Record<Tone, string> = {
  primary: "bg-accent text-accent-ink hover:bg-accent-hover",
  quiet: "border border-line text-fg-2 hover:bg-raised",
  danger: "border border-err/50 text-err hover:bg-err-soft",
};

export function Button({ tone = "quiet", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  return (
    <button
      type="button"
      className={`rounded-md px-3 py-1.5 text-[13px] font-medium disabled:pointer-events-none disabled:opacity-40 ${TONE[tone]} ${className}`}
      {...rest}
    />
  );
}

/**
 * A square button holding an icon; `label` is its accessible name and its tooltip. `active` makes it a toggle (pressed
 * or not); left out, it is a plain button and says nothing of being pressed.
 */
export function IconButton({
  icon,
  label,
  active,
  badge,
  badgeLabel,
  text,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: IconName;
  label: string;
  /** a short word shown under the icon: on a phone's tab bar and from 1024 px, where the rail has the room (PRD §94 D3) */
  text?: string;
  active?: boolean;
  badge?: ReactNode;
  /** what the badge means, read out as the button's description (its name stays `label`) */
  badgeLabel?: string;
}) {
  const said = useId();
  const shown = badge !== undefined;
  return (
    <button
      type="button"
      aria-label={label}
      title={shown && badgeLabel ? `${label}: ${badgeLabel}` : label}
      aria-describedby={shown && badgeLabel ? said : undefined}
      aria-pressed={active}
      className={`relative grid shrink-0 place-items-center rounded-lg transition-colors ${
        text ? "size-10 max-sm:w-auto max-sm:min-w-14 max-sm:flex-1 lg:h-auto lg:w-[3.25rem] lg:py-1" : "size-10"
      } ${active ? "bg-accent text-accent-ink" : "text-fg-2 hover:bg-raised hover:text-fg"} ${className}`}
      {...rest}
    >
      <span className={text ? "flex flex-col items-center gap-0.5" : undefined}>
        <Icon name={icon} className={text ? "size-6 sm:size-8 lg:size-7" : undefined} />
        {text && <span className="hidden text-[10px] leading-none max-sm:block lg:block">{text}</span>}
      </span>
      {shown && (
        <span
          aria-hidden
          className="absolute -top-0.5 -right-0.5 grid min-w-4 place-items-center rounded-full bg-spore px-1 text-[10px] leading-4 text-spore-ink"
        >
          {badge}
        </span>
      )}
      {shown && badgeLabel && (
        <span id={said} hidden>
          {badgeLabel}
        </span>
      )}
    </button>
  );
}

// Monochrome utility glyphs share the 24-pixel illustration grid.
const PATHS = {
  play: "M7 4h3v2h3v2h3v2h3v4h-3v2h-3v2h-3v2H7z",
  pause: "M6 4h4v16H6zM14 4h4v16h-4z",
  close: "M5 5h3v2h2v2h4V7h2V5h3v3h-2v2h-2v4h2v2h2v3h-3v-2h-2v-2h-4v2H8v2H5v-3h2v-2h2v-4H7V8H5z",
  bell: "M10 3h4v2h3v2h2v8h2v3H3v-3h2V7h2V5h3zM10 19h4v2h-4z",
  external: "M13 3h8v8h-3V8l-7 7-2-2 7-7h-3zM3 7h7v3H6v8h8v-4h3v7H3z",
  search: "M7 3h8v2h2v2h2v8h-2v2h2v2h2v2h-3v-2h-2v-2H7v-2H5v-2H3V7h2V5h2zM8 6v2H6v4h2v2h6v-2h2V8h-2V6z",
  lens: "M8 3h8v2h3v3h2v8h-2v3h-3v2H8v-2H5v-3H3V8h2V5h3zM9 6v2H8v1H6v6h2v1h1v2h6v-2h1v-1h2V9h-2V8h-1V6zM11 8h2v2h-2zM11 12h2v5h-2z",
} as const;
/** Menu icons drawn as illustrations (web/public/ui-icons/menu/<name>.png). */
type ImageIconName = (typeof IMAGE_ICONS)[number];
const isImageIcon = (name: string): name is ImageIconName => (IMAGE_ICONS as readonly string[]).includes(name);
export type IconName = keyof typeof PATHS | ImageIconName;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  if (isImageIcon(name))
    return (
      <img
        src={iconUrl("menu", name)}
        alt=""
        aria-hidden
        draggable={false}
        className={`${className ?? "size-8"} shrink-0 object-contain [image-rendering:pixelated]`}
      />
    );
  return (
    <svg viewBox="0 0 24 24" className={className ?? "size-5"} fill="currentColor" aria-hidden>
      <path d={PATHS[name]} fillRule="evenodd" />
    </svg>
  );
}

/**
 * A surface beside the map: on a desktop a column at the left, under the HUD; on a phone a bottom sheet over the tab bar.
 * Escape closes it unless something has already taken the key (the map unfollowing, or a layer of the Escape manager, escape.ts: the
 * palette, a pinned card, the Go to menu, the notices, a tooltip, the Codex, the Lab: they settle the event). Closing it gives focus back to
 * what had it when it opened (its rail button).
 */
export function Drawer({
  label,
  title,
  onClose,
  children,
  wide = false,
}: {
  label: string;
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** wider on a large screen (the Mutations drawer's tree) */
  wide?: boolean;
}) {
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      if (opener?.isConnected && (document.activeElement === document.body || document.activeElement === null)) opener.focus();
    };
  }, []);
  useEscape(
    ESCAPE_LAYER.drawer,
    () => {
      onClose();
      return true;
    },
    true,
    "below",
  );
  return (
    <section
      aria-label={label}
      className={`panel-in pointer-events-auto absolute inset-x-2 bottom-16 z-10 flex max-h-[min(62dvh,calc(100%-9rem))] flex-col sm:inset-x-auto sm:top-[4.5rem] sm:bottom-3 sm:left-16 sm:max-h-none lg:left-[4.75rem] ${wide ? "sm:w-[22rem] lg:w-[32rem]" : "sm:w-[22rem]"} ${FLOAT}`}
    >
      <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
        <h2 className="text-[15px] font-semibold text-fg">{title}</h2>
        <button
          type="button"
          className="ml-auto grid size-8 place-items-center rounded-md text-fg-3 hover:bg-raised hover:text-fg"
          onClick={onClose}
          aria-label={`Close ${label}`}
        >
          <Icon name="close" className="size-4" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 text-sm text-fg-2">{children}</div>
    </section>
  );
}

/**
 * A dialog over the whole page (the command palette, the shortcuts sheet): focus moves into it (its first field, or the
 * panel) and goes back to what had it when it closes; Tab stays inside; Escape closes it first (the top layer of the Escape
 * manager, escape.ts, so a drawer or a follow under it stays), and so does a press on the backdrop.
 */
export function Modal({
  label,
  onClose,
  children,
  className = "",
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    (panel.current?.querySelector<HTMLElement>("input, textarea") ?? panel.current)?.focus({ preventScroll: true });
    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  useEscape(ESCAPE_LAYER.modal, () => {
    onClose();
    return true;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Tab" && panel.current) {
        const all = [...panel.current.querySelectorAll<HTMLElement>("button, input, textarea, a[href], [tabindex='0']")].filter(
          (el) => !el.hasAttribute("disabled"),
        );
        if (!all.length) return;
        const first = all[0]!;
        const last = all[all.length - 1]!;
        if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, []);
  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center bg-black/25 px-4 pt-[10dvh]"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`flex max-h-[75dvh] w-full max-w-xl flex-col overflow-hidden outline-none ${FLOAT} ${className}`}
      >
        {children}
      </div>
    </div>
  );
}

/** A key, as the shortcuts sheet and the palette show it. */
export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-grid min-w-6 place-items-center rounded border border-line-strong bg-raised px-1.5 py-0.5 font-mono text-[11px] leading-none text-fg-2">
      {children}
    </kbd>
  );
}
