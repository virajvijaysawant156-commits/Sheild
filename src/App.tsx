import React, { useState } from 'react';
import {
  Activity,
  ArrowRightLeft,
  BarChart3,
  BookOpen,
  Building2,
  FileWarning,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  RotateCcw,
  Shield,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { AnalyticsReportsView } from './components/AnalyticsReportsView';
import { CitizenDashboard } from './components/CitizenDashboard';
import { EmergencyReallocationView } from './components/EmergencyReallocationView';
import { EmergencyTrackingView } from './components/EmergencyTrackingView';
import { IncidentReportingView } from './components/IncidentReportingView';
import { PublicSafetyInfoView } from './components/PublicSafetyInfoView';
import { ResponderDashboard } from './components/ResponderDashboard';
import { ResponseTeamsView } from './components/ResponseTeamsView';
import { SafeFacilitiesView } from './components/SafeFacilitiesView';
import { SafetyMapView } from './components/SafetyMapView';
import { SOSEmergencyView } from './components/SOSEmergencyView';
import { SOSModal } from './components/SOSModal';
import { TrustedContactsView } from './components/TrustedContactsView';
import { ShieldProvider, useShield } from './context/ShieldContext';
import { NavTab } from './types/shield';

interface NavItem {
  id: NavTab;
  label: string;
  icon: React.FC<{ className?: string }>;
  badgeCount?: number;
}

const AppShell: React.FC = () => {
  const {
    state,
    viewMode,
    setViewMode,
    activeTab,
    setActiveTab,
    setSosModalOpen,
    resetDemoData,
  } = useShield();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const activeSosCount = state.incidents.filter(
    (i) => i.isSOS && i.status !== 'Assistance Completed'
  ).length;
  const shortageCount = state.incidents.filter(
    (i) => i.shortageWarning && i.status !== 'Assistance Completed'
  ).length;

  const navItems: NavItem[] = [
    {
      id: 'dashboard',
      label: 'Safety Dashboard',
      icon: LayoutDashboard,
      badgeCount: viewMode === 'responder' ? activeSosCount : undefined,
    },
    { id: 'sos', label: 'SOS Emergency', icon: ShieldAlert },
    { id: 'report', label: 'Incident Reporting', icon: FileWarning },
    { id: 'tracking', label: 'Emergency Tracking', icon: Activity },
    { id: 'contacts', label: 'Trusted Contacts', icon: Users },
    { id: 'teams', label: 'Response Teams', icon: Shield },
    {
      id: 'reallocation',
      label: 'Emergency Reallocation',
      icon: ArrowRightLeft,
      badgeCount: shortageCount > 0 ? shortageCount : undefined,
    },
    { id: 'facilities', label: 'Safe Shelters & Facilities', icon: Building2 },
    { id: 'map', label: 'Safety Map', icon: MapIcon },
    { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
    { id: 'safety-info', label: 'Public Safety Guide', icon: BookOpen },
  ];

  const handleNavClick = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return viewMode === 'citizen' ? <CitizenDashboard /> : <ResponderDashboard />;
      case 'sos':
        return <SOSEmergencyView />;
      case 'report':
        return <IncidentReportingView />;
      case 'tracking':
        return <EmergencyTrackingView />;
      case 'contacts':
        return <TrustedContactsView />;
      case 'teams':
        return <ResponseTeamsView />;
      case 'reallocation':
        return <EmergencyReallocationView />;
      case 'facilities':
        return <SafeFacilitiesView />;
      case 'map':
        return <SafetyMapView />;
      case 'analytics':
        return <AnalyticsReportsView />;
      case 'safety-info':
        return <PublicSafetyInfoView />;
      default:
        return <CitizenDashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-[#070B16] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-800/90 bg-[#0A0F1E] lg:flex">
        {/* Brand */}
        <div className="border-b border-slate-800/80 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 text-white">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display block text-base font-extrabold tracking-tight text-white">
                S.H.I.E.L.D.
              </span>
              <span className="block text-[11px] text-slate-400">Your Safety. Our Priority.</span>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="mt-4 grid grid-cols-2 rounded-xl border border-slate-800 bg-slate-950/70 p-1">
            <button
              type="button"
              onClick={() => setViewMode('citizen')}
              className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'citizen'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Citizen View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('responder')}
              className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'responder'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Responder View
            </button>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                  active
                    ? 'bg-violet-600/20 text-violet-200'
                    : 'text-slate-400 hover:bg-slate-900/70 hover:text-slate-100'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-violet-400' : 'text-slate-500'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badgeCount !== undefined && item.badgeCount > 0 && (
                  <span className="font-mono-tabular shrink-0 rounded-md bg-red-600/25 px-1.5 py-0.5 text-[11px] font-bold text-red-300">
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="space-y-2 border-t border-slate-800/80 p-4">
          <button
            type="button"
            onClick={() => setSosModalOpen(true)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-red-500"
          >
            <ShieldAlert className="h-4 w-4" />
            Trigger SOS Alert
          </button>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:pl-64">
        {/* Top Bar (Clean 3-zone contract) */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-800/90 bg-[#0A0F1E]/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-base font-bold text-slate-100 whitespace-nowrap lg:hidden">
              S.H.I.E.L.D.
            </span>
            <span className="hidden text-sm font-semibold text-slate-200 whitespace-nowrap lg:inline">
              {navItems.find((n) => n.id === activeTab)?.label}
            </span>
          </div>

          <div className="hidden items-center gap-6 text-xs font-medium text-slate-400 md:flex">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'citizen' ? 'responder' : 'citizen')}
              className="whitespace-nowrap hover:text-white"
            >
              Switch to {viewMode === 'citizen' ? 'Responder View' : 'Citizen View'}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('map')}
              className="whitespace-nowrap hover:text-white"
            >
              Safety Map
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('reallocation')}
              className="whitespace-nowrap hover:text-white"
            >
              Reallocation{shortageCount > 0 ? ` (${shortageCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('safety-info')}
              className="whitespace-nowrap hover:text-white"
            >
              Helplines
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSosModalOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white whitespace-nowrap hover:bg-red-500"
            >
              <ShieldAlert className="h-4 w-4" />
              SOS
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 lg:pb-8">
          {renderActiveView()}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Citizen Thumb Zone, compact <= 15% height) */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid h-14 grid-cols-5 border-t border-slate-800 bg-[#0A0F1E]/95 backdrop-blur-md lg:hidden"
      >
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className={`flex flex-col items-center justify-center text-[10px] font-medium ${
            activeTab === 'dashboard' ? 'text-violet-400' : 'text-slate-400'
          }`}
        >
          <LayoutDashboard className="h-4 w-4" />
          <span className="mt-0.5">Home</span>
        </button>

        <button
          type="button"
          onClick={() => handleNavClick('tracking')}
          className={`flex flex-col items-center justify-center text-[10px] font-medium ${
            activeTab === 'tracking' ? 'text-violet-400' : 'text-slate-400'
          }`}
        >
          <Activity className="h-4 w-4" />
          <span className="mt-0.5">Tracking</span>
        </button>

        <button
          type="button"
          onClick={() => setSosModalOpen(true)}
          className="flex flex-col items-center justify-center bg-red-600 text-[10px] font-bold text-white"
        >
          <ShieldAlert className="h-5 w-5" />
          <span>SOS</span>
        </button>

        <button
          type="button"
          onClick={() => handleNavClick('report')}
          className={`flex flex-col items-center justify-center text-[10px] font-medium ${
            activeTab === 'report' ? 'text-violet-400' : 'text-slate-400'
          }`}
        >
          <FileWarning className="h-4 w-4" />
          <span className="mt-0.5">Report</span>
        </button>

        <button
          type="button"
          onClick={() => handleNavClick('map')}
          className={`flex flex-col items-center justify-center text-[10px] font-medium ${
            activeTab === 'map' ? 'text-violet-400' : 'text-slate-400'
          }`}
        >
          <MapIcon className="h-4 w-4" />
          <span className="mt-0.5">Map</span>
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 flex-col border-r border-slate-800 bg-[#0A0F1E] p-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="font-display text-base font-bold text-white">S.H.I.E.L.D.</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-3 grid grid-cols-2 rounded-xl border border-slate-800 bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => {
                  setViewMode('citizen');
                  setMobileMenuOpen(false);
                }}
                className={`rounded-lg py-2 text-xs font-semibold ${
                  viewMode === 'citizen' ? 'bg-violet-600 text-white' : 'text-slate-400'
                }`}
              >
                Citizen View
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('responder');
                  setMobileMenuOpen(false);
                }}
                className={`rounded-lg py-2 text-xs font-semibold ${
                  viewMode === 'responder' ? 'bg-blue-600 text-white' : 'text-slate-400'
                }`}
              >
                Responder View
              </button>
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex min-h-[42px] w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium ${
                      active
                        ? 'bg-violet-600/20 text-violet-200'
                        : 'text-slate-300 hover:bg-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.badgeCount !== undefined && item.badgeCount > 0 && (
                      <span className="font-mono-tabular rounded bg-red-600/25 px-1.5 py-0.5 text-[11px] font-bold text-red-300">
                        {item.badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setConfirmResetOpen(true);
              }}
              className="mt-3 flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Data
            </button>
          </div>
        </div>
      )}

      {/* Confirm Reset Dialog */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0D1324] p-6">
            <h2 className="text-base font-bold text-slate-100">Reset S.H.I.E.L.D. Demo Data?</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              This will restore all 10 sample incidents, 15 response teams, 18 safe facilities,
              trusted contacts, and clear session reallocations back to the initial hackathon demo
              state.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setConfirmResetOpen(false);
                }}
                className="min-h-[40px] rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global SOS Emergency Modal */}
      <SOSModal />
    </div>
  );
};

export default function App() {
  return (
    <ShieldProvider>
      <AppShell />
    </ShieldProvider>
  );
}
