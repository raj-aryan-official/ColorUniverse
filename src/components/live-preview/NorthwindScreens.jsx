import { useState } from 'react';
import PropTypes from 'prop-types';
import { NwAlert, NwBadge, NwBarChart, NwButton, NwCard, NwDonutChart, NwInput, NwLineChart } from './NorthwindKit';

function TopShell({ activeNav, forcedState, children }) {
  const nav = ['Overview', 'Projects', 'Settings', 'Billing'];
  return (
    <div className="space-y-4">
      <header
        data-lp-surface="surface"
        data-lp-label="Navbar, surface"
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
        style={{
          backgroundColor: 'var(--lp-surface)',
          borderBottom: 'var(--lp-border-w) solid var(--lp-divider)',
        }}
      >
        <div className="flex items-center gap-4">
          <span
            data-lp-role="primary"
            data-lp-label="Brand mark, primary"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold"
            style={{ backgroundColor: 'var(--lp-primary)', color: 'var(--lp-on-primary)' }}
          >
            N
          </span>
          <span className="text-sm font-semibold" style={{ fontFamily: 'var(--lp-h-font)', fontWeight: 'var(--lp-h-weight)' }}>
            Northwind
          </span>
          <nav className="hidden items-center gap-4 text-xs sm:flex">
            {nav.map((item) => (
              <span
                key={item}
                data-lp-surface={item === activeNav ? 'link' : 'mutedText'}
                data-lp-label={item === activeNav ? 'Active nav, link' : 'Nav item, mutedText'}
                style={{ color: item === activeNav ? 'var(--lp-link)' : 'var(--lp-muted)', fontWeight: item === activeNav ? 600 : 400 }}
              >
                {item}
              </span>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <NwButton variant="ghost" forcedState={forcedState}>Docs</NwButton>
          <NwButton variant="primary" forcedState={forcedState}>New project</NwButton>
        </div>
      </header>
      <div className="px-4 pb-5">{children}</div>
    </div>
  );
}

TopShell.propTypes = {
  activeNav: PropTypes.string,
  forcedState: PropTypes.string,
  children: PropTypes.node.isRequired,
};

export function LandingScreen({ forcedState }) {
  const [modalOpen, setModalOpen] = useState(false);
  return (
    <TopShell activeNav="Overview" forcedState={forcedState}>
      <div className="space-y-5">
        <NwCard>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <NwBadge role="accent">Release 2.4</NwBadge>
              <h3
                data-lp-surface="text"
                data-lp-label="Hero heading, text"
                className="text-2xl tracking-tight"
                style={{ fontFamily: 'var(--lp-h-font)', fontWeight: 'var(--lp-h-weight)', color: 'var(--lp-text)' }}
              >
                Plan the week without the noise.
              </h3>
              <p className="max-w-lg text-xs" style={{ color: 'var(--lp-muted)' }}>
                Keep schedules, design tokens, and team handoffs in one calm workspace.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <NwButton variant="primary" forcedState={forcedState} onClick={() => setModalOpen(true)}>
                  Start trial
                </NwButton>
                <NwButton variant="secondary" forcedState={forcedState}>
                  Read guide
                </NwButton>
              </div>
            </div>
            <div className="w-full max-w-xs">
              <NwBarChart />
            </div>
          </div>
        </NwCard>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            ['Shared scales', 'primary', 'Every surface and status token stays synced.'],
            ['Fast reviews', 'secondary', 'Compare light and dark screens side by side.'],
            ['Clean exports', 'info', 'Copy CSS variables, Tailwind, or JSON tokens.'],
          ].map(([title, role, desc]) => (
            <NwCard key={title} raised>
              <div className="space-y-1.5">
                <NwBadge role={role}>{role}</NwBadge>
                <p className="text-sm font-semibold" style={{ fontFamily: 'var(--lp-h-font)', fontWeight: 'var(--lp-h-weight)' }}>
                  {title}
                </p>
                <p className="text-xs" style={{ color: 'var(--lp-muted)' }}>{desc}</p>
              </div>
            </NwCard>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <NwAlert role="success" title="Build ready" body="All 12 surface tokens pass AA contrast." />
          <NwAlert role="warning" title="Pending review" body="Check dark-mode border contrast before release." />
        </div>

        {modalOpen && (
          <div className="rounded-lg p-4 text-xs" style={{ backgroundColor: 'var(--lp-raised)', border: '1px solid var(--lp-border)' }}>
            <div className="flex items-center justify-between">
              <p className="font-semibold">Workspace created</p>
              <NwButton variant="ghost" onClick={() => setModalOpen(false)}>Close</NwButton>
            </div>
          </div>
        )}
      </div>
    </TopShell>
  );
}

LandingScreen.propTypes = { forcedState: PropTypes.string };

export function DashboardScreen({ forcedState }) {
  return (
    <TopShell activeNav="Overview" forcedState={forcedState}>
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          {[
            ['Active teams', '142', 'success', '+12%'],
            ['Open tasks', '38', 'info', 'On track'],
            ['Blocked', '3', 'danger', 'Needs fix'],
            ['Response time', '18ms', 'accent', 'Fast'],
          ].map(([label, val, role, badge]) => (
            <NwCard key={label}>
              <p className="text-xs" style={{ color: 'var(--lp-muted)' }}>{label}</p>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-xl font-semibold" style={{ fontFamily: 'var(--lp-h-font)' }}>{val}</span>
                <NwBadge role={role}>{badge}</NwBadge>
              </div>
            </NwCard>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <NwCard>
            <p className="mb-2 text-sm font-semibold" style={{ fontFamily: 'var(--lp-h-font)' }}>Weekly throughput</p>
            <NwBarChart />
          </NwCard>
          <NwCard>
            <p className="mb-2 text-sm font-semibold" style={{ fontFamily: 'var(--lp-h-font)' }}>Release velocity</p>
            <NwLineChart />
          </NwCard>
        </div>

        <NwCard raised>
          <div className="flex flex-wrap items-center gap-4">
            <NwDonutChart />
            <div className="flex-1 space-y-2 text-xs">
              <p className="text-sm font-semibold" style={{ fontFamily: 'var(--lp-h-font)' }}>Milestone progress</p>
              <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--lp-divider)' }}>
                <div className="h-full w-3/4 rounded-full" style={{ backgroundColor: 'var(--lp-primary)' }} />
              </div>
              <p style={{ color: 'var(--lp-muted)' }}>75% of Q3 milestones verified across light and dark modes.</p>
            </div>
          </div>
        </NwCard>
      </div>
    </TopShell>
  );
}

DashboardScreen.propTypes = { forcedState: PropTypes.string };

export function FormSettingsScreen({ forcedState }) {
  const [name, setName] = useState('Northwind Core');
  const [notify, setNotify] = useState(true);
  const [tab, setTab] = useState('General');
  return (
    <TopShell activeNav="Settings" forcedState={forcedState}>
      <div className="space-y-4">
        <div className="flex gap-2 border-b pb-2 text-xs" style={{ borderColor: 'var(--lp-divider)' }}>
          {['General', 'Notifications', 'Security'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className="rounded-md px-3 py-1.5 font-medium"
              style={{
                backgroundColor: tab === t ? 'var(--lp-primary)' : 'transparent',
                color: tab === t ? 'var(--lp-on-primary)' : 'var(--lp-muted)',
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <NwCard>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <NwInput label="Workspace name" value={name} onChange={(e) => setName(e.target.value)} state={forcedState} />
            <NwInput label="Billing contact" value="invalid-email" state="error" onChange={() => {}} />
            <NwInput label="API region" value="us-east-1" state="disabled" onChange={() => {}} />
            <div className="flex items-center justify-between pt-4 text-xs">
              <span>Weekly summary emails</span>
              <button
                type="button"
                role="switch"
                aria-checked={notify}
                onClick={() => setNotify((v) => !v)}
                className="h-6 w-11 rounded-full p-0.5 transition-colors"
                style={{ backgroundColor: notify ? 'var(--lp-primary)' : 'var(--lp-border)' }}
              >
                <span
                  className="block h-5 w-5 rounded-full transition-transform"
                  style={{
                    backgroundColor: 'var(--lp-surface)',
                    transform: notify ? 'translateX(20px)' : 'translateX(0)',
                  }}
                />
              </button>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <NwButton variant="primary" forcedState={forcedState}>Save changes</NwButton>
            <NwButton variant="danger" forcedState={forcedState}>Delete workspace</NwButton>
          </div>
        </NwCard>
      </div>
    </TopShell>
  );
}

FormSettingsScreen.propTypes = { forcedState: PropTypes.string };

export function DataTableScreen({ forcedState }) {
  const [selected, setSelected] = useState(1);
  const rows = [
    { id: 0, item: 'Design System Core', owner: 'M. Patel', status: 'success', label: 'Active' },
    { id: 1, item: 'Billing Checkout v2', owner: 'S. Chen', status: 'warning', label: 'Review' },
    { id: 2, item: 'Analytics Pipeline', owner: 'A. Novak', status: 'info', label: 'Queued' },
    { id: 3, item: 'Legacy Auth Bridge', owner: 'R. Gomez', status: 'danger', label: 'Failing' },
  ];
  return (
    <TopShell activeNav="Projects" forcedState={forcedState}>
      <NwCard>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--lp-divider)', color: 'var(--lp-muted)' }}>
                <th className="py-2 pr-3 font-medium">Project</th>
                <th className="py-2 pr-3 font-medium">Owner</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setSelected(r.id)}
                  className="cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selected === r.id ? 'var(--lp-selection)' : 'transparent',
                    borderBottom: '1px solid var(--lp-divider)',
                  }}
                >
                  <td className="py-2.5 pr-3 font-medium">{r.item}</td>
                  <td className="py-2.5 pr-3" style={{ color: 'var(--lp-muted)' }}>{r.owner}</td>
                  <td className="py-2.5 pr-3"><NwBadge role={r.status}>{r.label}</NwBadge></td>
                  <td className="py-2.5 text-right"><span style={{ color: 'var(--lp-link)' }}>Inspect</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </NwCard>
    </TopShell>
  );
}

DataTableScreen.propTypes = { forcedState: PropTypes.string };

export function PricingCheckoutScreen({ forcedState }) {
  const plans = [
    { name: 'Starter', desc: 'For small teams shipping a first product.', price: 'Free', role: 'secondary' },
    { name: 'Team', desc: 'Shared token libraries and live audits.', price: 'Standard', role: 'primary' },
    { name: 'Enterprise', desc: 'Custom SSO and multi-brand governance.', price: 'Custom', role: 'accent' },
  ];
  return (
    <TopShell activeNav="Billing" forcedState={forcedState}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {plans.map((p, idx) => (
          <NwCard key={p.name} raised={idx === 1}>
            <div className="space-y-3">
              <NwBadge role={p.role}>{p.name}</NwBadge>
              <p className="text-xl font-semibold" style={{ fontFamily: 'var(--lp-h-font)' }}>{p.price}</p>
              <p className="text-xs" style={{ color: 'var(--lp-muted)' }}>{p.desc}</p>
              <NwButton variant={idx === 1 ? 'primary' : 'secondary'} forcedState={forcedState} className="w-full">
                Choose {p.name}
              </NwButton>
            </div>
          </NwCard>
        ))}
      </div>
    </TopShell>
  );
}

PricingCheckoutScreen.propTypes = { forcedState: PropTypes.string };
