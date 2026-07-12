'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle2, XCircle, ArrowDownCircle, ArrowUpCircle, Wallet, Clock } from 'lucide-react';
import { formatCurrency, formatDate, getInitials } from '@/lib/format';
import type { Withdrawal } from '@/lib/types';
import { toast } from 'sonner';

export default function FinancialManagement() {
  const [deposits] = useState<Array<{amount: number}>>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, wRes] = await Promise.all([
        fetch('/api/withdrawals?status=PENDING'),
        fetch('/api/withdrawals?status=VALIDATED'),
      ]);
      if (wRes.ok) {
        const pending = await wRes.json();
        const validated = dRes.ok ? await dRes.json() : [];
        const pArr = Array.isArray(pending.data) ? pending.data : Array.isArray(pending) ? pending : [];
        const vArr = Array.isArray(validated.data) ? validated.data : Array.isArray(validated) ? validated : [];
        setWithdrawals(pArr.concat(vArr));
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleWithdrawalAction = async (id: string, action: 'validate' | 'refuse') => {
    try {
      const res = await fetch(`/api/withdrawals/${id}/${action}`, { method: 'POST' });
      if (res.ok) {
        toast.success(action === 'validate' ? 'Retrait validé' : 'Retrait refusé');
        fetchData();
      } else toast.error('Erreur');
    } catch { toast.error('Erreur réseau'); }
  };

  const totalDeposits = deposits.reduce((s, d) => s + d.amount, 0);
  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'PENDING');
  const totalPending = pendingWithdrawals.reduce((s, w) => s + w.amount, 0);
  const validatedWithdrawals = withdrawals.filter((w) => w.status === 'VALIDATED');
  const totalValidated = validatedWithdrawals.reduce((s, w) => s + w.amount, 0);

  const summaryCards = [
    { label: 'Total dépôts', value: formatCurrency(totalDeposits), icon: ArrowDownCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Retraits en attente', value: formatCurrency(totalPending), icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Retraits validés', value: formatCurrency(totalValidated), icon: ArrowUpCircle, color: 'text-primary', bg: 'bg-primary/5' },
  ];

  const statusBadge = (status: string) => {
    if (status === 'PENDING') return <Badge variant="outline" className="bg-amber-100 text-amber-700">En attente</Badge>;
    if (status === 'VALIDATED') return <Badge variant="outline" className="bg-emerald-100 text-emerald-700">Validé</Badge>;
    return <Badge variant="destructive" className="bg-rose-100 text-rose-700">Refusé</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        {summaryCards.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label}>
              <CardContent className="p-4 flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl ${s.bg} flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 ${s.color}`} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="text-xl font-bold">{s.value}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Tabs defaultValue="withdrawals">
        <TabsList>
          <TabsTrigger value="withdrawals">Retraits</TabsTrigger>
          <TabsTrigger value="commissions">Commissions</TabsTrigger>
        </TabsList>

        <TabsContent value="withdrawals" className="mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">Demandes de retrait</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
              ) : withdrawals.length === 0 ? (
                <p className="py-8 text-center text-muted-foreground">Aucun retrait</p>
              ) : (
                <div className="divide-y">
                  {withdrawals.map((w) => (
                    <div key={w.id} className="flex items-center gap-4 py-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="text-xs">{getInitials(w.user?.name || 'U')}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{w.user?.name || 'Utilisateur'}</span>
                          {statusBadge(w.status)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {w.method} • {w.phoneNumber} • {formatDate(w.createdAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-sm">{formatCurrency(w.amount)}</p>
                        {w.status === 'PENDING' && (
                          <div className="flex gap-1 mt-1">
                            <Button size="sm" className="h-7 text-xs px-2" onClick={() => handleWithdrawalAction(w.id, 'validate')}>
                              <CheckCircle2 className="w-3 h-3 mr-1" /> Valider
                            </Button>
                            <Button variant="destructive" size="sm" className="h-7 text-xs px-2" onClick={() => handleWithdrawalAction(w.id, 'refuse')}>
                              <XCircle className="w-3 h-3 mr-1" /> Refuser
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="commissions" className="mt-4">
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              <Wallet className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Les commissions sont collectées automatiquement (10% par campagne).</p>
              <p className="mt-2 text-sm font-semibold text-primary">
                Total commissions: {formatCurrency(totalValidated > 0 ? Math.round(totalValidated * 0.1) : 0)}
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}