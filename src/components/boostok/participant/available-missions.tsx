'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { TASK_LABELS } from '@/lib/constants';
import { formatCurrency } from '@/lib/format';
import { useAuthStore } from '@/lib/store';
import { Video, Users, Gift, CheckCircle2, Loader2 } from 'lucide-react';
import type { Mission } from '@/lib/types';
import { toast } from 'sonner';

export default function AvailableMissions() {
  const { user } = useAuthStore();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState<string | null>(null);

  const fetchMissions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/missions?userId=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setMissions(Array.isArray(data.data) ? data.data : Array.isArray(data) ? data : []);
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { fetchMissions(); }, [fetchMissions]);

  const handleAccept = async (missionId: string) => {
    if (!user) return;
    setAccepting(missionId);
    try {
      const res = await fetch(`/api/missions/${missionId}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });
      if (res.ok) {
        toast.success('Mission acceptée !');
        fetchMissions();
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Erreur');
      }
    } catch { toast.error('Erreur réseau'); }
    finally { setAccepting(null); }
  };

  if (loading) {
    return <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_, i) => <Card key={i}><CardContent className="p-4"><Skeleton className="h-48 w-full" /></CardContent></Card>)}</div>;
  }

  if (missions.length === 0) {
    return <Card><CardContent className="p-12 text-center text-muted-foreground">Aucune mission disponible pour le moment</CardContent></Card>;
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {missions.map((m) => {
        const tasks = typeof m.tasks === 'string' ? JSON.parse(m.tasks) : m.tasks;
        const slotsLeft = m.maxSlots - m.currentSlots;
        return (
          <Card key={m.id} className="flex flex-col hover:shadow-md transition-shadow">
            <CardContent className="p-4 flex flex-col flex-1 gap-3">
              {/* Campaign info */}
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Video className="w-5 h-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm truncate">
                    {m.campaign?.videoTitle || 'Mission vidéo'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {m.campaign?.videoPlatform || 'Plateforme'}
                  </p>
                </div>
              </div>

              {/* Tasks required */}
              <div className="flex gap-1.5 flex-wrap">
                {tasks.map((t: string) => (
                  <Badge key={t} variant="secondary" className="text-[10px]">
                    {TASK_LABELS[t as keyof typeof TASK_LABELS]?.label || t}
                  </Badge>
                ))}
              </div>

              {/* Reward & slots */}
              <div className="flex items-center justify-between mt-auto pt-1">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-primary" />
                  <span className="text-lg font-bold text-primary">{formatCurrency(m.reward)}</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Users className="w-3.5 h-3.5" />
                  {slotsLeft > 0 ? (
                    <span className="text-emerald-600 font-medium">{slotsLeft} places</span>
                  ) : (
                    <span className="text-rose-600 font-medium">Complet</span>
                  )}
                </div>
              </div>

              {/* Action */}
              <Button
                className="w-full mt-1"
                size="sm"
                disabled={slotsLeft <= 0 || accepting === m.id || m.status !== 'ACTIVE'}
                onClick={() => handleAccept(m.id)}
              >
                {accepting === m.id ? (
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 mr-1" />
                )}
                {slotsLeft <= 0 ? 'Complet' : 'Accepter la mission'}
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}