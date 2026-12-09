import React from 'react';
import { BookOpen, Building2, PhoneCall, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useShield } from '../context/ShieldContext';

const VERIFIED_HELPLINES = [
  {
    name: 'National Emergency Response Number (India)',
    number: '112',
    scope: 'Official 24/7 Police, Ambulance & Immediate Safety Dispatch',
  },
  {
    name: 'Women Helpline (All-India Police)',
    number: '1091',
    scope: 'Official Women in Distress Emergency Helpline',
  },
  {
    name: 'Women Helpline (Domestic Abuse & Crisis Support)',
    number: '181',
    scope: 'Official 24/7 Women Support, Counselling & Shelter Referral',
  },
  {
    name: 'National Commission for Women (NCW) 24x7 Helpline',
    number: '7827-170-170',
    scope: 'Official Support Against Violence & Harassment',
  },
];

export const PublicSafetyInfoView: React.FC = () => {
  const { state, setActiveTab } = useShield();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
        <p className="text-xs font-medium text-violet-300">
          Public Safety Guidance · Women Safety Precautions &amp; Verified Contacts
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-50">
          Women Safety Information &amp; Helplines
        </h1>
        <p className="mt-1 max-w-2xl text-xs text-slate-300">
          Practical guidance on what to do when feeling unsafe, how to report incidents, and clear
          separation between verified official helplines and simulated prototype directory records.
        </p>
      </div>

      {/* Verified Official vs Simulated Notice */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-emerald-500/30 bg-[#10162B] p-6 lg:col-span-6">
          <div className="flex items-center gap-2">
            <PhoneCall className="h-5 w-5 text-emerald-400" />
            <h2 className="text-base font-bold text-slate-100">
              Verified Official Emergency Helplines
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Official public emergency numbers (use your phone dialer directly in a real emergency).
          </p>

          <div className="mt-4 divide-y divide-slate-800">
            {VERIFIED_HELPLINES.map((h) => (
              <div key={h.number} className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-slate-100">{h.name}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{h.scope}</p>
                </div>
                <span className="font-mono-tabular shrink-0 rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-3 py-1.5 text-sm font-bold text-emerald-300">
                  {h.number}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-[#10162B] p-6 lg:col-span-6">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-amber-400" />
            <h2 className="text-base font-bold text-slate-100">
              Simulated Sample Directory Contacts (Demo Only)
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            The facilities and response units inside S.H.I.E.L.D. use simulated sample coordinates
            and sample numbers marked &quot;(Sample)&quot; for hackathon testing.
          </p>

          <div className="mt-4 divide-y divide-slate-800">
            {state.facilities.slice(0, 4).map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-4 py-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-100">{f.name}</p>
                  <p className="text-slate-400">
                    {f.category} · {f.availability}
                  </p>
                </div>
                <span className="font-mono-tabular shrink-0 text-slate-300">{f.phone}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('facilities')}
            className="mt-4 min-h-[40px] w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            Browse All {state.facilities.length} Safe Shelters, Police &amp; Hospitals
          </button>
        </div>
      </div>

      {/* Actionable Safety Guidelines */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
          <div className="flex items-center gap-2 text-red-400">
            <ShieldAlert className="h-5 w-5" />
            <h3 className="text-base font-bold text-slate-100">When Feeling Unsafe or Followed</h3>
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-300">
            <li>Move immediately toward a lit public space, pharmacy, transit booth, or open shop.</li>
            <li>Cross to the opposite side of the street or enter a staffed shelter / police outpost.</li>
            <li>Trigger SOS in S.H.I.E.L.D. or call 112 / 1091 and keep your phone speaker accessible.</li>
            <li>Share your live coordinates with a trusted family member before boarding late transit.</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
          <div className="flex items-center gap-2 text-violet-400">
            <ShieldCheck className="h-5 w-5" />
            <h3 className="text-base font-bold text-slate-100">What to Do During Harassment</h3>
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-300">
            <li>Speak firmly and loudly to draw bystander attention and establish clear boundaries.</li>
            <li>Note physical landmarks, vehicle registration numbers, or transit bay IDs if safe.</li>
            <li>Ask station staff, bus conductors, or security personnel for immediate escort.</li>
            <li>Seek medical &amp; crisis support at a One-Stop Centre (Sakhi) without delay.</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#10162B] p-6">
          <div className="flex items-center gap-2 text-sky-400">
            <BookOpen className="h-5 w-5" />
            <h3 className="text-base font-bold text-slate-100">How to Report Incidents Safely</h3>
          </div>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-300">
            <li>Use S.H.I.E.L.D. Incident Reporting to log harassment, stalking, or unlit zones.</li>
            <li>Select Anonymous Reporting if you wish to keep your name and phone private.</li>
            <li>Pin the exact streetlight, alley, or bus bay on the map so teams can patrol it.</li>
            <li>In real incidents, file an official report at the nearest Women Police Desk or 112.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
