'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Coins, Plus, Pencil, Trash2, Settings, Calculator, Users, TrendingUp } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import { useAuthStore } from '@/lib/store';
import type { BudgetTier } from '@/lib/types';
import { toast } from 'sonner';

interface TierFormData {
  label: string;
  amount: number;
  maxParticipants: number;
}

interface PlatformSettings {
  commissionRate: number;
  minWithdrawal: number;
  maxDailyMissions: number;
}

interface BudgetTierWithCount extends BudgetTier {
  _count?: { campaigns: number };
}

const EMPTY_FORM: TierFormData = { label: '', amount: 0, maxParticipants: 1 };

export default function PricingManagement() {
  const user = useAuthStore((s) => s.user);

  // --- Tiers state ---
  const [tiers, setTiers] = useState<BudgetTierWithCount[]>([]);
  const [tiersLoading, setTiersLoading] = useState(true);
  const [tierDialogOpen, setTierDialogOpen] = useState(false);
  const [editingTier, setEditingTier] = useState<BudgetTierWithCount | null>(null);
  const [tierForm, setTierForm] = useState<TierFormData>(EMPTY_FORM);
  const [tierSubmitting, setTierSubmitting] = useState(false);

  // --- Delete state ---
  const [deleteTarget, setDeleteTarget] = useState<BudgetTierWithCount | null>(null);
  const [deleting, setDeleting] = useState(false);

  // --- Settings state ---
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [commissionRate, setCommissionRate] = useState<number>(10);
  const [maxDailyMissions, setMaxDailyMissions] = useState<number>(10);
  const [settingsSaving, setSettingsSaving] = useState(false);

  // --- Active tab ---
  const [activeTab, setActiveTab] = useState('tiers');

  // ======================== Fetch tiers ========================
  const fetchTiers = useCallback(async () => {
    setTiersLoading(true);
    try {
      const res = await fetch('/api/budget-tiers');
      if (!res.ok) throw new Error();
      const json = await res.json();
      setTiers(Array.isArray(json.data) ? json.data : []);
    } catch {
      toast.error('Erreur lors du chargement des tarifs');
    } finally {
      setTiersLoading(false);
    }
  }, []);

  // ======================== Fetch settings ========================
  const fetchSettings = useCallback(async () => {
    setSettingsLoading(true);
    try {
      const res = await fetch('/api/settings');
      if (!res.ok) throw new Error();
      const json = await res.json();
      const s = json.data as PlatformSettings;
      setSettings(s);
      setCommissionRate(s.commissionRate);
      setMaxDailyMissions(s.maxDailyMissions);
    } catch {
      toast.error('Erreur lors du chargement des parametres');
    } finally {
      setSettingsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTiers();
    fetchSettings();
  }, [fetchTiers, fetchSettings]);

  // ======================== Helpers ========================
  const currentCommission = settings?.commissionRate ?? commissionRate;

  function calcReward(amount: number, maxP: number, rate: number): number {
    if (maxP <= 0) return 0;
    return (amount - (amount * rate) / 100) / maxP;
  }

  // ======================== Tier CRUD ========================
  function openCreateDialog() {
    setEditingTier(null);
    setTierForm(EMPTY_FORM);
    setTierDialogOpen(true);
  }

  function openEditDialog(tier: BudgetTierWithCount) {
    setEditingTier(tier);
    setTierForm({
      label: tier.label,
      amount: tier.amount,
      maxParticipants: tier.maxParticipants,
    });
    setTierDialogOpen(true);
  }

  async function handleTierSubmit() {
    if (!tierForm.label.trim()) {
      toast.error('Le nom du tarif est requis');
      return;
    }
    if (tierForm.amount <= 0) {
      toast.error('Le montant doit etre superieur a 0');
      return;
    }
    if (tierForm.maxParticipants < 1) {
      toast.error('Le nombre de participants doit etre au moins 1');
      return;
    }

    setTierSubmitting(true);
    try {
      const url = editingTier ? '/api/budget-tiers' : '/api/budget-tiers';
      const method = editingTier ? 'PATCH' : 'POST';
      const body = editingTier
        ? { id: editingTier.id, ...tierForm }
        : tierForm;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Erreur');
      }

      toast.success(editingTier ? 'Tarif mis a jour' : 'Tarif cree avec succes');
      setTierDialogOpen(false);
      fetchTiers();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Erreur lors de l\'operation';
      toast.error(msg);
    } finally {
      setTierSubmitting(false);
    }
  }

  async function handleToggleActive(tier: BudgetTierWithCount) {
    try {
      const res = await fetch('/api/budget-tiers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: tier.id, isActive: !tier.isActive }),
      });
      if (!res.ok) throw new Error();
      toast.success(tier.isActive ? 'Tarif desactive' : 'Tarif active');
      fetchTiers();
    } catch {
      toast.error('Erreur lors du changement de statut');
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch('/api/budget-tiers', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Erreur');
      }
      toast.success('Tarif supprime');
      setDeleteTarget(null);
      fetchTiers();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Erreur lors de la suppression';
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  }

  // ======================== Settings save ========================
  async function handleSaveSettings() {
    setSettingsSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commissionRate,
          maxDailyMissions,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success('Parametres enregistres');
      fetchSettings();
      fetchTiers(); // refresh to recalculate rewards
    } catch {
      toast.error('Erreur lors de l\'enregistrement');
    } finally {
      setSettingsSaving(false);
    }
  }

  // ======================== Preview for dialog ========================
  const previewReward = calcReward(
    tierForm.amount || 0,
    tierForm.maxParticipants || 1,
    currentCommission
  );
  const previewCommission = (tierForm.amount || 0) * (currentCommission / 100);

  // ======================== Settings example calculation ========================
  const examplePack = 5000;
  const exampleParticipants = 10;
  const exampleCommission = (examplePack * currentCommission) / 100;
  const exampleReward = calcReward(examplePack, exampleParticipants, currentCommission);

  // ======================== Render: Tier Card Skeleton ========================
  function TierCardSkeleton() {
    return (
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-start justify-between">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-5 w-16" />
          </div>
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-36" />
          <Separator />
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-20" />
            <div className="flex gap-2">
              <Skeleton className="h-8 w-8 rounded-md" />
              <Skeleton className="h-8 w-8 rounded-md" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // ======================== Render: Tier Card ========================
  function TierCard({ tier }: { tier: BudgetTierWithCount }) {
    const reward = calcReward(tier.amount, tier.maxParticipants, currentCommission);
    const campaignCount = tier._count?.campaigns ?? 0;

    return (
      <Card className={tier.isActive ? '' : 'opacity-70'}>
        <CardContent className="p-4 space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-semibold text-sm truncate">{tier.label}</h3>
              <p className="text-lg font-bold text-primary mt-0.5">
                {formatCurrency(tier.amount)}
              </p>
            </div>
            <Badge
              variant={tier.isActive ? 'default' : 'secondary'}
              className="shrink-0 text-xs"
            >
              {tier.isActive ? 'Actif' : 'Inactif'}
            </Badge>
          </div>

          {/* Details */}
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <p className="text-muted-foreground text-xs">Participants max</p>
              <p className="font-medium flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-muted-foreground" />
                {tier.maxParticipants}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Campagnes</p>
              <p className="font-medium">{campaignCount}</p>
            </div>
          </div>

          {/* Reward per participant */}
          <div className="bg-primary/5 border border-primary/10 rounded-lg p-2.5">
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              Revenu par participant
            </p>
            <p className="text-sm font-bold text-primary mt-0.5">
              {formatCurrency(Math.round(reward))}
            </p>
          </div>

          <Separator />

          {/* Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Label htmlFor={`switch-${tier.id}`} className="text-xs text-muted-foreground">
                Statut
              </Label>
              <Switch
                id={`switch-${tier.id}`}
                checked={tier.isActive}
                onCheckedChange={() => handleToggleActive(tier)}
                className="min-h-[44px] min-w-[44px] data-[state=checked]:bg-primary"
              />
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-9 w-9 p-0"
                onClick={() => openEditDialog(tier)}
                aria-label={`Modifier ${tier.label}`}
              >
                <Pencil className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-9 w-9 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => setDeleteTarget(tier)}
                aria-label={`Supprimer ${tier.label}`}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // ======================== Render: Tier Form Dialog ========================
  function TierFormDialog() {
    const isEdit = editingTier !== null;

    return (
      <Dialog open={tierDialogOpen} onOpenChange={setTierDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {isEdit ? 'Modifier le tarif' : 'Nouveau tarif'}
            </DialogTitle>
            <DialogDescription>
              {isEdit
                ? 'Modifiez les informations du tarif.'
                : 'Definissez un nouveau palier de budget pour les campagnes.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="tier-label">Nom du tarif</Label>
              <Input
                id="tier-label"
                placeholder="ex: Pack Bronze"
                value={tierForm.label}
                onChange={(e) => setTierForm((f) => ({ ...f, label: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="tier-amount">Montant (F CFA)</Label>
                <Input
                  id="tier-amount"
                  type="number"
                  min={1}
                  placeholder="5000"
                  value={tierForm.amount || ''}
                  onChange={(e) =>
                    setTierForm((f) => ({ ...f, amount: Number(e.target.value) || 0 }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tier-max">Participants max</Label>
                <Input
                  id="tier-max"
                  type="number"
                  min={1}
                  placeholder="10"
                  value={tierForm.maxParticipants || ''}
                  onChange={(e) =>
                    setTierForm((f) => ({
                      ...f,
                      maxParticipants: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>

            {/* Preview */}
            {(tierForm.amount > 0 && tierForm.maxParticipants > 0) && (
              <div className="bg-muted/50 border rounded-lg p-3 space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5" />
                  Apercu
                </p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-muted-foreground text-xs">Commission ({currentCommission}%)</p>
                    <p className="font-semibold">{formatCurrency(Math.round(previewCommission))}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">Revenu / participant</p>
                    <p className="font-semibold text-primary">
                      {formatCurrency(Math.round(previewReward))}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setTierDialogOpen(false)}
              disabled={tierSubmitting}
            >
              Annuler
            </Button>
            <Button onClick={handleTierSubmit} disabled={tierSubmitting}>
              {tierSubmitting
                ? 'Enregistrement...'
                : isEdit
                  ? 'Mettre a jour'
                  : 'Creer le tarif'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // ======================== Render ========================
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Coins className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Gestion des tarifs</h2>
            <p className="text-sm text-muted-foreground">
              Configurez les paliers de budget et les parametres de la plateforme
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="tiers" className="flex items-center gap-1.5 min-h-[44px]">
            <Coins className="w-4 h-4" />
            <span className="hidden sm:inline">Paliers</span>
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-1.5 min-h-[44px]">
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Parametres</span>
          </TabsTrigger>
        </TabsList>

        {/* ========== TAB: Budget Tiers ========== */}
        <TabsContent value="tiers" className="mt-4 space-y-4">
          {/* Add button */}
          <div className="flex justify-end">
            <Button
              onClick={openCreateDialog}
              className="min-h-[44px] gap-2"
            >
              <Plus className="w-4 h-4" />
              Ajouter un tarif
            </Button>
          </div>

          {/* Tiers grid */}
          {tiersLoading ? (
            <div className="grid sm:grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => (
                <TierCardSkeleton key={i} />
              ))}
            </div>
          ) : tiers.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Coins className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-muted-foreground font-medium">
                  Aucun tarif defini
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Creez votre premier palier de budget pour commencer.
                </p>
                <Button
                  onClick={openCreateDialog}
                  className="mt-4 min-h-[44px] gap-2"
                  variant="outline"
                >
                  <Plus className="w-4 h-4" />
                  Creer un tarif
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {tiers.map((tier) => (
                <TierCard key={tier.id} tier={tier} />
              ))}
            </div>
          )}
        </TabsContent>

        {/* ========== TAB: Platform Settings ========== */}
        <TabsContent value="settings" className="mt-4 space-y-4">
          {settingsLoading ? (
            <Card>
              <CardContent className="p-6 space-y-6">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Settings form */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Parametres de la plateforme</CardTitle>
                  <CardDescription>
                    Configurez le taux de commission et les limites du systeme.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Commission Rate */}
                  <div className="space-y-2">
                    <Label htmlFor="commission-rate">Taux de commission</Label>
                    <div className="relative">
                      <Input
                        id="commission-rate"
                        type="number"
                        min={0}
                        max={100}
                        step={0.1}
                        value={commissionRate}
                        onChange={(e) =>
                          setCommissionRate(Number(e.target.value) || 0)
                        }
                        className="pr-10"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                        %
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Pourcentage preleve sur chaque campagne comme commission plateforme.
                    </p>
                  </div>

                  <Separator />

                  {/* Max Daily Missions */}
                  <div className="space-y-2">
                    <Label htmlFor="max-daily-missions">
                      Missions quotidiennes max par participant
                    </Label>
                    <Input
                      id="max-daily-missions"
                      type="number"
                      min={1}
                      value={maxDailyMissions}
                      onChange={(e) =>
                        setMaxDailyMissions(Number(e.target.value) || 0)
                      }
                    />
                    <p className="text-xs text-muted-foreground">
                      Nombre maximum de missions qu'un participant peut accepter par jour.
                    </p>
                  </div>

                  <Separator />

                  {/* Save button */}
                  <div className="flex justify-end">
                    <Button
                      onClick={handleSaveSettings}
                      disabled={settingsSaving}
                      className="min-h-[44px] gap-2"
                    >
                      <Settings className="w-4 h-4" />
                      {settingsSaving ? 'Enregistrement...' : 'Enregistrer les parametres'}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Calculated example */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-primary" />
                    Exemple de calcul
                  </CardTitle>
                  <CardDescription>
                    Apercu du calcul de la commission et de la recompense pour un cas type.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted/50 border rounded-lg p-4 space-y-3">
                    <p className="text-sm text-muted-foreground">
                      Pour un pack a <span className="font-semibold text-foreground">{formatCurrency(examplePack)}</span> avec{' '}
                      <span className="font-semibold text-foreground">{exampleParticipants} participants</span>
                    </p>
                    <Separator />
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground">Commission ({currentCommission}%)</p>
                        <p className="text-lg font-bold text-destructive">
                          {formatCurrency(Math.round(exampleCommission))}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Reste distributeur</p>
                        <p className="text-lg font-bold">
                          {formatCurrency(Math.round(examplePack - exampleCommission))}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Revenu / participant</p>
                        <p className="text-lg font-bold text-primary">
                          {formatCurrency(Math.round(exampleReward))}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>
      </Tabs>

      {/* Tier Form Dialog */}
      <TierFormDialog />

      {/* Delete Confirmation */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce tarif ?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget && (
                <>
                  Vous etes sur le point de supprimer le tarif{' '}
                  <span className="font-semibold">&quot;{deleteTarget.label}&quot;</span>
                  ({formatCurrency(deleteTarget.amount)}).
                  {(deleteTarget._count?.campaigns ?? 0) > 0 && (
                    <span className="block mt-2 text-destructive font-medium">
                      Ce tarif est utilise par {deleteTarget._count?.campaigns} campagne(s) active(s).
                      La suppression sera bloquee tant que des campagnes l&apos;utilisent.
                    </span>
                  )}
                  Cette action est irreversible.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel className="min-h-[44px]" disabled={deleting}>
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90 min-h-[44px]"
            >
              {deleting ? 'Suppression...' : 'Supprimer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}