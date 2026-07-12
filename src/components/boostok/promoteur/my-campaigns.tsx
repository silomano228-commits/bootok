'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { CAMPAIGN_STATUS_LABELS } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/format';
import { useAuthStore } from '@/lib/store';
import { Video, Users, Eye } from 'lucide-react';
import type { Campaign } from '@/lib/types';

interface MyCampaignsProps {
  onSelectCampaign: (id: string) => void;
}

export default function MyCampaigns({ onSelectCampaign }: MyCampaignsProps) {
  const { user } = useAuthStore();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCampaigns = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/campaigns?promoteurId=${user.id}`);
      if (res.ok) {
        const json = await res.json();
        setCampaigns(json.data || json);
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { fetchCampaigns(); }, [fetchCampaigns]);

  if (loading) {
    return <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_, i) => <Card key={i}><CardContent className="p-4"><Skeleton className="h-48 w-full" /></CardContent></Card>)}</div>;
  }

  if (campaigns.length === 0) {
    return <Card><CardContent className="p-12 text-center text-muted-foreground">Aucune campagne créée</CardContent></Card>;
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {campaigns.map((c) => {
        const statusInfo = CAMPAIGN_STATUS_LABELS[c.status];
        const progress = c.maxParticipants > 0 ? (c.currentParticipants / c.maxParticipants) * 100 : 0;
        return (
          <Card key={c.id} className="flex flex-col hover:shadow-md transition-shadow">
            <CardContent className="p-4 flex flex-col flex-1 gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Video className="w-4 h-4 text-primary" />
                    </div>
                    <h3 className="font-semibold text-sm truncate">{c.videoTitle || 'Sans titre'}</h3>
                  </div>
                </div>
                <Badge variant={statusInfo.variant} className="shrink-0 text-[10px]">
                  {statusInfo.label}
                </Badge>
              </div>

              {c.description && (
                <p className="text-xs text-muted-foreground line-clamp-2">{c.description}</p>
              )}

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {c.currentParticipants}/{c.maxParticipants}</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} className="h-1.5" />
              </div>

              <div className="flex items-center justify-between mt-auto pt-1">
                <div>
                  <p className="text-lg font-bold text-primary">{formatCurrency(c.budget)}</p>
                  <p className="text-[10px] text-muted-foreground">{formatCurrency(c.rewardPerParticipant)}/participant</p>
                </div>
                <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => onSelectCampaign(c.id)}>
                  <Eye className="w-3 h-3 mr-1" /> Détails
                </Button>
              </div>

              <p className="text-[10px] text-muted-foreground">{formatDate(c.createdAt)}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}