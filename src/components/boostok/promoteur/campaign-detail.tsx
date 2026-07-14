'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { CAMPAIGN_STATUS_LABELS, TASK_LABELS, getThemeLabel } from '@/lib/constants';
import { formatCurrency, formatDate, getInitials, getReputationColor } from '@/lib/format';
import { ArrowLeft, Video, ExternalLink, Users, Calendar, Tag } from 'lucide-react';
import type { Campaign, ParticipantMission } from '@/lib/types';

interface CampaignDetailProps {
  campaignId: string;
  onBack: () => void;
}

export default function CampaignDetail({ campaignId, onBack }: CampaignDetailProps) {
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [participants, setParticipants] = useState<ParticipantMission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`/api/campaigns/${campaignId}`).then((r) => r.json()),
      fetch(`/api/participant-missions?campaignId=${campaignId}`).then((r) => r.json()),
    ])
      .then(([cData, pData]) => {
        setCampaign(cData);
        setParticipants(Array.isArray(pData) ? pData : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [campaignId]);

  if (loading) {
    return <div className="space-y-4"><Skeleton className="h-40 w-full" /><Skeleton className="h-60 w-full" /></div>;
  }

  if (!campaign) {
    return <Card><CardContent className="p-8 text-center text-muted-foreground">Campagne introuvable</CardContent></Card>;
  }

  const statusInfo = CAMPAIGN_STATUS_LABELS[campaign.status];
  const progress = campaign.maxParticipants > 0 ? (campaign.currentParticipants / campaign.maxParticipants) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="w-4 h-4 mr-1" /> Retour
      </Button>

      {/* Campaign info */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Video className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">{campaign.videoTitle || 'Sans titre'}</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                    <span className="text-sm text-muted-foreground">{getThemeLabel(campaign.videoPlatform)}</span>
                  </div>
                </div>
              </div>
              {campaign.description && <p className="text-sm text-muted-foreground mt-2">{campaign.description}</p>}
            </div>
            <a href={campaign.videoUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm">
                <ExternalLink className="w-4 h-4 mr-1" /> Voir la vidéo
              </Button>
            </a>
          </div>

          {/* Tasks */}
          <div className="flex gap-2 flex-wrap">
            {(typeof campaign.tasks === 'string' ? JSON.parse(campaign.tasks) : campaign.tasks).map((t: string) => (
              <Badge key={t} variant="secondary" className="text-xs">
                {TASK_LABELS[t as keyof typeof TASK_LABELS]?.label || t}
              </Badge>
            ))}
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Tag className="w-3.5 h-3.5" /> Budget
              </div>
              <p className="font-bold text-lg">{formatCurrency(campaign.budget)}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Tag className="w-3.5 h-3.5" /> Par participant
              </div>
              <p className="font-bold text-lg">{formatCurrency(campaign.rewardPerParticipant)}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users className="w-3.5 h-3.5" /> Participants
              </div>
              <p className="font-bold text-lg">{campaign.currentParticipants}/{campaign.maxParticipants}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="w-3.5 h-3.5" /> Créée le
              </div>
              <p className="font-bold text-sm mt-0.5">{formatDate(campaign.createdAt)}</p>
            </div>
          </div>

          {/* Progress */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progression</span>
              <span className="font-medium">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Participants table */}
      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b">
            <h3 className="font-semibold text-sm">Participants ({participants.length})</h3>
          </div>
          {participants.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">Aucun participant</div>
          ) : (
            <div className="divide-y max-h-96 overflow-y-auto custom-scrollbar">
              {participants.map((pm) => (
                <div key={pm.id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs">{getInitials(pm.user?.name || 'A')}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{pm.user?.name || 'Anonyme'}</p>
                    <p className={`text-xs ${getReputationColor(pm.user?.reputation || 0)}`}>
                      Réputation: {pm.user?.reputation || 0}/100
                    </p>
                  </div>
                  <Badge variant={pm.status === 'VALIDATED' ? 'default' : pm.status === 'REFUSED' ? 'destructive' : 'outline'} className="text-[10px]">
                    {pm.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}