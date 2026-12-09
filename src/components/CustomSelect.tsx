import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  color?: string;
  badge?: string;
  description?: string;
}

interface CustomSelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  leadingIcon?: ReactNode;
  leadingDotColor?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
  align?: "left" | "right";
  size?: "xs" | "sm" | "md";
  triggerClassName?: string;
  menuClassName?: string;
  title?: string;
}

export function CustomSelect({
  value,
  options,
  onChange,
  ariaLabel,
  placeholder = "Select...",
  leadingIcon,
  leadingDotColor,
  searchable = false,
  searchPlaceholder = "Filter...",
  disabled = false,
  align = "left",
  size = "sm",
  triggerClassName = "",
  menuClassName = "",
  title,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const [openUpward, setOpenUpward] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.badge && o.badge.toLowerCase().includes(q)),
    );
  }, [options, query]);

  const openMenu = () => {
    if (disabled) return;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 260 && rect.top > spaceBelow);
    }
    setQuery("");
    const currentIndex = Math.max(
      0,
      options.findIndex((o) => o.value === value),
    );
    setActiveIdx(currentIndex);
    setOpen(true);
  };

  const closeMenu = (restoreFocus = false) => {
    setOpen(false);
    setQuery("");
    if (restoreFocus) {
      window.setTimeout(() => triggerRef.current?.focus(), 0);
    }
  };

  const selectValue = (nextVal: string) => {
    onChange(nextVal);
    closeMenu(true);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        closeMenu(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (open && searchable) {
      window.setTimeout(() => searchRef.current?.focus(), 12);
    }
  }, [open, searchable]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-option-index="${activeIdx}"]`,
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [activeIdx, open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!open) {
      if (
        e.key === "Enter" ||
        e.key === " " ||
        e.key === "ArrowDown" ||
        e.key === "ArrowUp"
      ) {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeMenu(true);
      return;
    }
    if (e.key === "Tab") {
      closeMenu(false);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIdx((i) => (i + 1) % filtered.length);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIdx((i) => (i - 1 + filtered.length) % filtered.length);
      }
      return;
    }
    if (e.key === "Home") {
      e.preventDefault();
      setActiveIdx(0);
      return;
    }
    if (e.key === "End") {
      e.preventDefault();
      if (filtered.length > 0) setActiveIdx(filtered.length - 1);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[activeIdx];
      if (target) selectValue(target.value);
    }
  };

  const sizeClasses =
    size === "xs"
      ? "h-6 px-2 text-[11px] gap-1.5 rounded-md"
      : size === "md"
        ? "h-8 px-2.5 text-[12px] gap-1.5 rounded-lg"
        : "h-7 px-2.5 text-[11.5px] gap-1.5 rounded-md";

  const dotColor = leadingDotColor ?? selectedOption?.color;

  return (
    <div ref={rootRef} className="relative inline-flex" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        title={title}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        className={`pressable inline-flex items-center justify-between border outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50 focus-visible:border-[var(--accent)] ${sizeClasses} ${
          disabled
            ? "opacity-50 cursor-not-allowed"
            : "cursor-pointer"
        } ${
          triggerClassName ||
          "bg-[var(--bg-canvas)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-primary)]"
        }`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0">
          {leadingIcon && <span className="shrink-0 text-[var(--text-muted)]">{leadingIcon}</span>}
          {!leadingIcon && dotColor && (
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: dotColor }}
            />
          )}
          <span className="truncate">{selectedOption?.label ?? placeholder}</span>
        </span>
        <ChevronDown
          size={12}
          strokeWidth={1.6}
          className={`shrink-0 text-[var(--text-muted)] ui-transition ${
            open ? "rotate-180 text-[var(--text-primary)]" : ""
          }`}
        />
      </button>

      {open && (
        <div
          className={`anim-popover-in absolute z-50 rounded-lg menu-surface overflow-hidden flex flex-col ${
            openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"
          } ${align === "right" ? "right-0" : "left-0"} ${
            menuClassName || "min-w-[180px] max-w-[260px]"
          }`}
        >
          {searchable && (
            <div className="px-2.5 py-2 border-b border-[var(--border-hairline)] flex items-center gap-1.5">
              <Search size={12} strokeWidth={1.5} className="text-[var(--text-muted)] shrink-0" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIdx(0);
                }}
                placeholder={searchPlaceholder}
                className="flex-1 min-w-0 bg-transparent text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
              />
            </div>
          )}

          <div
            ref={listRef}
            role="listbox"
            aria-label={ariaLabel}
            className="max-h-[240px] overflow-y-auto p-1 space-y-0.5"
          >
            {filtered.length === 0 ? (
              <div className="px-2.5 py-4 text-center text-[11.5px] text-[var(--text-muted)]">
                No matching options
              </div>
            ) : (
              filtered.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === activeIdx;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-option-index={idx}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectValue(opt.value);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-left text-[12px] ui-transition cursor-pointer ${
                      isHighlighted
                        ? "bg-[var(--bg-active)] text-[var(--text-primary)]"
                        : isSelected
                          ? "text-[var(--text-primary)] font-medium"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {opt.color && (
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: opt.color }}
                        />
                      )}
                      <span className="truncate">{opt.label}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      {opt.badge && (
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && (
                        <Check size={12.5} strokeWidth={2} className="text-[var(--accent)]" />
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
