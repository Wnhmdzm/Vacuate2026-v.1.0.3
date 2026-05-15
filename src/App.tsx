import React, { useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile
} from 'firebase/auth';
import { doc, getDoc, setDoc, query, collection, getDocs } from 'firebase/firestore';
import { auth, db, logAuditAction } from './lib/firebase';
import LandingPage from './components/LandingPage';
import Dashboard from './components/Dashboard';
import { UserRole } from './types';
import { RefreshCw, Mail, Lock, User as UserIcon, X, ArrowLeft, Shield } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'landing' | 'dashboard' | 'auth'>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'reset'>('login');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        if (user) {
          setUser(user);
          const organizationId = user.uid;
          const userRef = doc(db, 'organizations', organizationId, 'users', user.uid);
          const orgRef = doc(db, 'organizations', organizationId);
          
          const [userSnap, orgSnap] = await Promise.all([
            getDoc(userRef),
            getDoc(orgRef)
          ]);
          
          // Ensure both user and organization documents exist (Fixes legacy users)
          if (!userSnap.exists() || !orgSnap.exists()) {
            await setDoc(userRef, {
              id: user.uid,
              name: user.displayName || name || 'Manager',
              email: user.email || email || '',
              role: UserRole.MANAGER,
              organizationId: organizationId,
              isPresent: false,
              createdAt: Date.now()
            }, { merge: true });

            await setDoc(orgRef, {
              id: organizationId,
              name: `${name || user.displayName || 'My'} Workspace`,
              plan: 'Free Trial',
              ownerId: user.uid,
              createdAt: Date.now(),
              lastActivityAt: Date.now()
            }, { merge: true });
            
            logAuditAction(organizationId, 'Workspace Sync', `Registry structural compliance verified for ${user.email}`);
          }
          setView('dashboard');
          logAuditAction(organizationId, 'System Access', `Authenticated as Manager`);
        } else {
          setUser(null);
          if (view !== 'auth') setView('landing');
        }
      } catch (error) {
        console.error("Auth state change error:", error);
        if (user) setView('dashboard');
        else setView('landing');
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []); // Remove name/email from deps to avoid re-triggering logic on input

  const handleGoogleSignIn = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    const provider = new GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/gmail.send');
    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        sessionStorage.setItem('google_access_token', credential.accessToken);
      }
    } catch (error: any) {
      if (error.code !== 'auth/popup-closed-by-user' && error.code !== 'auth/cancelled-popup-request') {
        alert("Sign in failed: " + error.message);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSigningIn) return;
    setIsSigningIn(true);

    try {
      if (authMode === 'signup') {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
      } else if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
      } else if (authMode === 'reset') {
        await sendPasswordResetEmail(auth, email);
        alert("Password reset email sent! Please check your inbox.");
        setAuthMode('login');
      }
    } catch (error: any) {
      alert("Authentication Error: " + error.message);
    } finally {
      setIsSigningIn(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <RefreshCw className="mx-auto h-12 w-12 animate-spin text-red-600 mb-4" />
          <p className="text-sm font-black uppercase tracking-widest text-slate-400">Securing Session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {view === 'landing' && (
        <LandingPage 
          onGetStarted={() => {
            setAuthMode('signup');
            setView('auth');
          }} 
          isSigningIn={isSigningIn} 
        />
      )}

      {view === 'auth' && (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
          <div className="w-full max-w-md space-y-8 rounded-[2.5rem] bg-white p-10 shadow-2xl shadow-slate-200/50">
            <button 
              onClick={() => setView('landing')}
              className="group flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-400 hover:text-slate-900 transition-all"
            >
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              Return
            </button>

            <div className="text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-red-600 shadow-xl shadow-red-500/20">
                <Shield className="h-10 w-10 text-white" />
              </div>
              <h2 className="mt-8 text-3xl font-black text-slate-900 tracking-tight leading-tight">
                {authMode === 'signup' ? 'Workspace Core' : authMode === 'login' ? 'Security Portal' : 'Access Recovery'}
              </h2>
              <p className="mt-3 text-sm font-medium text-slate-500 leading-relaxed">
                {authMode === 'signup' ? 'Establish your site management credentials.' : authMode === 'login' ? 'Authenticate to access evacuation controls.' : 'Verify your identity to reset your password.'}
              </p>
            </div>

            <form onSubmit={handleEmailAuth} className="mt-10 space-y-4">
              {authMode === 'signup' && (
                <div className="group relative">
                  <UserIcon className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-red-500" />
                  <input
                    type="text"
                    required
                    placeholder="Registry Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-5 pl-14 pr-5 text-sm font-bold placeholder:text-slate-400 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-red-500/5 transition-all"
                  />
                </div>
              )}
              <div className="group relative">
                <Mail className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-red-500" />
                <input
                  type="email"
                  required
                  placeholder="Manager Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-5 pl-14 pr-5 text-sm font-bold placeholder:text-slate-400 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-red-500/5 transition-all"
                />
              </div>
              {authMode !== 'reset' && (
                <div className="group relative">
                  <Lock className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-red-500" />
                  <input
                    type="password"
                    required
                    placeholder="Access Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-5 pl-14 pr-5 text-sm font-bold placeholder:text-slate-400 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-red-500/5 transition-all"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isSigningIn}
                className="group relative w-full overflow-hidden rounded-2xl bg-slate-900 py-5 text-xs font-black uppercase tracking-[0.2em] text-white shadow-xl shadow-slate-200 transition-all hover:bg-red-600 hover:shadow-red-500/20 active:scale-[0.98] disabled:opacity-50"
              >
                <span className="relative z-10">
                  {isSigningIn ? 'Processing...' : authMode === 'signup' ? 'Deploy Workspace' : authMode === 'login' ? 'Authenticate' : 'Request Link'}
                </span>
              </button>
            </form>

            {authMode !== 'reset' && (
              <div className="relative my-10 flex items-center justify-center">
                <div className="absolute h-px w-full bg-slate-100" />
                <span className="relative z-10 bg-white px-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-300">Fast Track Access</span>
              </div>
            )}

            {authMode !== 'reset' && (
              <button
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className="flex w-full items-center justify-center gap-4 rounded-2xl border border-slate-200 bg-white py-5 text-sm font-black text-slate-700 transition-all hover:bg-slate-50 hover:border-slate-300 active:scale-[0.98] disabled:opacity-50"
              >
                <img src="https://www.google.com/favicon.ico" alt="Google" className="h-5 w-5 grayscale contrast-125" />
                Corporate Google Login
              </button>
            )}

            <div className="mt-10 text-center flex flex-col gap-4">
              {authMode === 'login' && (
                <button onClick={() => setAuthMode('reset')} className="text-xs font-bold text-slate-400 hover:text-red-600 transition-colors">
                  Recovery Mode
                </button>
              )}
              <p className="text-xs font-bold text-slate-400">
                {authMode === 'signup' ? 'Existing Manager?' : 'Initialize Portal?'}
                <button 
                  onClick={() => setAuthMode(authMode === 'signup' ? 'login' : 'signup')}
                  className="ml-2 font-black text-red-600 hover:underline decoration-2 underline-offset-4"
                >
                  {authMode === 'signup' ? 'Sign In' : 'Sign Up'}
                </button>
              </p>
              
              <p className="mt-8 text-center text-[10px] font-bold text-slate-400">
                Managed Safety Infrastructure
              </p>
            </div>
          </div>
        </div>
      )}

      {view === 'dashboard' && <Dashboard />}
    </div>
  );
}


