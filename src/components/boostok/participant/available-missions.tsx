'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { TASK_LABELS, getThemeLabel } from '@/lib/constants';
import { formatCurrency } from '@/lib/format';
import { useAuthStore } from '@/lib/store';
import { Video, Users, Gift, CheckCircle2, Loader2, Check } from 'lucide-react';
import type { Mission } from '@/lib/types';
import { toast } from 'sonner';

interface AvailableMissionsProps {
  onAcceptMission?: (participantMissionId: string) => void;
}

export default function AvailableMissions({ onAcceptMission }: AvailableMissionsProps) {
  const { user } = useAuthStore();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [acceptedIds, setAcceptedIds] = useState<Set<string>>(new Set());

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
      const res = await fetch('/api/accept-mission-enhanced', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ missionId, userId: user.id }),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success('Mission acceptée ! Redirection...');

        // Mark as accepted for visual feedback
        setAcceptedIds((prev) => new Set(prev).add(missionId));

        // Navigate after a brief delay to show the success state
        setTimeout(() => {
          if (onAcceptMission && data.id) {
            onAcceptMission(data.id);
          }
        }, 800);

        // Re-fetch the list in background
        setTimeout(() => {
          fetchMissions();
        }, 1200);
      } else {
        const err = await res.json().catch(() => ({}));
        if (err.code === 'DAILY_LIMIT_REACHED') {
          toast.error(err.message || `Limite quotidienne de ${err.maxDaily} missions atteinte`, {
            description: `Missions acceptées aujourd'hui : ${err.dailyCount}/${err.maxDaily}`,
            duration: 5000,
          });
        } else {
          toast.error(err.error || 'Erreur lors de l\'acceptation');
        }
      }
    } catch {
      toast.error('Erreur réseau');
    }
    finally {
      // Keep accepting state for the animation duration
      setTimeout(() => setAccepting(null), 800);
    }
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
        const isAccepted = acceptedIds.has(m.id);
        const isAccepting = accepting === m.id;

        return (
          <Card
            key={m.id}
            className={`flex flex-col transition-all duration-500 ${
              isAccepted
                ? 'bg-emerald-50 border-emerald-300 scale-[0.98] opacity-80'
                : 'hover:shadow-md'
            }`}
          >
            <CardContent className="p-4 flex flex-col flex-1 gap-3">
              {/* Campaign info */}
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                  isAccepted ? 'bg-emerald-100' : 'bg-primary/10'
                }`}>
                  {isAccepted ? (
                    <Check className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Video className="w-5 h-5 text-primary" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm truncate">
                    {m.campaign?.videoTitle || 'Mission vidéo'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {getThemeLabel(m.campaign?.videoPlatform)}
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
                className={`w-full mt-1 transition-all ${
                  isAccepted
                    ? 'bg-emerald-600 hover:bg-emerald-600 text-white'
                    : ''
                }`}
                size="sm"
                disabled={slotsLeft <= 0 || isAccepting || isAccepted || m.status !== 'ACTIVE'}
                onClick={() => handleAccept(m.id)}
              >
                {isAccepted ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-1" />
                    Acceptée !
                  </>
                ) : isAccepting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                    Acceptation...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-1" />
                    Accepter la mission
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}