'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { TASK_LABELS, ALL_TASKS, VIDEO_THEMES } from '@/lib/constants';
import { formatCurrency } from '@/lib/format';
import { useAuthStore } from '@/lib/store';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Check, Users, Sparkles, ArrowLeft, ArrowRight, Video, Wallet, ListChecks } from 'lucide-react';
import type { TaskType, BudgetTier } from '@/lib/types';
import { toast } from 'sonner';

interface CreateCampaignProps {
  onSuccess: () => void;
}

const STEPS = [
  { key: 'video', label: 'Vidéo', icon: Video },
  { key: 'budget', label: 'Budget', icon: Wallet },
  { key: 'tasks', label: 'Tâches', icon: ListChecks },
] as const;

export default function CreateCampaign({ onSuccess }: CreateCampaignProps) {
  const { user, updateWallet } = useAuthStore();
  const [step, setStep] = useState(0);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoTheme, setVideoTheme] = useState('');
  const [selectedTierId, setSelectedTierId] = useState<string | null>(null);
  const [tiers, setTiers] = useState<BudgetTier[]>([]);
  const [commissionRate, setCommissionRate] = useState(10);
  const [tasks, setTasks] = useState<TaskType[]>(['WATCH', 'LIKE']);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingTiers, setLoadingTiers] = useState(true);

  // Fetch tiers and commission rate from DB
  useEffect(() => {
    Promise.all([
      fetch('/api/budget-tiers').then((r) => r.ok ? r.json() : null).then((d) => d?.data || []),
      fetch('/api/settings').then((r) => r.ok ? r.json() : null).then((d) => d?.data?.commissionRate || 10),
    ]).then(([tiersData, rate]) => {
      setTiers(tiersData.filter((t: BudgetTier) => t.isActive));
      setCommissionRate(rate);
      setLoadingTiers(false);
    }).catch(() => setLoadingTiers(false));
  }, []);

  const toggleTask = (task: TaskType) => {
    setTasks((prev) => prev.includes(task) ? prev.filter((t) => t !== task) : [...prev, task]);
  };

  const selectedTier = tiers.find((t) => t.id === selectedTierId) || null;
  const rewardPerParticipant = selectedTier ? Math.round((selectedTier.amount - selectedTier.amount * commissionRate / 100) / selectedTier.maxParticipants) : 0;
  const commission = selectedTier ? Math.round(selectedTier.amount * commissionRate / 100) : 0;
  const totalDebit = selectedTier ? selectedTier.amount + commission : 0;
  const balance = user?.wallet?.balanceAvailable || 0;

  const canGoNext = step === 0
    ? videoUrl.trim() !== '' && videoTheme !== ''
    : step === 1
    ? selectedTierId !== null
    : true;

  const handleNext = () => {
    if (canGoNext && step < STEPS.length - 1) setStep(step + 1);
  };

  const handlePrev = () => {
    if (step > 0) setStep(step - 1);
  };

  const handleSubmit = async () => {
    if (!user || !selectedTier) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promoteurId: user.id,
          videoUrl: videoUrl.trim(),
          videoTitle: videoTitle.trim() || undefined,
          videoPlatform: videoTheme,
          budgetTierId: selectedTier.id,
          tasks,
          description: description.trim() || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.wallet) updateWallet(data.wallet);
        toast.success('Campagne créée avec succès ! En attente de validation.');
        onSuccess();
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Erreur lors de la création');
      }
    } catch { toast.error('Erreur réseau'); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold">Créer une campagne</h2>
        <p className="text-sm text-muted-foreground mt-1">Suivez les étapes pour configurer votre campagne</p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, idx) => {
          const Icon = s.icon;
          const isActive = idx === step;
          const isDone = idx < step;
          return (
            <div key={s.key} className="flex items-center gap-2 flex-1">
              <button
                onClick={() => idx < step && setStep(idx)}
                disabled={idx > step}
                className={`flex items-center gap-2 flex-1 p-3 rounded-xl border-2 transition-all cursor-pointer ${
                  isActive
                    ? 'border-primary bg-primary/5'
                    : isDone
                    ? 'border-primary/30 bg-primary/[0.02] cursor-pointer'
                    : 'border-border opacity-50 cursor-not-allowed'
                }`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isDone ? 'bg-primary text-primary-foreground' :
                  isActive ? 'bg-primary/10 text-primary' :
                  'bg-muted text-muted-foreground'
                }`}>
                  {isDone ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </div>
                <span className={`text-sm font-medium hidden sm:inline ${
                  isActive ? 'text-foreground' : 'text-muted-foreground'
                }`}>
                  {s.label}
                </span>
              </button>
              {idx < STEPS.length - 1 && (
                <div className={`w-6 h-0.5 shrink-0 rounded ${idx < step ? 'bg-primary' : 'bg-border'}`} />
              )}
            </div>
          );
        })}
      </div>

      {/* Step content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          {/* Étape 1: Vidéo */}
          {step === 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Vidéo à promouvoir</CardTitle>
                <CardDescription>Renseignez les informations de votre vidéo</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>URL de la vidéo *</Label>
                  <Input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://www.tiktok.com/@user/video/..." />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Objectif de la vidéo</Label>
                    <Input value={videoTitle} onChange={(e) => setVideoTitle(e.target.value)} placeholder="Ex: Faire connaître mon restaurant" />
                  </div>
                  <div className="space-y-2">
                    <Label>Thème de la vidéo *</Label>
                    <Select value={videoTheme} onValueChange={setVideoTheme}>
                      <SelectTrigger><SelectValue placeholder="Choisir un thème" /></SelectTrigger>
                      <SelectContent>
                        {VIDEO_THEMES.map((t) => (
                          <SelectItem key={t.value} value={t.value}>
                            {t.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Décrivez votre campagne..." rows={3} />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Étape 2: Budget */}
          {step === 1 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  Choisir un budget
                </CardTitle>
                <CardDescription>Sélectionnez le pack adapté à votre campagne</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {loadingTiers ? (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="h-36 rounded-xl border-2 animate-pulse bg-muted" />
                    ))}
                  </div>
                ) : tiers.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>Aucun tarif disponible. Contactez l'administrateur.</p>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {tiers.map((t) => {
                      const isSelected = selectedTierId === t.id;
                      const canAfford = balance >= t.amount;
                      const reward = Math.round((t.amount - t.amount * commissionRate / 100) / t.maxParticipants);
                      return (
                        <motion.button
                          key={t.id}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                          onClick={() => canAfford && setSelectedTierId(t.id)}
                          disabled={!canAfford}
                          className={`relative text-left p-4 rounded-xl border-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-primary bg-primary/5 shadow-sm'
                              : canAfford
                              ? 'border-border hover:border-primary/30'
                              : 'border-border opacity-50 cursor-not-allowed'
                          }`}
                        >
                          {isSelected && (
                            <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                              <Check className="w-4 h-4 text-primary-foreground" />
                            </div>
                          )}
                          <p className="font-bold text-lg">{t.label}</p>
                          <p className="text-2xl font-bold text-primary mt-1">{formatCurrency(t.amount)}</p>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground mt-2">
                            <Users className="w-3.5 h-3.5" />
                            <span>{t.maxParticipants} participants max</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatCurrency(reward)} / participant
                          </p>
                          {!canAfford && (
                            <p className="text-xs text-rose-600 font-medium mt-1">Solde insuffisant</p>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {/* Cost breakdown */}
                {selectedTier && (
                  <div className="bg-muted rounded-lg p-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Budget</span>
                      <span className="font-medium">{formatCurrency(selectedTier.amount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Récompense / participant</span>
                      <span className="font-medium">{formatCurrency(rewardPerParticipant)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Commission plateforme ({commissionRate}%)</span>
                      <span className="font-medium">{formatCurrency(commission)}</span>
                    </div>
                    <div className="border-t pt-2 flex justify-between font-semibold">
                      <span>Total débité</span>
                      <span className="text-primary">{formatCurrency(totalDebit)}</span>
                    </div>
                  </div>
                )}

                {/* Balance info */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Wallet className="w-4 h-4" />
                  <span>Votre solde : <span className="font-semibold text-foreground">{formatCurrency(balance)}</span></span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Étape 3: Tâches */}
          {step === 2 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Tâches requises</CardTitle>
                <CardDescription>Cochez les actions que les participants doivent effectuer</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {ALL_TASKS.map((task) => {
                    const taskInfo = TASK_LABELS[task];
                    if (!taskInfo) return null;
                    const checked = tasks.includes(task);
                    return (
                      <label
                        key={task}
                        className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer transition-colors"
                      >
                        <Checkbox checked={checked} onCheckedChange={() => toggleTask(task)} />
                        <p className={`text-sm font-medium ${checked ? '' : 'text-muted-foreground'}`}>
                          {taskInfo.label}
                        </p>
                      </label>
                    );
                  })}
                </div>

                {/* Summary */}
                {selectedTier && (
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 space-y-2 text-sm">
                    <p className="font-semibold">Récapitulatif</p>
                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                      <span>Thème :</span>
                      <span className="text-foreground text-right">{VIDEO_THEMES.find(t => t.value === videoTheme)?.label || videoTheme}</span>
                      <span>Forfait :</span>
                      <span className="text-foreground text-right">{selectedTier.label}</span>
                      <span>Participants :</span>
                      <span className="text-foreground text-right">{selectedTier.maxParticipants}</span>
                      <span>Récompense / participant :</span>
                      <span className="text-foreground text-right">{formatCurrency(rewardPerParticipant)}</span>
                      <span>Tâches :</span>
                      <span className="text-foreground text-right">{tasks.length} action{tasks.length > 1 ? 's' : ''}</span>
                    </div>
                    <div className="border-t pt-2 flex justify-between font-semibold text-sm">
                      <span>Total débité</span>
                      <span className="text-primary">{formatCurrency(totalDebit)}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation buttons */}
      <div className="flex gap-3">
        {step > 0 && (
          <Button variant="outline" className="flex-1 sm:flex-none min-h-[44px]" onClick={handlePrev}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Précédent
          </Button>
        )}
        {step < STEPS.length - 1 ? (
          <Button className="flex-1 sm:flex-none min-h-[44px]" disabled={!canGoNext} onClick={handleNext}>
            Suivant <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        ) : (
          <Button
            className="flex-1 min-h-[44px]"
            disabled={tasks.length === 0 || submitting}
            onClick={handleSubmit}
          >
            {submitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Sparkles className="w-5 h-5 mr-2" />}
            Créer la campagne
          </Button>
        )}
      </div>
    </div>
  );
}