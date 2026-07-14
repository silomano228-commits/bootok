'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { CAMPAIGN_STATUS_LABELS, getThemeLabel } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/format';
import { Eye, CheckCircle2, XCircle, PauseCircle, Users } from 'lucide-react';
import type { Campaign, CampaignStatus } from '@/lib/types';
import { toast } from 'sonner';

interface CampaignManagementProps {
  onSelectCampaign: (id: string) => void;
}

const STATUS_FILTERS: { label: string; value: CampaignStatus | 'ALL' }[] = [
  { label: 'Toutes', value: 'ALL' },
  { label: 'En attente', value: 'PENDING_VALIDATION' },
  { label: 'Publiées', value: 'PUBLISHED' },
  { label: 'Terminées', value: 'COMPLETED' },
  { label: 'Refusées', value: 'REFUSED' },
  { label: 'Suspendues', value: 'SUSPENDED' },
];

export default function CampaignManagement({ onSelectCampaign }: CampaignManagementProps) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<CampaignStatus | 'ALL'>('ALL');

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      const res = await fetch(`/api/campaigns?${params}`);
      if (res.ok) {
        const json = await res.json();
        setCampaigns(json.data || json);
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [statusFilter]);

  useEffect(() => { fetchCampaigns(); }, [fetchCampaigns]);

  const handleStatusChange = async (id: string, action: 'PUBLISHED' | 'REFUSED' | 'SUSPENDED', reason?: string) => {
    try {
      const body: Record<string, unknown> = { status: action };
      if (reason) body.rejectedReason = reason;
      const res = await fetch(`/api/campaigns/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        toast.success('Action effectuée');
        fetchCampaigns();
      } else toast.error('Erreur');
    } catch { toast.error('Erreur réseau'); }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-1 bg-muted rounded-lg p-1 overflow-x-auto">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value)}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === f.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Campaigns grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i}><CardContent className="p-4"><Skeleton className="h-48 w-full" /></CardContent></Card>
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <Card><CardContent className="p-12 text-center text-muted-foreground">Aucune campagne trouvée</CardContent></Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {campaigns.map((c) => {
            const statusInfo = CAMPAIGN_STATUS_LABELS[c.status];
            const progress = c.maxParticipants > 0 ? (c.currentParticipants / c.maxParticipants) * 100 : 0;
            return (
              <Card key={c.id} className="flex flex-col hover:shadow-md transition-shadow">
                <CardContent className="p-4 flex flex-col flex-1 gap-3">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm truncate">{c.videoTitle || 'Campagne sans titre'}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">{getThemeLabel(c.videoPlatform)}</p>
                    </div>
                    <Badge variant={statusInfo.variant} className="shrink-0 text-[10px]">
                      {statusInfo.label}
                    </Badge>
                  </div>

                  {/* Description */}
                  {c.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{c.description}</p>
                  )}

                  {/* Progress */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {c.currentParticipants}/{c.maxParticipants}</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-1.5" />
                  </div>

                  {/* Budget */}
                  <div className="text-sm font-semibold text-primary">{formatCurrency(c.budget)}</div>

                  {/* Date */}
                  <p className="text-xs text-muted-foreground">{formatDate(c.createdAt)}</p>

                  {/* Actions */}
                  <div className="mt-auto flex gap-2 flex-wrap">
                    <Button variant="outline" size="sm" className="h-8 text-xs flex-1" onClick={() => onSelectCampaign(c.id)}>
                      <Eye className="w-3 h-3 mr-1" /> Détails
                    </Button>
                    {c.status === 'PENDING_VALIDATION' && (
                      <>
                        <Button size="sm" className="h-8 text-xs flex-1" onClick={() => handleStatusChange(c.id, 'PUBLISHED')}>
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Approuver
                        </Button>
                        <Button variant="destructive" size="sm" className="h-8 text-xs" onClick={() => handleStatusChange(c.id, 'REFUSED', 'Non conforme')}>
                          <XCircle className="w-3 h-3 mr-1" />
                        </Button>
                      </>
                    )}
                    {c.status === 'PUBLISHED' && (
                      <Button variant="outline" size="sm" className="h-8 text-xs text-amber-600 border-amber-300 hover:bg-amber-50" onClick={() => handleStatusChange(c.id, 'SUSPENDED')}>
                        <PauseCircle className="w-3 h-3 mr-1" /> Suspendre
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}