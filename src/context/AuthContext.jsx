import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [role, setRole] = useState(null);
    const [loading, setLoading] = useState(true);

    // Fetch full profile and role from 'users' table (never called inside onAuthStateChange directly)
    const fetchUserProfile = useCallback(async (email) => {
        if (!email) {
            setProfile(null);
            setRole(null);
            return;
        }
        try {
            const { data, error } = await supabase
                .from('users')
                .select('*, roles(role_name)')
                .ilike('email', email.trim())
                .maybeSingle();

            if (error) throw error;

            if (data) {
                setProfile(data);
                setRole(data.roles?.role_name || (data.role_id === 1 ? 'super_admin' : 'member'));
            } else {
                setProfile(null);
                setRole(null);
            }
        } catch (err) {
            console.error('Error fetching user profile:', err?.message);
        }
    }, []);

    useEffect(() => {
        let mounted = true;

        const initSession = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!mounted) return;
                if (session?.user) {
                    setUser(session.user);
                    await fetchUserProfile(session.user.email);
                } else {
                    setUser(null);
                    setProfile(null);
                    setRole(null);
                }
            } catch (error) {
                console.error('Error fetching initial auth session:', error);
            } finally {
                if (mounted) setLoading(false);
            }
        };

        initSession();

        // Keep callback synchronous to avoid Supabase v2 auth lock deadlocks
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (!mounted) return;
            if (event === 'INITIAL_SESSION') return; // handled by initSession

            if (session?.user) {
                setUser(session.user);
                // Defer profile fetch outside the auth callback
                setTimeout(() => {
                    if (mounted) fetchUserProfile(session.user.email);
                }, 0);
            } else {
                setUser(null);
                setProfile(null);
                setRole(null);
            }
            setLoading(false);
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, [fetchUserProfile]);

    const logout = useCallback(async () => {
        try {
            const { error } = await supabase.auth.signOut();
            if (error) console.error('Sign out error:', error.message);
        } finally {
            setUser(null);
            setProfile(null);
            setRole(null);
        }
    }, []);

    const isAdmin =
        role === 'super_admin' ||
        role === 'admin' ||
        profile?.role_id === 1 ||
        user?.email?.toLowerCase() === 'amnijam60@gmail.com';

    const value = {
        user,
        profile,
        role,
        loading,
        logout,
        refreshProfile: () => fetchUserProfile(user?.email),
        isAdmin,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
