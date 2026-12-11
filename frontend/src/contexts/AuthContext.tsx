import type { Session, User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ApiError } from "@/services/api";
import { isSupabaseConfigured, supabase } from "@/services/supabase";
import { getMyProfile } from "@/services/userService";
import type { UserProfile } from "@/types/user";

export type OAuthProvider = "google" | "github";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  profileError: string | null;
  refreshProfile: () => Promise<UserProfile | null>;
  signInWithOAuth: (provider: OAuthProvider) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  const sessionRef = useRef<Session | null>(null);
  const mountedRef = useRef<boolean>(true);

  const loadProfileForSession = useCallback(
    async (activeSession: Session | null): Promise<UserProfile | null> => {
      if (!activeSession?.access_token) {
        if (mountedRef.current) {
          setProfile(null);
          setProfileError(null);
        }
        return null;
      }

      try {
        const fetched = await getMyProfile(activeSession.access_token);
        if (mountedRef.current) {
          setProfile(fetched);
          setProfileError(null);
        }
        return fetched;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          await supabase.auth.signOut();
          if (mountedRef.current) {
            sessionRef.current = null;
            setSession(null);
            setUser(null);
            setProfile(null);
            setProfileError(null);
          }
          return null;
        }
        if (mountedRef.current) {
          setProfileError(
            err instanceof Error
              ? err.message
              : "Unable to load profile from OmniChat API.",
          );
        }
        return null;
      }
    },
    [],
  );

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    const { data } = await supabase.auth.getSession();
    const activeSession = data.session ?? sessionRef.current;
    if (mountedRef.current && activeSession) {
      sessionRef.current = activeSession;
      setSession(activeSession);
      setUser(activeSession.user);
    }
    return loadProfileForSession(activeSession);
  }, [loadProfileForSession]);

  const signInWithOAuth = useCallback(
    async (provider: OAuthProvider): Promise<void> => {
      if (!isSupabaseConfigured) {
        throw new Error(
          "Authentication is not configured. Please check Supabase environment variables.",
        );
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        throw new Error(error.message || `Unable to sign in with ${provider}.`);
      }
    },
    [],
  );

  const signOut = useCallback(async (): Promise<void> => {
    await supabase.auth.signOut();
    if (mountedRef.current) {
      sessionRef.current = null;
      setSession(null);
      setUser(null);
      setProfile(null);
      setProfileError(null);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    if (!isSupabaseConfigured) {
      setLoading(false);
      return () => {
        mountedRef.current = false;
      };
    }

    let initialHandled = false;

    const hydrate = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mountedRef.current) return;
        initialHandled = true;
        sessionRef.current = data.session;
        setSession(data.session);
        setUser(data.session?.user ?? null);
        if (data.session) {
          await loadProfileForSession(data.session);
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    };

    void hydrate();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mountedRef.current) return;

      // Avoid double-fetching during initial mount hydration
      if (event === "INITIAL_SESSION" && initialHandled) {
        return;
      }

      sessionRef.current = nextSession;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (!nextSession) {
        setProfile(null);
        setProfileError(null);
        setLoading(false);
        return;
      }

      void (async () => {
        if (mountedRef.current && !profile) {
          setLoading(true);
        }
        await loadProfileForSession(nextSession);
        if (mountedRef.current) {
          setLoading(false);
        }
      })();
    });

    return () => {
      mountedRef.current = false;
      subscription.unsubscribe();
    };
  }, [loadProfileForSession]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        profileError,
        refreshProfile,
        signInWithOAuth,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
