'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Search, MoreHorizontal, ShieldCheck, Ban, PauseCircle, RotateCcw, Trash2, AlertTriangle } from 'lucide-react';
import { getInitials, getReputationColor } from '@/lib/format';
import { ROLE_LABELS } from '@/lib/constants';
import { useAuthStore } from '@/lib/store';
import type { User, UserRole, UserStatus } from '@/lib/types';
import { toast } from 'sonner';

export default function UserManagement() {
  const { user: currentUser } = useAuthStore();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [confirmAction, setConfirmAction] = useState<{ user: User; action: string } | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter !== 'ALL') params.set('role', roleFilter);
      if (search) params.set('search', search);
      const res = await fetch(`/api/users?${params}`);
      if (res.ok) {
        const json = await res.json();
        setUsers(json.data || json);
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [roleFilter, search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleAction = async () => {
    if (!confirmAction) return;
    const { user: targetUser, action } = confirmAction;

    // Handle delete action separately
    if (action === 'DELETE') {
      if (!currentUser?.id) {
        toast.error('Erreur d\'authentification');
        setConfirmAction(null);
        return;
      }
      setDeleting(true);
      try {
        const res = await fetch(`/api/users`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: targetUser.id, adminId: currentUser.id }),
        });
        if (res.ok) {
          toast.success(`${targetUser.name} a été supprimé avec succès`);
          fetchUsers();
        } else {
          const data = await res.json().catch(() => ({}));
          toast.error(data.error || 'Erreur lors de la suppression');
        }
      } catch {
        toast.error('Erreur réseau');
      }
      setDeleting(false);
      setConfirmAction(null);
      return;
    }

    const body: Record<string, unknown> = {};
    if (action === 'SUSPENDED' || action === 'BANNED' || action === 'ACTIVE') body.status = action;
    if (action === 'kyc') body.kycVerified = true;
    try {
      const res = await fetch(`/api/users/${targetUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        toast.success(`Action effectuée avec succès`);
        fetchUsers();
      } else {
        toast.error('Erreur lors de l\'action');
      }
    } catch { toast.error('Erreur réseau'); }
    setConfirmAction(null);
  };

  const roleTabs: { label: string; value: 'ALL' | UserRole }[] = [
    { label: 'Tous', value: 'ALL' },
    { label: 'Participants', value: 'PARTICIPANT' },
    { label: 'Promoteurs', value: 'PROMOTEUR' },
  ];

  const statusColors: Record<UserStatus, string> = {
    ACTIVE: 'bg-emerald-100 text-emerald-700',
    SUSPENDED: 'bg-amber-100 text-amber-700',
    BANNED: 'bg-rose-100 text-rose-700',
  };
  const statusLabels: Record<UserStatus, string> = {
    ACTIVE: 'Actif', SUSPENDED: 'Suspendu', BANNED: 'Banni',
  };

  const isDeleteAction = confirmAction?.action === 'DELETE';

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom ou email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-1 bg-muted rounded-lg p-1">
          {roleTabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setRoleFilter(tab.value)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                roleFilter === tab.value
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-3">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">Aucun utilisateur trouvé</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Utilisateur</TableHead>
                  <TableHead className="hidden md:table-cell">Email</TableHead>
                  <TableHead>Rôle</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="hidden lg:table-cell">Réputation</TableHead>
                  <TableHead className="w-12">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">{getInitials(u.name)}</AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{u.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">{u.email}</TableCell>
                    <TableCell>
                      <span className={`text-xs font-semibold ${ROLE_LABELS[u.role].color}`}>
                        {ROLE_LABELS[u.role].label}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusColors[u.status]}>
                        {statusLabels[u.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className={`hidden lg:table-cell font-semibold ${getReputationColor(u.reputation)}`}>
                      {u.reputation}/100
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {u.status === 'ACTIVE' && (
                            <>
                              <DropdownMenuItem className="cursor-pointer" onClick={() => setConfirmAction({ user: u, action: 'SUSPENDED' })}>
                                <PauseCircle className="w-4 h-4 mr-2 text-amber-600" /> Suspendre
                              </DropdownMenuItem>
                              <DropdownMenuItem className="cursor-pointer" onClick={() => setConfirmAction({ user: u, action: 'BANNED' })}>
                                <Ban className="w-4 h-4 mr-2 text-rose-600" /> Bannir
                              </DropdownMenuItem>
                            </>
                          )}
                          {u.status !== 'ACTIVE' && (
                            <DropdownMenuItem className="cursor-pointer" onClick={() => setConfirmAction({ user: u, action: 'ACTIVE' })}>
                              <RotateCcw className="w-4 h-4 mr-2 text-emerald-600" /> Réactiver
                            </DropdownMenuItem>
                          )}
                          {!u.kycVerified && (
                            <DropdownMenuItem className="cursor-pointer" onClick={() => setConfirmAction({ user: u, action: 'kyc' })}>
                              <ShieldCheck className="w-4 h-4 mr-2 text-emerald-600" /> Vérifier KYC
                            </DropdownMenuItem>
                          )}
                          {u.role !== 'ADMIN' && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="cursor-pointer text-rose-600 focus:text-rose-600 focus:bg-rose-50" onClick={() => setConfirmAction({ user: u, action: 'DELETE' })}>
                                <Trash2 className="w-4 h-4 mr-2" /> Supprimer
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Confirm dialog */}
      <AlertDialog open={!!confirmAction} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            {isDeleteAction && (
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-rose-100 mx-auto mb-2">
                <AlertTriangle className="w-6 h-6 text-rose-600" />
              </div>
            )}
            <AlertDialogTitle className={isDeleteAction ? 'text-center' : ''}>
              {confirmAction?.action === 'DELETE' ? 'Supprimer l\'utilisateur' :
               confirmAction?.action === 'kyc' ? 'Vérifier le KYC' :
               confirmAction?.action === 'SUSPENDED' ? 'Suspendre l\'utilisateur' :
               confirmAction?.action === 'BANNED' ? 'Bannir l\'utilisateur' : 'Réactiver l\'utilisateur'}
            </AlertDialogTitle>
            <AlertDialogDescription className={isDeleteAction ? 'text-center' : ''}>
              {confirmAction?.action === 'DELETE'
                ? <>
                    <span className="font-semibold">{confirmAction?.user.name}</span> ({confirmAction?.user.email}) sera définitivement supprimé.
                    <br /><br />
                    <span className="text-rose-600 font-medium">Toutes ses données seront perdues :</span> portefeuille, missions, campagnes, transactions et historique.
                    <br /><br />
                    Cette action est <span className="font-semibold">irréversible</span>.
                  </>
                : confirmAction?.action === 'kyc'
                ? `Voulez-vous vérifier le KYC de ${confirmAction?.user.name} ?`
                : confirmAction?.action === 'ACTIVE'
                ? `Voulez-vous réactiver ${confirmAction?.user.name} ?`
                : `Cette action est irréversible. Voulez-vous continuer avec ${confirmAction?.user.name} ?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleAction}
              disabled={deleting}
              className={isDeleteAction ? 'bg-rose-600 hover:bg-rose-700 focus:ring-rose-600' : ''}
            >
              {deleting ? 'Suppression...' : isDeleteAction ? 'Supprimer définitivement' : 'Confirmer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}