import React, { useEffect, useRef, useState } from 'react';

interface SearchableItemDropdownProps {
  value: string;
  items: string[];
  onChange: (value: string) => void;
  onBlur?: () => void;
  className?: string;
  placeholder?: string;
}

export const SearchableItemDropdown: React.FC<SearchableItemDropdownProps> = ({
  value,
  items,
  onChange,
  onBlur,
  className = '',
  placeholder = 'Select item',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const uniqueItems = Array.from(new Set(items.filter(Boolean))).sort((a, b) => a.localeCompare(b));
  const filtered = query.trim()
    ? uniqueItems.filter((item) => item.toLowerCase().includes(query.trim().toLowerCase()))
    : uniqueItems;

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
        onBlur?.();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open, onBlur]);

  useEffect(() => {
    if (open) {
      setHighlight(0);
      inputRef.current?.focus();
    }
  }, [open]);

  const selectItem = (item: string) => {
    onChange(item);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setOpen(true);
        e.preventDefault();
      }
      return;
    }
    if (e.key === 'Tab') {
      setOpen(false);
      setQuery('');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[highlight]) selectItem(filtered[highlight]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      setQuery('');
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <input
        ref={inputRef}
        type="text"
        value={open ? query : value}
        placeholder={placeholder}
        className={className}
        onFocus={() => {
          setOpen(true);
          setQuery('');
        }}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        readOnly={false}
      />
      {open && (
        <div className="absolute z-50 mt-1 w-full max-h-56 overflow-y-auto rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151a23] shadow-lg">
          {filtered.length === 0 ? (
            <div className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">No items found</div>
          ) : (
            filtered.map((item, index) => (
              <button
                type="button"
                key={item}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectItem(item)}
                className={`block w-full text-left px-3 py-2 text-xs ${
                  index === highlight
                    ? 'bg-amber-100 text-amber-900 dark:bg-amber-400/20 dark:text-amber-200'
                    : 'hover:bg-slate-50 dark:hover:bg-white/[0.05] text-slate-700 dark:text-slate-200'
                }`}
              >
                {item}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
