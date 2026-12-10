import { useState } from 'react';
import { can } from './auth.ts';
import Sysenter from './p_sysenter.tsx';
import PSysenterall from './p_sysenterall.tsx';

type Tab = 'add' | 'amend' | 'all' | 'delete';

// The PHP tab strip is rendered inside the app with the existing parameter editors.
//------------------------ Parameter Master Maintenance (p_sysm) page
export default function PSysm() {
    const [tab, setTab] = useState<Tab>('all');
    const tabs: Array<{ key: Tab; label: string; allowed: boolean }> = [
        { key: 'add', label: 'ADD', allowed: can('p_sysm', 'add') },
        { key: 'amend', label: 'AMEND', allowed: can('p_sysm', 'amend') },
        { key: 'all', label: 'ALL', allowed: can('p_sysm') },
        { key: 'delete', label: 'DELETE', allowed: can('p_sysm', 'delete') },
    ];
    return <div className="fade-in">
        <h4 className="mb-1 fw-semibold">Parameter Master Maintenance</h4>
        <p className="text-muted small mb-3">Manage payroll parameter records</p>
        <div className="nav nav-tabs mb-3" role="tablist" aria-label="Parameter maintenance">
            {tabs.map(item => <button key={item.key} type="button" role="tab" id={'param-tab-' + item.key}
                aria-controls="param-panel" aria-selected={tab === item.key} disabled={!item.allowed}
                className={'nav-link' + (tab === item.key ? ' active' : '')} onClick={() => setTab(item.key)}>{item.label}</button>)}
        </div>
        <div id="param-panel" role="tabpanel" aria-labelledby={'param-tab-' + tab}>
            {tab === 'all' ? <PSysenterall apiPrefix="/p_sysm/all" permissionScreen="p_sysm" />
                : <Sysenter key={tab} apiPrefix="/p_sysm" permissionScreen="p_sysm" operation={tab} />}
        </div>
    </div>;
}
