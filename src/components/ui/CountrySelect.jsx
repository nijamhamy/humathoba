import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Globe2, ChevronDown, Search, Check, X } from 'lucide-react';
import { WORLD_COUNTRIES, POPULAR_COUNTRIES } from '../../data/countries';

export default function CountrySelect({
    value,
    onChange,
    error = '',
    id = 'country-select',
}) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const containerRef = useRef(null);
    const searchInputRef = useRef(null);

    // Close dropdown on click outside or Escape key
    useEffect(() => {
        if (!open) return;
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    // Auto-focus search input when opening
    useEffect(() => {
        if (open) {
            setTimeout(() => searchInputRef.current?.focus(), 40);
        } else {
            setSearch('');
        }
    }, [open]);

    const filteredCountries = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return WORLD_COUNTRIES;
        return WORLD_COUNTRIES.filter((c) => c.toLowerCase().includes(q));
    }, [search]);

    const handlePick = (country) => {
        onChange(country);
        setOpen(false);
    };

    return (
        <div ref={containerRef} className="relative">
            {/* Trigger Button (Read-only selection — users MUST select from the list) */}
            <button
                id={id}
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((prev) => !prev)}
                className={`w-full flex items-center justify-between gap-2 bg-slate-950 border rounded-xl pl-11 pr-4 py-3 text-sm text-left transition-colors focus:outline-none ${
                    error
                        ? 'border-rose-500/70 focus:border-rose-400'
                        : open
                            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                            : 'border-slate-800 hover:border-slate-700'
                }`}
            >
                <Globe2
                    size={17}
                    className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${
                        value ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                />
                <span className={`truncate ${value ? 'text-white font-medium' : 'text-slate-500'}`}>
                    {value || 'Select your country from list...'}
                </span>
                <ChevronDown
                    size={16}
                    className={`text-slate-400 shrink-0 transition-transform duration-200 ${
                        open ? 'rotate-180 text-emerald-400' : ''
                    }`}
                />
            </button>

            {/* Dropdown Panel with Search + Smooth Scrollable World Countries List */}
            {open && (
                <div
                    role="listbox"
                    aria-label="Select country"
                    className="absolute left-0 right-0 mt-2 z-50 bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl overflow-hidden animate-fadeIn"
                >
                    {/* Search Box inside Dropdown */}
                    <div className="p-2.5 border-b border-slate-800 bg-slate-950/70">
                        <div className="relative">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search country (e.g. Sri Lanka, Qatar, UK)..."
                                className="w-full pl-9 pr-8 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={() => setSearch('')}
                                    aria-label="Clear country search"
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                                >
                                    <X size={13} />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Scrollable Countries List */}
                    <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
                        {/* Quick Popular Countries section when not searching */}
                        {!search.trim() && (
                            <>
                                <p className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-400/90">
                                    Popular Locations
                                </p>
                                {POPULAR_COUNTRIES.map((country) => {
                                    const selected = value === country;
                                    return (
                                        <button
                                            key={`pop-${country}`}
                                            type="button"
                                            role="option"
                                            aria-selected={selected}
                                            onClick={() => handlePick(country)}
                                            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-sm transition-colors ${
                                                selected
                                                    ? 'bg-emerald-500/20 text-emerald-300 font-bold'
                                                    : 'text-slate-200 hover:bg-slate-800'
                                            }`}
                                        >
                                            <span>{country}</span>
                                            {selected && <Check size={15} className="text-emerald-400 shrink-0" />}
                                        </button>
                                    );
                                })}
                                <div className="my-1.5 border-t border-slate-800" />
                                <p className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    All Countries (A – Z)
                                </p>
                            </>
                        )}

                        {filteredCountries.length > 0 ? (
                            filteredCountries.map((country) => {
                                const selected = value === country;
                                return (
                                    <button
                                        key={country}
                                        type="button"
                                        role="option"
                                        aria-selected={selected}
                                        onClick={() => handlePick(country)}
                                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-sm transition-colors ${
                                            selected
                                                ? 'bg-emerald-500/20 text-emerald-300 font-bold'
                                                : 'text-slate-200 hover:bg-slate-800'
                                        }`}
                                    >
                                        <span>{country}</span>
                                        {selected && <Check size={15} className="text-emerald-400 shrink-0" />}
                                    </button>
                                );
                            })
                        ) : (
                            <p className="py-6 text-center text-xs text-slate-400">
                                No country matched &ldquo;{search}&rdquo;.
                            </p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
