import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { COUNTRIES, countryByCode, codeToFlagEmoji } from '../../utils/countries';

/**
 * CountrySelect — themed searchable country dropdown (Pass C / Task 6).
 *
 * Props:
 *   value       — ISO 3166-1 alpha-2 code, e.g. "PK"
 *   onChange    — receives the alpha-2 code on selection
 *   name        — optional, used for native form submission via a hidden input
 *   placeholder — fallback placeholder when no country is selected
 *   error       — boolean; renders the error ring/border when true
 *   disabled    — disables the trigger
 *   className   — extra classes applied to the trigger button
 *
 * Keyboard / a11y: type-to-search via the embedded input; Escape closes the
 * panel; the list is render-windowed implicitly by the underlying browser
 * since it's a short (~250-item) absolute-positioned scrollable list.
 */
export default function CountrySelect({
    value,
    onChange,
    name,
    placeholder = 'Select country',
    error = false,
    disabled = false,
    className = '',
}) {
    const [open, setOpen]     = useState(false);
    const [search, setSearch] = useState('');
    const rootRef             = useRef(null);
    const inputRef            = useRef(null);

    const selected = useMemo(() => countryByCode(value), [value]);
    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return COUNTRIES;
        return COUNTRIES.filter((c) =>
            c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
        );
    }, [search]);

    useEffect(() => {
        if (!open) return;
        const onDocClick = (e) => {
            if (rootRef.current && !rootRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onDocClick);
        document.addEventListener('keydown', onKey);
        // Focus the search input on open.
        setTimeout(() => inputRef.current?.focus(), 0);
        return () => {
            document.removeEventListener('mousedown', onDocClick);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    const pick = (code) => {
        onChange?.(code);
        setOpen(false);
        setSearch('');
    };

    return (
        <div ref={rootRef} className="relative">
            {name && <input type="hidden" name={name} value={value || ''} />}

            <button
                type="button"
                onClick={() => !disabled && setOpen((o) => !o)}
                disabled={disabled}
                className={[
                    'w-full px-4 py-3 border rounded-xl text-sm flex items-center justify-between',
                    'focus:outline-none focus:ring-1 focus:ring-primary',
                    'disabled:bg-gray-50 disabled:cursor-not-allowed',
                    error ? 'border-red-500' : 'border-gray-200',
                    'bg-white text-left',
                    className,
                ].join(' ')}
            >
                <span className="flex items-center gap-2 truncate">
                    {selected ? (
                        <>
                            <span aria-hidden className="text-lg leading-none">{codeToFlagEmoji(selected.code)}</span>
                            <span className="text-guardian-navy truncate">{selected.name}</span>
                            <span className="text-gray-400 text-xs flex-shrink-0">({selected.code})</span>
                        </>
                    ) : (
                        <span className="text-gray-400">{placeholder}</span>
                    )}
                </span>
                <ChevronDown size={16} className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
                <div className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
                    <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-100">
                        <Search size={14} className="text-gray-400 flex-shrink-0" />
                        <input
                            ref={inputRef}
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search countries…"
                            className="flex-1 text-sm bg-transparent focus:outline-none"
                        />
                    </div>
                    <div className="max-h-64 overflow-y-auto py-1">
                        {filtered.length === 0 ? (
                            <div className="px-4 py-6 text-center text-sm text-gray-400">No countries match.</div>
                        ) : filtered.map((c) => {
                            const isActive = c.code === value;
                            return (
                                <button
                                    key={c.code}
                                    type="button"
                                    onClick={() => pick(c.code)}
                                    className={[
                                        'w-full flex items-center gap-2 px-4 py-2 text-sm text-left',
                                        isActive
                                            ? 'bg-primary/10 text-guardian-navy'
                                            : 'hover:bg-gray-50 text-guardian-navy',
                                    ].join(' ')}
                                >
                                    <span aria-hidden className="text-lg leading-none">{codeToFlagEmoji(c.code)}</span>
                                    <span className="flex-1 truncate">{c.name}</span>
                                    <span className="text-gray-400 text-xs">{c.code}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
