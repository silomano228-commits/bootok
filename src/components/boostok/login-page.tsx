'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthStore } from '@/lib/store';
import { Shield, Megaphone, Users, Loader2, Rocket } from 'lucide-react';

const DEMO_ACCOUNTS = [
  { email: 'admin@boostok.com', label: 'Admin', icon: Shield, color: 'bg-rose-100 text-rose-700 border-rose-200 hover:bg-rose-200' },
  { email: 'promoteur@boostok.com', label: 'Promoteur', icon: Megaphone, color: 'bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-200' },
  { email: 'participant@boostok.com', label: 'Participant', icon: Users, color: 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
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
      const res = await fetch('/api/auth', {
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
              Plateforme de promotion vidéo
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Adresse email</Label>
                <Input
                  id="email"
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
                      className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-colors cursor-pointer ${account.color}`}
                      onClick={async () => {
                        await handleSeed();
                        handleLogin(account.email);
                      }}
                    >
                      <Icon className="w-6 h-6" />
                      <span className="text-sm font-semibold">{account.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}