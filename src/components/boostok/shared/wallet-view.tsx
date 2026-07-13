'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { ArrowDownCircle, ArrowUpCircle, Lock, Wallet, Loader2 } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';
import { TRANSACTION_TYPE_LABELS, TRANSACTION_STATUS_LABELS } from '@/lib/constants';
import { useAuthStore } from '@/lib/store';
import type { Wallet as WalletType, Transaction, TransactionType } from '@/lib/types';
import { toast } from 'sonner';

interface WalletViewProps {
  userId?: string;
}

export default function WalletView({ userId: propUserId }: WalletViewProps) {
  const { user, updateWallet } = useAuthStore();
  const userId = propUserId || user?.id;
  const [wallet, setWallet] = useState<WalletType | null>(user?.wallet || null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [depositDialog, setDepositDialog] = useState(false);
  const [withdrawDialog, setWithdrawDialog] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositMethod, setDepositMethod] = useState('MOBILE_MONEY');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawPhone, setWithdrawPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [txFilter, setTxFilter] = useState<'ALL' | TransactionType>('ALL');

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

  useEffect(() => { fetchWallet(); }, [fetchWallet]);

  const handleDeposit = async () => {
    if (!userId || !depositAmount || Number(depositAmount) <= 0) { toast.error('Montant invalide'); return; }
    setSubmitting(true);
    try {
      const res = await fetch('/api/wallet/deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, amount: Number(depositAmount), method: depositMethod }),
      });
      if (res.ok) {
        toast.success('Dépôt effectué');
        setDepositDialog(false);
        setDepositAmount('');
        fetchWallet();
      } else toast.error('Erreur');
    } catch { toast.error('Erreur réseau'); }
    finally { setSubmitting(false); }
  };

  const handleWithdraw = async () => {
    if (!userId || !withdrawAmount || Number(withdrawAmount) <= 0 || !withdrawPhone.trim()) {
      toast.error('Veuillez remplir tous les champs');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/wallet/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, amount: Number(withdrawAmount), phoneNumber: withdrawPhone }),
      });
      if (res.ok) {
        toast.success('Demande de retrait envoyée');
        setWithdrawDialog(false);
        setWithdrawAmount('');
        setWithdrawPhone('');
        fetchWallet();
      } else toast.error('Erreur');
    } catch { toast.error('Erreur réseau'); }
    finally { setSubmitting(false); }
  };

  const balanceCards = [
    { label: 'Solde disponible', value: wallet?.balanceAvailable || 0, icon: Wallet, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'En attente', value: wallet?.balancePending || 0, icon: ArrowDownCircle, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Bloqué', value: wallet?.balanceBlocked || 0, icon: Lock, color: 'text-rose-600', bg: 'bg-rose-50' },
  ];

  const txFilters: { label: string; value: 'ALL' | TransactionType }[] = [
    { label: 'Toutes', value: 'ALL' },
    { label: 'Dépôts', value: 'DEPOSIT' },
    { label: 'Retraits', value: 'WITHDRAWAL' },
    { label: 'Missions', value: 'MISSION_PAYMENT' },
    { label: 'Commissions', value: 'COMMISSION' },
  ];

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
        <Button onClick={() => setDepositDialog(true)} className="flex-1 sm:flex-none">
          <ArrowDownCircle className="w-4 h-4 mr-2" /> Déposer
        </Button>
        <Button variant="outline" onClick={() => setWithdrawDialog(true)} className="flex-1 sm:flex-none">
          <ArrowUpCircle className="w-4 h-4 mr-2" /> Retirer
        </Button>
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Déposer des fonds</DialogTitle>
            <DialogDescription>Ajoutez des fonds à votre portefeuille</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Montant (XOF)</Label>
              <Input type="number" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} placeholder="5000" min={1} />
            </div>
            <div className="space-y-2">
              <Label>Méthode de paiement</Label>
              <Select value={depositMethod} onValueChange={setDepositMethod}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MOBILE_MONEY">Mobile Money</SelectItem>
                  <SelectItem value="CARTE">Carte bancaire</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDepositDialog(false)}>Annuler</Button>
            <Button onClick={handleDeposit} disabled={submitting}>
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Déposer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Withdraw dialog */}
      <Dialog open={withdrawDialog} onOpenChange={setWithdrawDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Retirer des fonds</DialogTitle>
            <DialogDescription>Retirez vos gains vers votre compte</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Montant (XOF)</Label>
              <Input type="number" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} placeholder="5000" min={1} max={wallet?.balanceAvailable || 0} />
              <p className="text-xs text-muted-foreground">Disponible: {formatCurrency(wallet?.balanceAvailable || 0)}</p>
            </div>
            <div className="space-y-2">
              <Label>Numéro de téléphone</Label>
              <Input value={withdrawPhone} onChange={(e) => setWithdrawPhone(e.target.value)} placeholder="+228 90 XX XX XX XX" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWithdrawDialog(false)}>Annuler</Button>
            <Button onClick={handleWithdraw} disabled={submitting}>
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Retirer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}