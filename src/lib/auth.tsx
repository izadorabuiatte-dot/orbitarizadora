import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  deleteUser,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { deleteDoc, doc } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";

export interface AppUser {
  id: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  isGuest?: boolean;
}

interface AuthState {
  user: AppUser | null;
  loading: boolean;
  calendarToken: string | null;
  signInWithGoogle: () => Promise<void>;
  connectGoogleCalendar: () => Promise<string | null>;
  disconnectGoogleCalendar: () => void;
  signInAsGuest: () => void;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const GUEST_USER: AppUser = {
  id: "guest-user",
  email: "izadora@astraplan.app",
  displayName: "Izadora",
  photoURL: null,
  emailVerified: true,
  isGuest: true,
};

// In-memory cache ONLY for Google OAuth access token (never localStorage/sessionStorage).
let cachedCalendarToken: string | null = null;

function mapFirebaseUser(fbUser: FirebaseUser): AppUser {
  return {
    id: fbUser.uid,
    email: fbUser.email,
    displayName: fbUser.displayName,
    photoURL: fbUser.photoURL,
    emailVerified: fbUser.emailVerified,
    isGuest: false,
  };
}

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  calendarToken: null,
  signInWithGoogle: async () => {},
  connectGoogleCalendar: async () => null,
  disconnectGoogleCalendar: () => {},
  signInAsGuest: () => {},
  signOut: async () => {},
  deleteAccount: async () => {},
});

/** Apaga todas as chaves locais do Órbita (perfil, planner, prefs, tema). */
function clearLocalAccountData() {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k) keys.push(k);
  }
  for (const k of keys) {
    if (k.startsWith("astraplan") || k === "study-planner-v1" || k === "theme") {
      localStorage.removeItem(k);
    }
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [calendarToken, setCalendarToken] = useState<string | null>(cachedCalendarToken);

  useEffect(() => {
    const guestStored = localStorage.getItem("astraplan_guest");
    if (guestStored) {
      try {
        const parsed = JSON.parse(guestStored) as AppUser;
        if (parsed?.id === "guest-user") {
          setUser(parsed);
          setLoading(false);
          return;
        }
      } catch {
        localStorage.removeItem("astraplan_guest");
      }
    }

    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        localStorage.removeItem("astraplan_guest");
        setUser(mapFirebaseUser(fbUser));
        setCalendarToken(cachedCalendarToken);
      } else {
        cachedCalendarToken = null;
        setCalendarToken(null);
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    localStorage.removeItem("astraplan_guest");
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedCalendarToken = credential.accessToken;
      setCalendarToken(credential.accessToken);
    }
    setUser(mapFirebaseUser(result.user));
  };

  const connectGoogleCalendar = async (): Promise<string | null> => {
    localStorage.removeItem("astraplan_guest");
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken ?? null;
    cachedCalendarToken = token;
    setCalendarToken(token);
    setUser(mapFirebaseUser(result.user));
    return token;
  };

  const disconnectGoogleCalendar = () => {
    cachedCalendarToken = null;
    setCalendarToken(null);
  };

  const signInAsGuest = () => {
    cachedCalendarToken = null;
    setCalendarToken(null);
    localStorage.setItem("astraplan_guest", JSON.stringify(GUEST_USER));
    setUser(GUEST_USER);
    setLoading(false);
  };

  const signOut = async () => {
    cachedCalendarToken = null;
    setCalendarToken(null);
    localStorage.removeItem("astraplan_guest");
    setUser(null);
    await firebaseSignOut(auth).catch(() => {});
  };

  /**
   * Exclusão permanente da conta (LGPD / exigência das lojas):
   * 1) desarma a sincronização (senão o planner é recriado no Firestore),
   * 2) apaga planner/{uid} e users/{uid} (regras permitem ao dono),
   * 3) apaga o usuário do Firebase Auth (reautenticando no Google se o
   *    login estiver antigo — "auth/requires-recent-login"),
   * 4) limpa todos os dados locais e encerra a sessão.
   * Visitante: apaga só os dados deste aparelho e recarrega.
   */
  const deleteAccount = async () => {
    const fbUser = auth.currentUser;
    if (!fbUser) {
      window.dispatchEvent(new Event("astraplan:account-deleting"));
      clearLocalAccountData();
      window.location.href = "/entrar";
      return;
    }

    window.dispatchEvent(new Event("astraplan:account-deleting"));
    await deleteDoc(doc(db, "planner", fbUser.uid));
    await deleteDoc(doc(db, "users", fbUser.uid));

    try {
      await deleteUser(fbUser);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== "auth/requires-recent-login") throw err;
      await reauthenticateWithPopup(fbUser, new GoogleAuthProvider());
      await deleteUser(fbUser);
    }

    cachedCalendarToken = null;
    setCalendarToken(null);
    clearLocalAccountData();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        calendarToken,
        signInWithGoogle,
        connectGoogleCalendar,
        disconnectGoogleCalendar,
        signInAsGuest,
        signOut,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
