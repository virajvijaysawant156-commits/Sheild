import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Search } from 'lucide-react';
import { useShield } from '../context/ShieldContext';
import { exportIncidentsToCSV, formatTimeAgo } from '../utils/geo';

const PRIORITY_COLORS: Record<string, string> = {
  Critical: '#EF4444',
  High: '#F97316',
  Medium: '#F59E0B',
  Low: '#64748B',
};

export const AnalyticsReportsView: React.FC = () => {
  const { state } = useShield();
  const [logSearch, setLogSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const filteredIncidents = useMemo(() => {
    return state.incidents.filter((i) =>
      categoryFilter === 'ALL' ? true : i.category === categoryFilter
    );
  }, [state.incidents, categoryFilter]);

  const totalIncidents = filteredIncidents.length;
  const activeSOS = filteredIncidents.filter(
    (i) => i.isSOS && i.status !== 'Assistance Completed'
  ).length;
  const resolvedIncidents = filteredIncidents.filter(
    (i) => i.status === 'Assistance Completed'
  ).length;
  const availableTeams = state.teams.filter((t) => t.status === 'Available').length;
  const deployedTeams = state.teams.filter((t) => t.status === 'Deployed').length;

  const byCategoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredIncidents.forEach((inc) => {
      counts[inc.category] = (counts[inc.category] || 0) + 1;
    });
    return Object.entries(counts).map(([category, count]) => ({
      name: category.replace(' Response Team', '').replace(' or Intimidation', ''),
      count,
    }));
  }, [filteredIncidents]);

  const byPriorityData = useMemo(() => {
    const order = ['Critical', 'High', 'Medium', 'Low'];
    return order.map((p) => ({
      name: p,
      value: filteredIncidents.filter((i) => i.priority === p).length,
      color: PRIORITY_COLORS[p],
    }));
  }, [filteredIncidents]);

  const teamUtilizationData = useMemo(() => {
    const statuses = ['Available', 'Deployed', 'Maintenance', 'Unavailable'];
    return statuses.map((st) => ({
      status: st,
      count: state.teams.filter((t) => t.status === st).length,
    }));
  }, [state.teams]);

  const filteredLogs = useMemo(() => {
    if (!logSearch.trim()) return state.activityLogs;
    const q = logSearch.toLowerCase();
    return state.activityLogs.filter(
      (log) =>
        log.summary.toLowerCase().includes(q) ||
        (log.incidentId && log.incidentId.toLowerCase().includes(q)) ||
        log.actionType.toLowerCase().includes(q)
    );
  }, [state.activityLogs, logSearch]);

  const categories = Array.from(new Set(state.incidents.map((i) => i.category)));

  return (
    <div className="space-y-6">
      {/* Header & CSV Export */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#10162B] p-6">
        <div>
          <p className="text-xs font-medium text-violet-300">
            Live Application Metrics · Computed from Active State
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-50">Analytics &amp; Reports</h1>
          <p className="mt-1 text-xs text-slate-400">
            Real-time breakdown of women safety incidents, response resource utilization, and
            reallocation audit logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter analytics by category"
            className="min-h-[40px] rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
          >
            <option value="ALL">All Incident Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => exportIncidentsToCSV(filteredIncidents)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
          >
            <Download className="h-4 w-4" />
            Export CSV Report
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-4">
          <p className="text-xs text-slate-400">Total Safety Incidents</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-slate-50">
            {totalIncidents}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-4">
          <p className="text-xs text-slate-400">Active SOS Alerts</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-red-400">{activeSOS}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-4">
          <p className="text-xs text-slate-400">Resolved Incidents</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-emerald-400">
            {resolvedIncidents}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-4">
          <p className="text-xs text-slate-400">Team Utilization</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-violet-300">
            {deployedTeams} / {state.teams.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">{availableTeams} available</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-4">
          <p className="text-xs text-slate-400">Emergency Reallocations</p>
          <p className="font-mono-tabular mt-1 text-2xl font-bold text-amber-400">
            {state.reallocations.length}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Incidents by Category */}
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-5 lg:col-span-6">
          <h2 className="text-base font-semibold text-slate-100">Incidents by Category</h2>
          <div className="mt-4 h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategoryData} margin={{ top: 8, right: 12, left: -16, bottom: 28 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  interval={0}
                  angle={-18}
                  textAnchor="end"
                />
                <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Incidents by Priority */}
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-5 lg:col-span-3">
          <h2 className="text-base font-semibold text-slate-100">Incidents by Priority</h2>
          <div className="mt-4 h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={byPriorityData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {byPriorityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-xs">
            {byPriorityData.map((p) => (
              <div key={p.name} className="flex items-center justify-between text-slate-300">
                <span>{p.name}</span>
                <span className="font-mono-tabular font-bold" style={{ color: p.color }}>
                  {p.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Team Availability */}
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-5 lg:col-span-3">
          <h2 className="text-base font-semibold text-slate-100">Team Availability</h2>
          <div className="mt-4 h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamUtilizationData} margin={{ top: 8, right: 8, left: -20, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="status" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {teamUtilizationData.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={
                        entry.status === 'Available'
                          ? '#10B981'
                          : entry.status === 'Deployed'
                            ? '#3B82F6'
                            : entry.status === 'Maintenance'
                              ? '#F59E0B'
                              : '#64748B'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Activity & Audit Log */}
      <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              System Activity &amp; Reallocation Log ({filteredLogs.length})
            </h2>
            <p className="text-xs text-slate-400">
              Chronological audit trail of SOS alerts, assignments, reallocations, and completions.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Filter activity logs..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500"
            />
          </div>
        </div>

        <div className="mt-4 max-h-[360px] divide-y divide-slate-800/80 overflow-y-auto">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-col justify-between gap-2 py-3 text-xs sm:flex-row sm:items-center"
            >
              <div>
                <span className="font-mono-tabular font-semibold text-violet-300">
                  {log.actionType}
                </span>
                {log.incidentId && (
                  <span className="font-mono-tabular ml-2 text-slate-400">
                    ({log.incidentId})
                  </span>
                )}
                <p className="mt-0.5 text-slate-200">{log.summary}</p>
              </div>
              <div className="shrink-0 text-left sm:text-right">
                <span className="text-slate-400">{log.actor}</span>
                <p className="font-mono-tabular text-slate-500">{formatTimeAgo(log.timestamp)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
