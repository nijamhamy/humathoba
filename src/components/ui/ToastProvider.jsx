import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X, AlertTriangle } from 'lucide-react';

const ToastContext = createContext(null);

let toastCounter = 0;

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const [confirmDialog, setConfirmDialog] = useState(null);
    const confirmResolverRef = useRef(null);

    const dismiss = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const showToast = useCallback((type, message, duration = 4000) => {
        const id = ++toastCounter;
        setToasts((prev) => [...prev.slice(-4), { id, type, message }]);
        if (duration > 0) {
            setTimeout(() => {
                setToasts((prev) => prev.filter((t) => t.id !== id));
            }, duration);
        }
        return id;
    }, []);

    const toast = {
        success: (msg, duration) => showToast('success', msg, duration),
        error: (msg, duration = 5500) => showToast('error', msg, duration),
        info: (msg, duration) => showToast('info', msg, duration),
        warning: (msg, duration = 4500) => showToast('warning', msg, duration),
    };

    const confirm = useCallback(({
        title = 'Confirm Action',
        message = 'Are you sure you want to proceed?',
        confirmText = 'Confirm',
        cancelText = 'Cancel',
        variant = 'danger', // 'danger' | 'primary'
    } = {}) => {
        return new Promise((resolve) => {
            confirmResolverRef.current = resolve;
            setConfirmDialog({ title, message, confirmText, cancelText, variant });
        });
    }, []);

    const handleConfirmResult = useCallback((result) => {
        setConfirmDialog(null);
        if (confirmResolverRef.current) {
            confirmResolverRef.current(result);
            confirmResolverRef.current = null;
        }
    }, []);

    useEffect(() => {
        if (!confirmDialog) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') handleConfirmResult(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [confirmDialog, handleConfirmResult]);

    return (
        <ToastContext.Provider value={{ toast, confirm }}>
            {children}

            {/* Toast Stack */}
            <div
                aria-live="polite"
                aria-atomic="false"
                className="fixed bottom-4 right-4 left-4 sm:left-auto z-[120] flex flex-col gap-2.5 sm:max-w-sm pointer-events-none"
            >
                {toasts.map((t) => {
                    const styles = {
                        success: 'bg-slate-900/95 border-emerald-500/40 text-emerald-100',
                        error: 'bg-slate-900/95 border-rose-500/40 text-rose-100',
                        warning: 'bg-slate-900/95 border-amber-500/40 text-amber-100',
                        info: 'bg-slate-900/95 border-sky-500/40 text-sky-100',
                    }[t.type] || 'bg-slate-900/95 border-slate-700 text-slate-100';

                    const Icon = {
                        success: CheckCircle2,
                        error: AlertCircle,
                        warning: AlertTriangle,
                        info: Info,
                    }[t.type] || Info;

                    const iconColor = {
                        success: 'text-emerald-400',
                        error: 'text-rose-400',
                        warning: 'text-amber-400',
                        info: 'text-sky-400',
                    }[t.type] || 'text-slate-400';

                    return (
                        <div
                            key={t.id}
                            role="status"
                            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-2xl animate-fadeIn ${styles}`}
                        >
                            <Icon size={18} className={`shrink-0 mt-0.5 ${iconColor}`} />
                            <p className="text-xs sm:text-sm font-medium leading-relaxed flex-1 break-words">
                                {t.message}
                            </p>
                            <button
                                type="button"
                                onClick={() => dismiss(t.id)}
                                aria-label="Dismiss notification"
                                className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors shrink-0"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    );
                })}
            </div>

            {/* Global Confirmation Modal */}
            {confirmDialog && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="confirm-dialog-title"
                    className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
                    onClick={() => handleConfirmResult(false)}
                >
                    <div
                        className="w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-6 space-y-4 animate-scaleIn"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start gap-3.5">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                                confirmDialog.variant === 'danger'
                                    ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                                    : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                            }`}>
                                <AlertTriangle size={20} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <h3 id="confirm-dialog-title" className="text-base font-bold text-white">
                                    {confirmDialog.title}
                                </h3>
                                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed whitespace-pre-line">
                                    {confirmDialog.message}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2.5 pt-2">
                            <button
                                type="button"
                                onClick={() => handleConfirmResult(false)}
                                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-semibold transition-colors"
                            >
                                {confirmDialog.cancelText}
                            </button>
                            <button
                                type="button"
                                onClick={() => handleConfirmResult(true)}
                                className={`px-4 py-2.5 rounded-xl text-white text-xs sm:text-sm font-bold transition-colors shadow-lg ${
                                    confirmDialog.variant === 'danger'
                                        ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-950/40'
                                        : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-950/40'
                                }`}
                            >
                                {confirmDialog.confirmText}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return ctx;
}
