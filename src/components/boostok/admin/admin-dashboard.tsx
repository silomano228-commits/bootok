'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, formatDate } from '@/lib/format';
import { TRANSACTION_TYPE_LABELS, TRANSACTION_STATUS_LABELS } from '@/lib/constants';
import { Users, Megaphone, Video, Wallet, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import type { AdminStats } from '@/lib/types';

const PIE_COLORS: Record<string, string> = {
  DRAFT: '#94a3b8',
  PENDING_VALIDATION: '#f59e0b',
  PUBLISHED: '#10b981',
  COMPLETED: '#6366f1',
  REFUSED: '#ef4444',
  SUSPENDED: '#f97316',
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/stats')
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i}><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>
          ))}
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <Card><CardContent className="p-4"><Skeleton className="h-64 w-full" /></CardContent></Card>
          <Card><CardContent className="p-4"><Skeleton className="h-64 w-full" /></CardContent></Card>
        </div>
      </div>
    );
  }

  if (!stats) {
    return <Card><CardContent className="p-8 text-center text-muted-foreground">Erreur de chargement des statistiques</CardContent></Card>;
  }

  const statCards = [
    { label: 'Participants', value: stats.totalParticipants, icon: Users, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Promoteurs', value: stats.totalPromoteurs, icon: Megaphone, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Campagnes', value: stats.totalCampaigns, icon: Video, color: 'text-primary', bg: 'bg-primary/5' },
    { label: 'Revenus Plateforme', value: formatCurrency(stats.totalRevenue), icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50', isCurrency: true },
    { label: 'Retraits en attente', value: stats.pendingWithdrawals, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Campagnes en attente', value: stats.pendingCampaigns, icon: AlertCircle, color: 'text-rose-600', bg: 'bg-rose-50' },
  ];

  const pieData = Object.entries(stats.campaignsByStatus)
    .filter(([, count]) => count > 0)
    .map(([status, count]) => ({ name: status, value: count }));

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="relative overflow-hidden">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground font-medium">{s.label}</span>
                  <div className={`w-8 h-8 rounded-lg ${s.bg} flex items-center justify-center`}>
                    <Icon className={`w-4 h-4 ${s.color}`} />
                  </div>
                </div>
                <p className={`text-2xl font-bold ${s.isCurrency ? 'text-lg' : ''}`}>{s.value}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Revenus mensuels</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="month" className="text-xs" tick={{ fontSize: 12 }} />
                  <YAxis className="text-xs" tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))' }}
                  />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Campagnes par statut</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={PIE_COLORS[entry.name] || '#94a3b8'} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      formatter={(value: string) => {
                        const labels: Record<string, string> = {
                          DRAFT: 'Brouillon', PENDING_VALIDATION: 'En attente', PUBLISHED: 'Publiée',
                          COMPLETED: 'Terminée', REFUSED: 'Refusée', SUSPENDED: 'Suspendue',
                        };
                        return labels[value] || value;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                  Aucune donnée
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent transactions */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Transactions récentes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-2 font-medium">Type</th>
                  <th className="pb-2 font-medium">Montant</th>
                  <th className="pb-2 font-medium">Statut</th>
                  <th className="pb-2 font-medium hidden sm:table-cell">Date</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentTransactions.length === 0 ? (
                  <tr><td colSpan={4} className="py-6 text-center text-muted-foreground">Aucune transaction</td></tr>
                ) : (
                  stats.recentTransactions.map((tx) => {
                    const statusInfo = TRANSACTION_STATUS_LABELS[tx.status];
                    const statusCls = statusInfo.variant === 'default' ? 'bg-emerald-100 text-emerald-700' : statusInfo.variant === 'destructive' ? 'bg-rose-100 text-rose-700' : 'bg-gray-100 text-gray-700';
                    return (
                      <tr key={tx.id} className="border-b last:border-0">
                        <td className="py-2.5 font-medium">{TRANSACTION_TYPE_LABELS[tx.type]}</td>
                        <td className="py-2.5">{formatCurrency(tx.amount)}</td>
                        <td className="py-2.5">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusCls}`}>
                            {statusInfo.label}
                          </span>
                        </td>
                        <td className="py-2.5 text-muted-foreground hidden sm:table-cell">{formatDate(tx.createdAt)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}