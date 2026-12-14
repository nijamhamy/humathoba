import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Loader2, ShieldAlert, Clock } from 'lucide-react';

export default function ProtectedRoute({ children, requireAdmin = false }) {
    const { user, profile, isAdmin, loading, logout } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div
                role="status"
                aria-label="Verifying session"
                className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-3 text-emerald-400"
            >
                <Loader2 size={36} className="animate-spin" />
                <span className="text-xs font-medium text-slate-400">Verifying access...</span>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (requireAdmin && !isAdmin) {
        return <Navigate to="/" replace />;
    }

    // Block unapproved / rejected non-admin users from accessing member portal
    if (!requireAdmin && !isAdmin && profile && profile.approval_status && profile.approval_status !== 'approved') {
        const isPending = profile.approval_status === 'pending';
        return (
            <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center shadow-2xl space-y-4">
                    <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center border ${
                        isPending
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                    }`}>
                        {isPending ? <Clock size={30} /> : <ShieldAlert size={30} />}
                    </div>
                    <h1 className="text-xl font-bold text-white">
                        {isPending ? 'Account Pending Approval' : 'Account Access Restricted'}
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                        {isPending
                            ? 'Your alumni membership registration is currently under review by the OBA administration. You will gain full portal access once approved.'
                            : 'Your membership request was not approved. Please contact the Majlisul Hamiyyeen administration for assistance.'}
                    </p>
                    <button
                        type="button"
                        onClick={async () => {
                            await logout();
                        }}
                        className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors"
                    >
                        Sign Out & Return to Login
                    </button>
                </div>
            </div>
        );
    }

    return children;
}
