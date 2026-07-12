'use client';

import { useState } from 'react';
import { useAuthStore } from '@/lib/store';
import LoginPage from '@/components/boostok/login-page';
import AppShell from '@/components/boostok/app-shell';

// Admin
import AdminDashboard from '@/components/boostok/admin/admin-dashboard';
import UserManagement from '@/components/boostok/admin/user-management';
import CampaignManagement from '@/components/boostok/admin/campaign-management';
import MissionValidation from '@/components/boostok/admin/mission-validation';
import FinancialManagement from '@/components/boostok/admin/financial-management';
import ReputationReview from '@/components/boostok/admin/reputation-review';

// Promoteur
import PromoteurDashboard from '@/components/boostok/promoteur/promoteur-dashboard';
import CreateCampaign from '@/components/boostok/promoteur/create-campaign';
import MyCampaigns from '@/components/boostok/promoteur/my-campaigns';
import CampaignDetail from '@/components/boostok/promoteur/campaign-detail';

// Participant
import ParticipantDashboard from '@/components/boostok/participant/participant-dashboard';
import AvailableMissions from '@/components/boostok/participant/available-missions';
import MyMissions from '@/components/boostok/participant/my-missions';
import MissionDetail from '@/components/boostok/participant/mission-detail';
import ReputationView from '@/components/boostok/participant/reputation-view';

// Shared
import WalletView from '@/components/boostok/shared/wallet-view';
import MessagingView from '@/components/boostok/shared/messaging-view';

export default function Home() {
  const { isAuthenticated, user } = useAuthStore();
  const [subView, setSubView] = useState<{ type: string; id?: string } | null>(null);

  if (!isAuthenticated || !user) {
    return <LoginPage />;
  }

  const renderContent = (activeNav: string, setActiveNav: (key: string) => void) => {
    // Sub-view navigation
    if (subView) {
      switch (subView.type) {
        case 'campaign-detail':
          return (
            <CampaignDetail
              campaignId={subView.id!}
              onBack={() => { setSubView(null); }}
            />
          );
        case 'mission-detail':
          return (
            <MissionDetail
              missionId={subView.id!}
              onBack={() => { setSubView(null); }}
            />
          );
        default:
          setSubView(null);
          break;
      }
    }

    // Role-based routing
    switch (user.role) {
      case 'ADMIN':
        switch (activeNav) {
          case 'dashboard':
            return <AdminDashboard />;
          case 'users':
            return <UserManagement />;
          case 'campaigns':
            return (
              <CampaignManagement
                onSelectCampaign={(id) => setSubView({ type: 'campaign-detail', id })}
              />
            );
          case 'missions':
            return <MissionValidation />;
          case 'financial':
            return <FinancialManagement />;
          case 'reputation':
            return <ReputationReview />;
          case 'messages':
            return <MessagingView />;
          default:
            return <AdminDashboard />;
        }

      case 'PROMOTEUR':
        switch (activeNav) {
          case 'dashboard':
            return (
              <PromoteurDashboard
                onCreateCampaign={() => setActiveNav('create-campaign')}
                onMyCampaigns={() => setActiveNav('my-campaigns')}
              />
            );
          case 'create-campaign':
            return (
              <CreateCampaign
                onSuccess={() => setActiveNav('my-campaigns')}
              />
            );
          case 'my-campaigns':
            return (
              <MyCampaigns
                onSelectCampaign={(id) => setSubView({ type: 'campaign-detail', id })}
              />
            );
          case 'wallet':
            return <WalletView />;
          case 'messages':
            return <MessagingView />;
          default:
            return <PromoteurDashboard onCreateCampaign={() => setActiveNav('create-campaign')} onMyCampaigns={() => setActiveNav('my-campaigns')} />;
        }

      case 'PARTICIPANT':
        switch (activeNav) {
          case 'dashboard':
            return (
              <ParticipantDashboard
                onAvailableMissions={() => setActiveNav('available-missions')}
                onMyMissions={() => setActiveNav('my-missions')}
              />
            );
          case 'available-missions':
            return <AvailableMissions />;
          case 'my-missions':
            return (
              <MyMissions
                onSelectMission={(id) => setSubView({ type: 'mission-detail', id })}
              />
            );
          case 'wallet':
            return <WalletView />;
          case 'reputation':
            return <ReputationView />;
          case 'messages':
            return <MessagingView />;
          default:
            return <ParticipantDashboard onAvailableMissions={() => setActiveNav('available-missions')} onMyMissions={() => setActiveNav('my-missions')} />;
        }

      default:
        return null;
    }
  };

  return (
    <AppShell>
      {(activeNav, setActiveNav) => renderContent(activeNav, setActiveNav)}
    </AppShell>
  );
}