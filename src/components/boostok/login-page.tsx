'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { signIn, useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuthStore } from '@/lib/store';
import { Shield, Megaphone, Users, Loader2, Rocket, Eye, EyeOff } from 'lucide-react';

const DEMO_ACCOUNTS = [
  { email: 'admin@boostok.com', label: 'Admin', icon: Shield, color: 'bg-rose-100 text-rose-700 border-rose-200 hover:bg-rose-200' },
  { email: 'promoteur@boostok.com', label: 'Promoteur', icon: Megaphone, color: 'bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-200' },
  { email: 'participant@boostok.com', label: 'Participant', icon: Users, color: 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200' },
];

function OAuthButtons({ mode }: { mode: 'signin' | 'signup' }) {
  const { setUser } = useAuthStore();
  const [oAuthLoading, setOAuthLoading] = useState<string | null>(null);

  const handleOAuth = async (provider: 'google' | 'tiktok') => {
    if (!process.env.NEXT_PUBLIC_OAUTH_CONFIGURED) {
      // In demo mode, simulate OAuth with a mock user
      setOAuthLoading(provider);
      try {
        const mockEmail = provider === 'google'
          ? `utilisateur.${provider}@gmail.com`
          : `utilisateur.${provider}@tiktok.com`;
        const res = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: mockEmail }),
        });
        if (res.ok) {
          const user = await res.json();
          setUser(user);
        }
      } catch {
        // silent
      } finally {
        setOAuthLoading(null);
      }
      return;
    }

    try {
      await signIn(provider, { callbackUrl: '/' });
    } catch {
      // Error handled by NextAuth
    }
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      <Button
        variant="outline"
        className="h-11 gap-2.5 text-sm font-medium border-border bg-white hover:bg-muted/50 cursor-pointer"
        onClick={() => handleOAuth('google')}
        disabled={!!oAuthLoading}
      >
        {oAuthLoading === 'google' ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
        )}
        Google
      </Button>
      <Button
        variant="outline"
        className="h-11 gap-2.5 text-sm font-medium border-border bg-black text-white hover:bg-black/90 cursor-pointer"
        onClick={() => handleOAuth('tiktok')}
        disabled={!!oAuthLoading}
      >
        {oAuthLoading === 'tiktok' ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="white">
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.98a8.18 8.18 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.41z"/>
          </svg>
        )}
        TikTok
      </Button>
    </div>
  );
}

function Divider() {
  return (
    <div className="relative my-4">
      <div className="absolute inset-0 flex items-center">
        <span className="w-full border-t" />
      </div>
      <div className="relative flex justify-center text-xs uppercase">
        <span className="bg-card px-2 text-muted-foreground">ou</span>
      </div>
    </div>
  );
}

function SignInForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setUser } = useAuthStore();

  const handleLogin = async (loginEmail?: string) => {
    const finalEmail = loginEmail || email;
    if (!finalEmail.trim()) {
      setError('Veuillez entrer une adresse email');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: finalEmail }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Erreur de connexion');
      }
      const user = await res.json();
      setUser(user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  const handleSeed = async () => {
    try {
      await fetch('/api/seed', { method: 'POST' });
    } catch {
      // silent
    }
  };

  return (
    <div className="space-y-4">
      <OAuthButtons mode="signin" />

      <Divider />

      <div className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="signin-email">Adresse email</Label>
          <Input
            id="signin-email"
            type="email"
            placeholder="votre@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            className="h-11"
          />
        </div>

        {error && (
          <motion.p
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-sm text-destructive"
          >
            {error}
          </motion.p>
        )}

        <Button
          className="w-full h-11 text-base font-semibold"
          onClick={() => handleLogin()}
          disabled={loading}
        >
          {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          Se connecter
        </Button>
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">
            Accès démo rapide
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {DEMO_ACCOUNTS.map((account) => {
          const Icon = account.icon;
          return (
            <motion.button
              key={account.email}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-colors cursor-pointer ${account.color}`}
              onClick={async () => {
                await handleSeed();
                handleLogin(account.email);
              }}
            >
              <Icon className="w-5 h-5" />
              <span className="text-xs font-semibold">{account.label}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

function SignUpForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<'PARTICIPANT' | 'PROMOTEUR'>('PARTICIPANT');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setUser } = useAuthStore();

  const handleRegister = async () => {
    setError('');

    if (!name.trim() || !email.trim() || !password) {
      setError('Nom, email et mot de passe sont requis');
      return;
    }

    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Veuillez entrer une adresse email valide');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          password,
          role,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Erreur lors de la création du compte');
      }

      const user = await res.json();
      setUser(user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la création du compte');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <OAuthButtons mode="signup" />

      <Divider />

      <div className="space-y-3">
        {/* Role selection */}
        <div className="space-y-2">
          <Label>Type de compte</Label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRole('PARTICIPANT')}
              className={`flex items-center justify-center gap-2 p-3 rounded-lg border-2 text-sm font-medium transition-all cursor-pointer ${
                role === 'PARTICIPANT'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                  : 'border-border bg-card hover:bg-muted/50'
              }`}
            >
              <Users className="w-4 h-4" />
              Participant
            </button>
            <button
              type="button"
              onClick={() => setRole('PROMOTEUR')}
              className={`flex items-center justify-center gap-2 p-3 rounded-lg border-2 text-sm font-medium transition-all cursor-pointer ${
                role === 'PROMOTEUR'
                  ? 'border-amber-500 bg-amber-50 text-amber-700'
                  : 'border-border bg-card hover:bg-muted/50'
              }`}
            >
              <Megaphone className="w-4 h-4" />
              Promoteur
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="signup-name">Nom complet</Label>
          <Input
            id="signup-name"
            type="text"
            placeholder="Votre nom"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="signup-email">Adresse email</Label>
          <Input
            id="signup-email"
            type="email"
            placeholder="votre@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="signup-phone">
            Téléphone <span className="text-muted-foreground font-normal">(optionnel)</span>
          </Label>
          <Input
            id="signup-phone"
            type="tel"
            placeholder="+228 90 XX XX XX XX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="signup-password">Mot de passe</Label>
          <div className="relative">
            <Input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Au moins 6 caractères"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="signup-confirm-password">Confirmer le mot de passe</Label>
          <Input
            id="signup-confirm-password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Confirmez votre mot de passe"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleRegister()}
            className="h-11"
          />
        </div>

        {error && (
          <motion.p
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-sm text-destructive"
          >
            {error}
          </motion.p>
        )}

        <Button
          className="w-full h-11 text-base font-semibold"
          onClick={handleRegister}
          disabled={loading}
        >
          {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          Créer mon compte
        </Button>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const { data: session } = useSession();
  const { setUser } = useAuthStore();

  // If user has a NextAuth session, sync with Zustand
  useEffect(() => {
    if (session?.user?.id) {
      fetch('/api/me')
        .then((res) => {
          if (res.ok) return res.json();
          throw new Error('Failed to fetch user');
        })
        .then((user) => {
          setUser(user);
        })
        .catch(() => {
          // If fetching fails, just ignore
        });
    }
  }, [session, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #064e3b 0%, #065f46 25%, #047857 50%, #059669 75%, #10b981 100%)',
      }}
    >
      {/* Decorative circles */}
      <div className="absolute top-[-10%] left-[-5%] w-96 h-96 rounded-full opacity-10 bg-white" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[500px] h-[500px] rounded-full opacity-10 bg-white" />
      <div className="absolute top-[30%] right-[10%] w-64 h-64 rounded-full opacity-5 bg-white" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="w-full max-w-md relative z-10"
      >
        <Card className="border-0 shadow-2xl">
          <CardHeader className="text-center pb-2 pt-8 px-8">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="mx-auto mb-4 w-16 h-16 rounded-2xl bg-primary flex items-center justify-center"
            >
              <Rocket className="w-8 h-8 text-primary-foreground" />
            </motion.div>
            <CardTitle className="text-3xl font-bold tracking-tight">
              Boost<span className="text-primary">ok</span>
            </CardTitle>
            <CardDescription className="text-muted-foreground mt-1">
              Plateforme de promotion vidéo au Togo
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <Tabs defaultValue="signin" className="w-full">
              <TabsList className="grid w-full grid-cols-2 h-11 mb-4">
                <TabsTrigger value="signin" className="text-sm font-medium cursor-pointer">
                  Se connecter
                </TabsTrigger>
                <TabsTrigger value="signup" className="text-sm font-medium cursor-pointer">
                  Créer un compte
                </TabsTrigger>
              </TabsList>
              <TabsContent value="signin" className="mt-0">
                <SignInForm />
              </TabsContent>
              <TabsContent value="signup" className="mt-0">
                <SignUpForm />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}