'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { MISSION_STATUS_LABELS } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/format';
import { useAuthStore } from '@/lib/store';
import type { ParticipantMission, ParticipantMissionStatus } from '@/lib/types';

interface MyMissionsProps {
  onSelectMission: (id: string) => void;
}

type TabKey = 'ALL' | ParticipantMissionStatus;

const TABS: { label: string; value: TabKey }[] = [
  { label: 'Toutes', value: 'ALL' },
  { label: 'En cours', value: 'IN_PROGRESS' },
  { label: 'Terminées', value: 'COMPLETED' },
  { label: 'Validées', value: 'VALIDATED' },
  { label: 'Refusées', value: 'REFUSED' },
];

export default function MyMissions({ onSelectMission }: MyMissionsProps) {
  const { user } = useAuthStore();
  const [missions, setMissions] = useState<ParticipantMission[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>('ALL');

  const fetchMissions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/participant-missions?userId=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setMissions(Array.isArray(data) ? data : []);
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { fetchMissions(); }, [fetchMissions]);

  // Re-fetch when tab changes to get fresh data
  useEffect(() => { fetchMissions(); }, [tab, fetchMissions]);

  const filtered = tab === 'ALL' ? missions : missions.filter((m) => m.status === tab);

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex gap-1 bg-muted rounded-lg p-1 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === t.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Missions list */}
      {loading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="p-12 text-center text-muted-foreground">Aucune mission trouvée</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((pm) => {
            const statusInfo = MISSION_STATUS_LABELS[pm.status];
            return (
              <Card
                key={pm.id}
                className="hover:shadow-sm transition-shadow cursor-pointer"
                onClick={() => onSelectMission(pm.id)}
              >
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-sm truncate">
                        {pm.mission?.campaign?.videoTitle || 'Mission'}
                      </h3>
                      <Badge variant={statusInfo.variant} className="text-[10px] shrink-0">
                        {statusInfo.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDate(pm.createdAt)}
                      {pm.refusedReason && ` — ${pm.refusedReason}`}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-bold text-primary">{formatCurrency(pm.mission?.reward || 0)}</p>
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