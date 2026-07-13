'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { TASK_LABELS, LEVELS, getLevelInfo, getLevelFromMissions } from '@/lib/constants';
import { formatCurrency, formatDate, getReputationColor, getReputationBgColor } from '@/lib/format';
import { useAuthStore } from '@/lib/store';
import { MISSION_STATUS_LABELS } from '@/lib/constants';
import {
  Star, Wallet, TrendingUp, CheckCircle2, ArrowRight, ClipboardList, Award, Zap,
} from 'lucide-react';
import type { ParticipantMission } from '@/lib/types';

interface ParticipantDashboardProps {
  onAvailableMissions: () => void;
  onMyMissions: () => void;
}

export default function ParticipantDashboard({ onAvailableMissions, onMyMissions }: ParticipantDashboardProps) {
  const { user } = useAuthStore();
  const [missions, setMissions] = useState<ParticipantMission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetch(`/api/participant-missions?userId=${user.id}`)
      .then((r) => r.json())
      .then((data) => setMissions(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const completedMissions = missions.filter((m) => m.status === 'VALIDATED');
  const totalEarnings = completedMissions.reduce((s, m) => s + (m.mission?.reward || 0), 0);
  const totalMissions = missions.length;
  const successRate = totalMissions > 0 ? Math.round((completedMissions.length / totalMissions) * 100) : 0;
  const reputation = user?.reputation || 0;
  const reputationLabel = reputation >= 80 ? 'Excellent' : reputation >= 50 ? 'Bon' : 'Faible';
  const reputationColor = getReputationColor(reputation);
  const reputationBg = getReputationBgColor(reputation);
  const userLevel = user?.level || 1;
  const levelInfo = getLevelInfo(userLevel);
  const nextLevel = LEVELS.find(l => l.level === userLevel + 1);
  const missionsForLevel = user?.totalMissionsCompleted || completedMissions.length;
  const currentLevelMinMissions = levelInfo.minMissions;
  const nextLevelMinMissions = nextLevel ? nextLevel.minMissions : currentLevelMinMissions;
  const levelProgress = nextLevel
    ? Math.round(((missionsForLevel - currentLevelMinMissions) / (nextLevelMinMissions - currentLevelMinMissions)) * 100)
    : 100;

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
                <span>Gagné: {formatCurrency(totalEarnings)}</span>
              </div>
            </div>
            <Wallet className="w-16 h-16 opacity-20" />
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Réputation', value: `${reputation}/100`, sub: reputationLabel, icon: Star, color: reputationColor, bg: 'bg-muted' },
          { label: 'Missions complétées', value: completedMissions.length, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Gains totaux', value: formatCurrency(totalEarnings), icon: TrendingUp, color: 'text-primary', bg: 'bg-primary/5' },
          { label: 'Taux de réussite', value: `${successRate}%`, icon: ClipboardList, color: 'text-amber-600', bg: 'bg-amber-50' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-5 h-5 ${s.color}`} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
                  {s.sub && <p className="text-[10px] text-muted-foreground">{s.sub}</p>}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Level card */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{levelInfo.icon}</span>
              <div>
                <p className="text-sm font-bold">Niveau {userLevel} — {levelInfo.name}</p>
                <p className="text-xs text-muted-foreground">
                  {nextLevel ? `${missionsForLevel - currentLevelMinMissions}/${nextLevelMinMissions - currentLevelMinMissions} missions vers niveau ${userLevel + 1}` : 'Niveau maximum atteint !'}
                </p>
              </div>
            </div>
            <Badge variant="outline" className="text-xs font-medium">
              <Zap className="w-3 h-3 mr-1" /> {missionsForLevel} missions
            </Badge>
          </div>
          {nextLevel && (
            <div className="relative h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${Math.min(levelProgress, 100)}%` }} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reputation bar */}
      <Card>
        <CardContent className="p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Score de réputation</span>
            <span className={`text-sm font-bold ${reputationColor}`}>{reputationLabel}</span>
          </div>
          <div className="relative h-3 rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${reputationBg}`}
              style={{ width: `${reputation}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Quick actions */}
      <div className="grid sm:grid-cols-2 gap-3">
        <Button size="lg" className="w-full" onClick={onAvailableMissions}>
          <ClipboardList className="w-5 h-5 mr-2" /> Voir les missions disponibles
        </Button>
        <Button size="lg" variant="outline" className="w-full" onClick={onMyMissions}>
          Mes missions <ArrowRight className="w-5 h-5 ml-2" />
        </Button>
      </div>

      {/* Recent activity */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold">Activité récente</h2>
        {loading ? (
          <div className="space-y-2">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
        ) : missions.length === 0 ? (
          <Card><CardContent className="p-8 text-center text-muted-foreground text-sm">Aucune activité récente</CardContent></Card>
        ) : (
          <div className="space-y-2">
            {missions.slice(0, 5).map((pm) => {
              const statusInfo = MISSION_STATUS_LABELS[pm.status];
              return (
                <Card key={pm.id} className="hover:shadow-sm transition-shadow">
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {pm.mission?.campaign?.videoTitle || 'Mission'}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatDate(pm.updatedAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-primary">{formatCurrency(pm.mission?.reward || 0)}</p>
                      <Badge variant={statusInfo.variant} className="text-[10px]">{statusInfo.label}</Badge>
                    </div>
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