'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { ArrowDownCircle, ArrowUpCircle, Lock, Wallet, Loader2, Phone, Info } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';
import { TRANSACTION_TYPE_LABELS, TRANSACTION_STATUS_LABELS, PAYMENT_METHODS } from '@/lib/constants';
import { useAuthStore } from '@/lib/store';
import type { Wallet as WalletType, Transaction, TransactionType } from '@/lib/types';
import { toast } from 'sonner';

const WITHDRAWAL_FEE = 100;
const MIN_WITHDRAWAL = 2000;

interface WalletViewProps {
  userId?: string;
  role?: 'PROMOTEUR';
}

export default function WalletView({ userId: propUserId, role }: WalletViewProps) {
  const { user, updateWallet } = useAuthStore();
  const userId = propUserId || user?.id;
  const [wallet, setWallet] = useState<WalletType | null>(user?.wallet || null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [depositDialog, setDepositDialog] = useState(false);
  const [withdrawDialog, setWithdrawDialog] = useState(false);

  // Deposit fields
  const [depositAmount, setDepositAmount] = useState('');
  const [depositMethod, setDepositMethod] = useState(PAYMENT_METHODS[0].value);
  const [depositPhone, setDepositPhone] = useState('');

  // Withdrawal fields
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState(PAYMENT_METHODS[0].value);
  const [withdrawPhone, setWithdrawPhone] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [txFilter, setTxFilter] = useState<'ALL' | TransactionType>('ALL');

  // Pre-fill phone from user profile when dialogs open
  const handleOpenDeposit = () => {
    setDepositPhone(user?.phone || '');
    setDepositAmount('');
    setDepositMethod(PAYMENT_METHODS[0].value);
    setDepositDialog(true);
  };

  const handleOpenWithdraw = () => {
    setWithdrawPhone(user?.phone || '');
    setWithdrawAmount('');
    setWithdrawMethod(PAYMENT_METHODS[0].value);
    setWithdrawDialog(true);
  };

  const validatePhone = (phone: string): boolean => {
    // Must start with +228 and be followed by 8 digits
    return /^\+228\s?\d{2}\s?\d{2}\s?\d{2}\s?\d{2}$/.test(phone.trim());
  };

  const fetchWallet = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/wallet/${userId}`);
      if (res.ok) {
        const data = await res.json();
        setWallet(data);
        updateWallet(data);
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [userId, updateWallet]);

  const fetchTransactions = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await fetch(`/api/transactions?userId=${userId}`);
      if (res.ok) {
        const data = await res.json();
        setTransactions(Array.isArray(data) ? data : []);
      }
    } catch { /* silent — endpoint may not exist yet */ }
  }, [userId]);

  useEffect(() => { fetchWallet(); }, [fetchWallet]);
  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  const handleDeposit = async () => {
    if (!userId) return;
    if (!depositAmount || Number(depositAmount) <= 0) {
      toast.error('Montant invalide');
      return;
    }
    if (!validatePhone(depositPhone)) {
      toast.error('Numéro de téléphone invalide. Format: +228 90 XX XX XX');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/wallet/deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          amount: Number(depositAmount),
          method: depositMethod,
          phoneNumber: depositPhone.trim(),
        }),
      });
      if (res.ok) {
        toast.success('Demande de dépôt envoyée');
        setDepositDialog(false);
        fetchWallet();
        fetchTransactions();
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Erreur');
      }
    } catch { toast.error('Erreur réseau'); }
    finally { setSubmitting(false); }
  };

  const handleWithdraw = async () => {
    if (!userId) return;
    const amount = Number(withdrawAmount);
    const available = wallet?.balanceAvailable || 0;

    if (!withdrawAmount || amount <= 0) {
      toast.error('Montant invalide');
      return;
    }
    if (amount < MIN_WITHDRAWAL) {
      toast.error(`Montant minimum: ${formatCurrency(MIN_WITHDRAWAL)}`);
      return;
    }
    if (amount > available) {
      toast.error('Solde insuffisant');
      return;
    }
    if (!validatePhone(withdrawPhone)) {
      toast.error('Numéro de téléphone invalide. Format: +228 90 XX XX XX');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/wallet/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          amount,
          method: withdrawMethod,
          phoneNumber: withdrawPhone.trim(),
        }),
      });
      if (res.ok) {
        toast.success('Demande de retrait envoyée');
        setWithdrawDialog(false);
        fetchWallet();
        fetchTransactions();
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Erreur');
      }
    } catch { toast.error('Erreur réseau'); }
    finally { setSubmitting(false); }
  };

  const balanceCards = [
    { label: 'Solde disponible', value: wallet?.balanceAvailable || 0, icon: Wallet, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    ...(role !== 'PROMOTEUR'
      ? [
          { label: 'En attente', value: wallet?.balancePending || 0, icon: ArrowDownCircle, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Bloqué', value: wallet?.balanceBlocked || 0, icon: Lock, color: 'text-rose-600', bg: 'bg-rose-50' },
        ]
      : []),
  ];

  const txFilters: { label: string; value: 'ALL' | TransactionType }[] = [
    { label: 'Toutes', value: 'ALL' },
    { label: 'Dépôts', value: 'DEPOSIT' },
    { label: 'Retraits', value: 'WITHDRAWAL' },
    { label: 'Missions', value: 'MISSION_PAYMENT' },
    { label: 'Commissions', value: 'COMMISSION' },
  ];

  const selectedDepositMethod = PAYMENT_METHODS.find((m) => m.value === depositMethod);
  const selectedWithdrawMethod = PAYMENT_METHODS.find((m) => m.value === withdrawMethod);

  return (
    <div className="space-y-6">
      {/* Balance cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        {loading ? (
          [...Array(3)].map((_, i) => <Card key={i}><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>)
        ) : (
          balanceCards.map((b) => {
            const Icon = b.icon;
            return (
              <Card key={b.label}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-xl ${b.bg} flex items-center justify-center`}>
                    <Icon className={`w-6 h-6 ${b.color}`} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{b.label}</p>
                    <p className="text-xl font-bold">{formatCurrency(b.value)}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button onClick={handleOpenDeposit} className="flex-1 sm:flex-none">
          <ArrowDownCircle className="w-4 h-4 mr-2" /> Déposer
        </Button>
        {role !== 'PROMOTEUR' && (
          <Button variant="outline" onClick={handleOpenWithdraw} className="flex-1 sm:flex-none">
            <ArrowUpCircle className="w-4 h-4 mr-2" /> Retirer
          </Button>
        )}
      </div>

      <Separator />

      {/* Transaction history */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Historique des transactions</h2>
        </div>
        <div className="flex gap-1 bg-muted rounded-lg p-1 overflow-x-auto">
          {txFilters.map((f) => (
            <button
              key={f.value}
              onClick={() => setTxFilter(f.value)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                txFilter === f.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <Card>
          <CardContent className="p-0 divide-y">
            {transactions.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">Aucune transaction</div>
            ) : (
              transactions
                .filter((tx) => txFilter === 'ALL' || tx.type === txFilter)
                .map((tx) => {
                  const statusInfo = TRANSACTION_STATUS_LABELS[tx.status];
                  const isCredit = tx.type === 'DEPOSIT' || tx.type === 'MISSION_PAYMENT' || tx.type === 'BUDGET_UNBLOCK';
                  return (
                    <div key={tx.id} className="flex items-center gap-4 px-4 py-3">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${isCredit ? 'bg-emerald-50' : 'bg-rose-50'}`}>
                        {isCredit ? (
                          <ArrowDownCircle className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <ArrowUpCircle className="w-5 h-5 text-rose-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{tx.description || TRANSACTION_TYPE_LABELS[tx.type]}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(tx.createdAt)}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-semibold ${isCredit ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {isCredit ? '+' : '-'}{formatCurrency(tx.amount)}
                        </p>
                        <Badge variant={statusInfo.variant} className="text-[10px]">{statusInfo.label}</Badge>
                      </div>
                    </div>
                  );
                })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Deposit dialog */}
      <Dialog open={depositDialog} onOpenChange={setDepositDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Déposer des fonds</DialogTitle>
            <DialogDescription>Ajoutez des fonds à votre portefeuille</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Method selector */}
            <div className="space-y-2">
              <Label>Méthode de paiement</Label>
              <div className="grid gap-2">
                {PAYMENT_METHODS.map((method) => (
                  <label
                    key={method.value}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      depositMethod === method.value
                        ? 'border-primary bg-primary/5'
                        : 'hover:bg-muted/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="deposit-method"
                      value={method.value}
                      checked={depositMethod === method.value}
                      onChange={() => setDepositMethod(method.value)}
                      className="accent-primary"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{method.label}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Phone number */}
            <div className="space-y-2">
              <Label htmlFor="deposit-phone">Numéro de téléphone</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="deposit-phone"
                  value={depositPhone}
                  onChange={(e) => setDepositPhone(e.target.value)}
                  placeholder={selectedDepositMethod?.placeholder || '+228 90 XX XX XX'}
                  className="pl-10"
                />
              </div>
              {depositPhone && !validatePhone(depositPhone) && (
                <p className="text-xs text-rose-500">Format requis: +228 XX XX XX XX</p>
              )}
            </div>

            {/* Amount */}
            <div className="space-y-2">
              <Label htmlFor="deposit-amount">Montant (XOF)</Label>
              <Input
                id="deposit-amount"
                type="number"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                placeholder="5000"
                min={1}
              />
            </div>

            {/* Note */}
            <div className="flex items-start gap-2 p-3 bg-muted rounded-lg">
              <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground">
                Le dépôt sera crédité après confirmation du paiement Mobile Money
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDepositDialog(false)}>Annuler</Button>
            <Button
              onClick={handleDeposit}
              disabled={submitting || !depositAmount || Number(depositAmount) <= 0 || !validatePhone(depositPhone)}
            >
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Déposer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Withdraw dialog */}
      <Dialog open={withdrawDialog} onOpenChange={setWithdrawDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Retirer des fonds</DialogTitle>
            <DialogDescription>Retirez vos gains vers votre compte</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Balance display */}
            <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
              <p className="text-xs text-emerald-700">Solde disponible</p>
              <p className="text-2xl font-bold text-emerald-700">{formatCurrency(wallet?.balanceAvailable || 0)}</p>
            </div>

            {/* Method selector */}
            <div className="space-y-2">
              <Label>Méthode de retrait</Label>
              <div className="grid gap-2">
                {PAYMENT_METHODS.map((method) => (
                  <label
                    key={method.value}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      withdrawMethod === method.value
                        ? 'border-primary bg-primary/5'
                        : 'hover:bg-muted/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="withdraw-method"
                      value={method.value}
                      checked={withdrawMethod === method.value}
                      onChange={() => setWithdrawMethod(method.value)}
                      className="accent-primary"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{method.label}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Phone number */}
            <div className="space-y-2">
              <Label htmlFor="withdraw-phone">Numéro de téléphone</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="withdraw-phone"
                  value={withdrawPhone}
                  onChange={(e) => setWithdrawPhone(e.target.value)}
                  placeholder={selectedWithdrawMethod?.placeholder || '+228 90 XX XX XX'}
                  className="pl-10"
                />
              </div>
              {withdrawPhone && !validatePhone(withdrawPhone) && (
                <p className="text-xs text-rose-500">Format requis: +228 XX XX XX XX</p>
              )}
            </div>

            {/* Amount */}
            <div className="space-y-2">
              <Label htmlFor="withdraw-amount">Montant (XOF)</Label>
              <Input
                id="withdraw-amount"
                type="number"
                value={withdrawAmount}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val > (wallet?.balanceAvailable || 0)) {
                    setWithdrawAmount(String(wallet?.balanceAvailable || 0));
                  } else {
                    setWithdrawAmount(e.target.value);
                  }
                }}
                placeholder="5000"
                min={MIN_WITHDRAWAL}
                max={wallet?.balanceAvailable || 0}
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Minimum: {formatCurrency(MIN_WITHDRAWAL)}</span>
                <span>Maximum: {formatCurrency(wallet?.balanceAvailable || 0)}</span>
              </div>
            </div>

            {/* Fee display */}
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <span className="text-sm text-muted-foreground">Frais:</span>
              <span className="text-sm font-medium">{formatCurrency(WITHDRAWAL_FEE)}</span>
            </div>

            {/* Net amount */}
            {withdrawAmount && Number(withdrawAmount) >= MIN_WITHDRAWAL && (
              <div className="flex items-center justify-between p-3 bg-primary/5 rounded-lg border border-primary/20">
                <span className="text-sm font-medium">Montant net reçu:</span>
                <span className="text-lg font-bold text-primary">
                  {formatCurrency(Math.max(0, Number(withdrawAmount) - WITHDRAWAL_FEE))}
                </span>
              </div>
            )}

            {/* Note */}
            <div className="flex items-start gap-2 p-3 bg-muted rounded-lg">
              <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground">
                Le retrait sera traité sous 24h
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWithdrawDialog(false)}>Annuler</Button>
            <Button
              onClick={handleWithdraw}
              disabled={
                submitting
                || !withdrawAmount
                || Number(withdrawAmount) < MIN_WITHDRAWAL
                || Number(withdrawAmount) > (wallet?.balanceAvailable || 0)
                || !validatePhone(withdrawPhone)
              }
            >
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Retirer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}