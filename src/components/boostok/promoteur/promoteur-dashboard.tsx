'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { useAuthStore } from '@/lib/store';
import { formatCurrency, formatDate } from '@/lib/format';
import { CAMPAIGN_STATUS_LABELS } from '@/lib/constants';
import { PlusCircle, Video, Users, TrendingDown, Wallet, ArrowRight } from 'lucide-react';
import type { Campaign } from '@/lib/types';

interface PromoteurDashboardProps {
  onCreateCampaign: () => void;
  onMyCampaigns: () => void;
}

export default function PromoteurDashboard({ onCreateCampaign, onMyCampaigns }: PromoteurDashboardProps) {
  const { user } = useAuthStore();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/campaigns?promoteurId=${user?.id}`)
      .then((r) => r.json())
      .then((data) => setCampaigns(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const activeCampaigns = campaigns.filter((c) => c.status === 'PUBLISHED');
  const totalParticipants = campaigns.reduce((s, c) => s + c.currentParticipants, 0);
  const totalSpent = campaigns.reduce((s, c) => s + (c.currentParticipants * c.rewardPerParticipant), 0);

  return (
    <div className="space-y-6">
      {/* Wallet summary */}
      <Card className="bg-gradient-to-r from-primary to-emerald-600 border-0 text-primary-foreground">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-80">Solde disponible</p>
              <p className="text-3xl font-bold mt-1">{formatCurrency(user?.wallet?.balanceAvailable || 0)}</p>
              <div className="flex gap-4 mt-3 text-sm opacity-90">
                <span>En attente: {formatCurrency(user?.wallet?.balancePending || 0)}</span>
                <span>Bloqué: {formatCurrency(user?.wallet?.balanceBlocked || 0)}</span>
              </div>
            </div>
            <Wallet className="w-16 h-16 opacity-20" />
          </div>
        </CardContent>
      </Card>

      {/* Quick action */}
      <Button size="lg" className="w-full sm:w-auto" onClick={onCreateCampaign}>
        <PlusCircle className="w-5 h-5 mr-2" /> Créer une campagne
      </Button>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[
          { label: 'Campagnes actives', value: activeCampaigns.length, icon: Video, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Total participants', value: totalParticipants, icon: Users, color: 'text-primary', bg: 'bg-primary/5' },
          { label: 'Total dépensé', value: formatCurrency(totalSpent), icon: TrendingDown, color: 'text-amber-600', bg: 'bg-amber-50' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label}>
              <CardContent className="p-4 flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl ${s.bg} flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 ${s.color}`} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className="text-2xl font-bold">{s.value}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recent campaigns */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Campagnes récentes</h2>
          <Button variant="ghost" size="sm" className="text-xs" onClick={onMyCampaigns}>
            Voir tout <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
        {loading ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
        ) : campaigns.length === 0 ? (
          <Card><CardContent className="p-8 text-center text-muted-foreground text-sm">Aucune campagne. Créez-en une !</CardContent></Card>
        ) : (
          <div className="space-y-3">
            {campaigns.slice(0, 5).map((c) => {
              const statusInfo = CAMPAIGN_STATUS_LABELS[c.status];
              const progress = c.maxParticipants > 0 ? (c.currentParticipants / c.maxParticipants) * 100 : 0;
              return (
                <Card key={c.id} className="hover:shadow-sm transition-shadow">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Video className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-sm truncate">{c.videoTitle || 'Sans titre'}</h3>
                        <Badge variant={statusInfo.variant} className="text-[10px] shrink-0">{statusInfo.label}</Badge>
                      </div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <Progress value={progress} className="h-1.5 flex-1" />
                        <span className="text-xs text-muted-foreground">{c.currentParticipants}/{c.maxParticipants}</span>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-primary shrink-0">{formatCurrency(c.budget)}</span>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}