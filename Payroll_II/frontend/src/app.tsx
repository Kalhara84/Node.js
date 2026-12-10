import PSysm from './p_sysm.tsx';
import PDisppayslpAllLangEmpAll from './p_disppayslpAllLangEmpAll.tsx';
import NewPayslip from './new_payslip.tsx';
import PDisppayslp from './p_disppayslp.tsx';
import PPayrolsht from './p_payrolsht.tsx';
import PPtrenterall from './p_ptrenterall.tsx';
import HstnewPayslip from './hstnew_payslip.tsx';
export interface PageProps { params: string[]; }
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { logo } from './assets/index.ts';
import { currentUser, logout, refreshUser, homeFor } from './auth.ts';
import { BrowserRouter, Link, matchRoutes, useLocation, useNavigate } from 'react-router-dom';
import type { AuthUser, Rights, Screen } from './auth.ts';
import Login from './login.tsx';
import Dashboard from './dashboard.tsx';
import Employees from './employees.tsx';
import EmployeesTable from './employees-table.tsx';
import EmployeeView from './employee-view.tsx';
import EmployeeForm from './employee-form.tsx';
import Program from './program.tsx';
import Attendance from './attendance.tsx';
import Holidays from './holidays.tsx';
import Holentergri from './holentergri.tsx';
import Usrenter from './usrenter.tsx';
import Inqurgr from './inqurgr.tsx';
import Account from './account.tsx';
import Inqurgr2 from './inqurgr2.tsx';
import Blank from './blank.tsx';
import Depm from './depm.tsx';
import Noptrn from './noptrn.tsx';
import PNoptrn from './p_noptrn.tsx';
import Disppays from './disppays.tsx';
import Sysenter from './p_sysenter.tsx';
import PSysenterall from './p_sysenterall.tsx';
import ASysm from './a_sysm.tsx';
import PLonm from './p_lonm.tsx';
import PLonmAll from './p_lonm_all.tsx';
import PPtrenter from './p_ptrenter.tsx';
import PTrnenter from './p_trnenter.tsx';
import PPclcmn from './p_pclcmn.tsx';
import ATransfernop from './a_transfernop.tsx';
import PMenenter from './p_menenter.tsx';
import AAttInq from './a_att_inq.tsx';
import ADlym from './a_dlym.tsx';
import ANiginq from './a_niginq.tsx';
import PIncworkday from './p_incworkday.tsx';
import ACorrectatt from './a_correctatt.tsx';
import ATransfnigatt from './a_transfnigatt.tsx';
import ATransferotpay from './a_transferotpay.tsx';
import PPayslipnew from './p_payslipnew.tsx';
import PLonenter from './p_lonenter.tsx';
import PPtrenter1 from './p_ptrenter1.tsx';
import PTrfenter from './p_trfenter.tsx';
import AUploadatts from './a_uploadatts.tsx';
import UpdtrnExcel from './updtrn_excel.tsx';
import sidebarMenuData from './sidebar.json';

//------------------------ Mount-status hook for async callbacks
// Same idea as the old ctx.alive(): false once the page was left (ignore late API answers)
export function useAlive(): () => boolean {
    const ref = useRef(true);
    useEffect(() => {
        ref.current = true;
        return () => {
            ref.current = false;
        };
    }, []);
    return useCallback(() => ref.current, []);
}

//------------------------ Sidebar menu types and configuration
/**
 * Sidebar menu item definition.
 * - Add `href` for a clickable page link.
 * - Add `children` for a collapsible group (supports any nesting depth).
 * - Add `screen` to restrict visibility by user rights, or omit to always show.
 * - Add `action: 'logout'` for items that sign out and open the Login page.
 */
interface MenuItem {
    id: string;
    label: string;
    icon?: string;
    href?: string;
    title?: string;
    sub?: string;
    screen?: Screen;
    action?: 'logout';
    children?: MenuItem[];
}

// Loaded from sidebar-menu.json (edit that file to add, remove, or reorder sidebar items)
const SIDEBAR_MENU: MenuItem[] = sidebarMenuData as MenuItem[];

//------------------------ Filter sidebar menu by user access rights
// Filter menu tree recursively based on the signed-in user's view rights
function filterMenuByAccess(items: MenuItem[], user: AuthUser): MenuItem[] {
    const result: MenuItem[] = [];

    for (const item of items) {
        if (item.screen && !user.access?.[item.screen]?.view) {
            continue;
        }

        if (item.children) {
            const visibleChildren = filterMenuByAccess(item.children, user);
            if (visibleChildren.length === 0) {
                continue;
            }
            result.push({ ...item, children: visibleChildren });
        } else {
            result.push(item);
        }
    }

    return result;
}

function matchesMenuPath(path: string, href: string): boolean {
    return path === href || (href !== '/' && path.startsWith(`${href}/`));
}

//------------------------ Resolve active sidebar item and ancestor groups
// Find the active leaf item and all of its ancestor group IDs for a given path
function findActiveTrail(
    items: MenuItem[],
    menuPath: string,
    ancestors: string[] = []
): { activeItem: MenuItem | null; ancestorIds: string[] } {
    for (const item of items) {
        if (item.href && item.action !== 'logout' && matchesMenuPath(menuPath, item.href)) {
            return { activeItem: item, ancestorIds: ancestors };
        }
        if (item.children) {
            const found = findActiveTrail(item.children, menuPath, [...ancestors, item.id]);
            if (found.activeItem) {
                return found;
            }
        }
    }
    return { activeItem: null, ancestorIds: [] };
}

// Route definition
interface Route {
    path: string;
    page: ComponentType<PageProps>;
    public?: boolean;
    screen?: Screen;
    requiredAction?: keyof Rights;
}

//------------------------ Application route table
// Application routes
const ROUTES: Route[] = [
    { path: '/p_sysm', page: PSysm, screen: 'p_sysm' },
    { path: '/p_disppayslpAllLangEmpAll', page: PDisppayslpAllLangEmpAll, screen: 'p_disppayslp_alllangempall' },
    { path: '/new_payslip', page: NewPayslip, screen: 'new_payslip' },
    { path: '/p_disppayslp', page: PDisppayslp, screen: 'p_disppayslp' },
    { path: '/p_payrolsht', page: PPayrolsht, screen: 'p_payrolsht' },
    { path: '/p_ptrenterall', page: PPtrenterall, screen: 'p_ptrenterall' },
    { path: '/hstnew_payslip', page: HstnewPayslip, screen: 'hstnew_payslip' },
    { path: '/a_holm', page: Holidays, screen: 'a_holm' },
    { path: '/a_holenter', page: Holidays, screen: 'a_holm' },
    { path: '/a_holentergrid', page: Holentergri, screen: 'a_holm', requiredAction: 'add' },
    { path: '/a_inqempatt', page: Attendance, screen: 'a_inqempatt' },

    // Public routes (no login required)
    { path: '/login', page: Login, public: true },

    // Main pages
    { path: '/dashboard', page: Dashboard, screen: 'dashboard' },
    { path: '/account', page: Account },

    // Employee pages
    { path: '/employees', page: Employees, screen: 'employees' },
    { path: '/employees/new', page: EmployeeForm, screen: 'employees', requiredAction: 'add' },
    { path: '/employees/view', page: EmployeesTable, screen: 'employees' },
    { path: '/employees/:id', page: EmployeeView, screen: 'employees' },
    { path: '/employees/:id/edit', page: EmployeeForm, screen: 'employees', requiredAction: 'amend' },

    // Program pages
    { path: '/program/programs', page: Program, screen: 'programs' },
    { path: '/program/users', page: Program, screen: 'users' },

    // Department master page
    { path: '/departments', page: Depm, screen: 'depm' },
    { path: '/depm', page: Depm, screen: 'depm' },

    // Direct transaction entry page
    { path: '/noptrn', page: Noptrn, screen: 'noptrn' },
    { path: '/p_noptrn', page: PNoptrn, screen: 'p_noptrn' },
    { path: '/disppays', page: Disppays, screen: 'disppays' },
    { path: '/sysenter', page: Sysenter, screen: 'sysenter' },
    { path: '/p_sysenterall', page: PSysenterall, screen: 'p_sysenterall' },
    { path: '/a_sysm', page: ASysm, screen: 'a_sysm' },
    { path: '/p_lonm', page: PLonm, screen: 'p_lonm' },
    { path: '/p_lonm_all', page: PLonmAll, screen: 'p_lonm_all' },
    { path: '/p_ptrenter', page: PPtrenter, screen: 'p_ptrenter' },
    { path: '/p_trnenter', page: PTrnenter, screen: 'p_trnenter' },
    { path: '/p_pclcmn', page: PPclcmn, screen: 'p_pclcmn' },
    { path: '/a_transfernop', page: ATransfernop, screen: 'a_transfernop' },
    { path: '/p_menenter', page: PMenenter, screen: 'p_menenter' },
    { path: '/a_att_inq', page: AAttInq, screen: 'a_att_inq' },
    { path: '/a_dlym', page: ADlym, screen: 'a_dlym' },
    { path: '/a_niginq', page: ANiginq, screen: 'a_niginq' },
    { path: '/p_incworkday', page: PIncworkday, screen: 'p_incworkday' },
    { path: '/a_correctatt', page: ACorrectatt, screen: 'a_correctatt' },
    { path: '/a_transfnigatt', page: ATransfnigatt, screen: 'a_transfnigatt' },
    { path: '/a_transferotpay', page: ATransferotpay, screen: 'a_transferotpay' },
    { path: '/p_payslipnew', page: PPayslipnew, screen: 'p_payslipnew' },
    { path: '/p_lonenter', page: PLonenter, screen: 'p_lonenter' },
    { path: '/p_ptrenter1', page: PPtrenter1, screen: 'p_ptrenter1' },
    { path: '/p_trfenter', page: PTrfenter, screen: 'p_trfenter' },
    { path: '/a_uploadatts', page: AUploadatts, screen: 'a_uploadatts' },
    { path: '/updtrn_excel', page: UpdtrnExcel, screen: 'updtrn_excel' },

    { path: '/program/rights', page: Usrenter, screen: 'rights' },
    { path: '/usrenter', page: Usrenter, screen: 'rights' },
    { path: '/inqurgr', page: Inqurgr, screen: 'rights' },
    { path: '/inqurgr2', page: Inqurgr2, screen: 'rights' },

    //Blank Page
    { path: '/blank', page: Blank },
];

// What is currently shown (set after the route, login and rights checks pass)
interface View {
    key: string;
    path: string;
    route: Route;
    params: string[];
    user: AuthUser | null;
}

//------------------------ Recursive sidebar navigation node
// Recursive sidebar item (supports direct links, logout action, and collapsible nested groups)
function SidebarNode({
    item,
    menuPath,
    openIds,
    ancestorSet,
    onToggle,
    onLogout,
    onNavigate,
}: {
    item: MenuItem;
    menuPath: string;
    openIds: Record<string, boolean>;
    ancestorSet: Set<string>;
    onToggle: (id: string) => void;
    onLogout: () => void;
    onNavigate: () => void;
}) {
    const icon = item.icon ? <i className={`bi ${item.icon}`}></i> : null;

    if (item.children) {
        const isOpen = !!openIds[item.id];
        const hasActive = ancestorSet.has(item.id);
        return (
            <div className="side-group">
                <button
                    type="button"
                    className={`side-link side-group-btn${hasActive ? ' has-active' : ''}`}
                    aria-expanded={isOpen}
                    onClick={() => onToggle(item.id)}
                >
                    <span className="side-link-main">
                        {icon}
                        <span>{item.label}</span>
                    </span>
                    <i className={`bi bi-chevron-${isOpen ? 'down' : 'right'} side-chevron`}></i>
                </button>
                {isOpen ? (
                    <div className="side-children">
                        {item.children.map((child) => (
                            <SidebarNode
                                key={child.id}
                                item={child}
                                menuPath={menuPath}
                                openIds={openIds}
                                ancestorSet={ancestorSet}
                                onToggle={onToggle}
                                onLogout={onLogout}
                                onNavigate={onNavigate}
                            />
                        ))}
                    </div>
                ) : null}
            </div>
        );
    }

    if (item.action === 'logout') {
        return (
            <button type="button" className="side-link side-group-btn" onClick={onLogout}>
                <span className="side-link-main">
                    {icon}
                    <span>{item.label}</span>
                </span>
            </button>
        );
    }

    const href = item.href ?? '#';
    const isActive = matchesMenuPath(menuPath, href);
    return (
        <Link to={href} data-menu={href} className={`side-link${isActive ? ' active' : ''}`} onClick={onNavigate}>
            {icon}
            <span>{item.label}</span>
        </Link>
    );
}

//------------------------ Main application shell layout
// Main shell layout (Sidebar + Header + Page content)
function Shell({ user, path, children }: { user: AuthUser; path: string; children: ReactNode }) {
    const navigate = useNavigate();

    // Update topbar breadcrumbs and active menu state
    const menuPath = path === '/a_holenter' || path === '/a_holentergrid' ? '/a_holm' : path === '/program/rights' || path === '/inqurgr' ? '/usrenter' : path;
    const visibleMenu = filterMenuByAccess(SIDEBAR_MENU, user);
    const { activeItem: current, ancestorIds } = findActiveTrail(visibleMenu, menuPath);
    const ancestorKey = ancestorIds.join(',');

    const [openIds, setOpenIds] = useState<Record<string, boolean>>(() => {
        const initial: Record<string, boolean> = {};
        for (const id of ancestorIds) {
            initial[id] = true;
        }
        return initial;
    });

    useEffect(() => {
        if (!ancestorKey) {
            return;
        }
        setOpenIds((prev) => {
            const next = { ...prev };
            for (const id of ancestorKey.split(',')) {
                next[id] = true;
            }
            return next;
        });
    }, [ancestorKey]);

    const toggleGroup = useCallback((id: string) => {
        setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
    }, []);

    //------------------------ Sign-out handler
    const handleLogout = useCallback(() => {
        logout();
        navigate('/login', { replace: true });
    }, [navigate]);

    const ancestorSet = new Set(ancestorIds);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [sidebarHidden, setSidebarHidden] = useState<boolean>(() => {
        try {
            return localStorage.getItem('payroll_sidebar_hidden') === '1';
        } catch {
            return false;
        }
    });

    useEffect(() => {
        setMobileMenuOpen(false);
    }, [path]);

    //------------------------ Sidebar collapse/mobile drawer toggle
    const toggleSidebar = useCallback(() => {
        if (window.innerWidth < 992) {
            setMobileMenuOpen((prev) => !prev);
            return;
        }
        setSidebarHidden((prev) => {
            const next = !prev;
            try {
                localStorage.setItem('payroll_sidebar_hidden', next ? '1' : '0');
            } catch {
                // ignore storage errors
            }
            return next;
        });
    }, []);

    return (
        <div className={`app-shell${sidebarHidden ? ' sidebar-hidden' : ''}${mobileMenuOpen ? ' mobile-open' : ''}`}>
            {mobileMenuOpen ? (
                <div
                    className="sidebar-backdrop d-lg-none"
                    aria-hidden="true"
                    onClick={() => setMobileMenuOpen(false)}
                />
            ) : null}
            <aside className="sidebar" aria-label="Sidebar navigation">
                <div className="brand d-flex align-items-center justify-content-between gap-2">
                    <img src={logo} alt="Mike Flora" />
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary icon-btn d-lg-none"
                        aria-label="Close menu"
                        onClick={() => setMobileMenuOpen(false)}
                    >
                        <i className="bi bi-x-lg"></i>
                    </button>
                </div>
                <div className="nav-label">Menu</div>
                <nav className="side-nav">
                    {visibleMenu.map((item) => (
                        <SidebarNode
                            key={item.id}
                            item={item}
                            menuPath={menuPath}
                            openIds={openIds}
                            ancestorSet={ancestorSet}
                            onToggle={toggleGroup}
                            onLogout={handleLogout}
                            onNavigate={() => setMobileMenuOpen(false)}
                        />
                    ))}
                </nav>
                {user.access?.employees?.add ? (
                    <div className="sidebar-card">
                        <div className="t">Need to add someone?</div>
                        <div className="s">Create a new employee record in a minute.</div>
                        <Link to="/employees/new" className="btn btn-sm" onClick={() => setMobileMenuOpen(false)}>
                            <i className="bi bi-plus-lg me-1"></i>Add employee
                        </Link>
                    </div>
                ) : null}
                <div className="sidebar-foot">Attendance &amp; Payroll System</div>
            </aside>
            <div className="main">
                <header className="topbar">
                    <div className="d-flex align-items-center gap-2 gap-sm-3 min-w-0">
                        <button
                            type="button"
                            className="btn btn-outline-secondary icon-btn sidebar-toggle-btn flex-shrink-0"
                            title="Toggle sidebar"
                            aria-label="Toggle sidebar"
                            onClick={toggleSidebar}
                        >
                            <i className="bi bi-list"></i>
                        </button>
                        <div className="crumb min-w-0">
                            <span id="crumb-title">{current ? current.title : 'Payroll System'}</span>
                            <small id="crumb-sub">{current ? current.sub : ''}</small>
                        </div>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                        <div className="user-chip">
                            <span className="avatar round" style={{ width: '34px', height: '34px', fontSize: '.8rem' }}>{user.name.charAt(0).toUpperCase()}</span>
                            <div className="lh-sm d-none d-sm-block">
                                <div className="small fw-semibold" style={{ color: 'var(--ink)' }}>{user.name}</div>
                                <div className="text-muted" style={{ fontSize: '.7rem' }}>{user.role || user.username}</div>
                            </div>
                        </div>
                        <button
                            className="btn btn-outline-secondary icon-btn"
                            id="logout"
                            title="Logout"
                            aria-label="Logout"
                            onClick={() => {
                                logout();
                                navigate('/login', { replace: true });
                            }}
                        >
                            <i className="bi bi-box-arrow-right"></i>
                        </button>
                    </div>
                </header>
                <main className="content" id="page">{children}</main>
            </div>
        </div>
    );
}

//------------------------ Active page host wrapper
// Scroll to the top every time a page is shown
function PageHost({ view }: { view: View }) {
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const Page = view.route.page;
    return <Page params={view.params} />;
}

//------------------------ Route guard and view resolver
function AppRoutes() {
    const location = useLocation();
    const navigate = useNavigate();
    const [view, setView] = useState<View | null>(null);
    const [failed, setFailed] = useState(false);

    //------------------------ Verify session, route access, and rights
    // Same checks as the old show(): session, route, login and rights
    useEffect(() => {
        let cancelled = false;

        void (async () => {
            const path = location.pathname.replace(/\/+$/, '') || '/';
            let user = currentUser();

            // Verify session when logged in
            if (user) {
                try {
                    user = await refreshUser();
                } catch {
                    if (!cancelled) {
                        setFailed(true);
                    }
                    return;
                }
                if (cancelled) {
                    return;
                }
            }

            // Determine default home page
            let homePath = '/login';
            if (user) {
                homePath = homeFor(user);
            }
            if (path === '/') {
                return navigate(homePath, { replace: true });
            }

            // Find route matching the current path
            const match = matchRoutes(ROUTES, path)?.[0];
            const route = match?.route;
            const params = route
                ? route.path.split('/').filter((part) => part.startsWith(':')).map((part) => match?.params[part.slice(1)] ?? '')
                : [];

            // If route not found, redirect to home
            if (!route) {
                return navigate(homePath, { replace: true });
            }

            // Redirect to login if unauthenticated on private route
            if (!route.public && !user) {
                return navigate('/login', { replace: true });
            }

            // Redirect to home if logged in user visits login page
            if (route.public && user) {
                return navigate(homePath, { replace: true });
            }

            // The user must have the right on the screen (rights come from the database)
            if (route.screen && user && !user.access?.[route.screen]?.[route.requiredAction ?? 'view']) {
                return navigate(homePath, { replace: true });
            }

            setFailed(false);
            setView({ key: location.key, path, route, params, user });
        })();

        return () => {
            cancelled = true;
        };
    }, [location, navigate]);

    if (failed) {
        return <div className="alert alert-danger m-4">Unable to load your account. Check the server connection and reload.</div>;
    }

    if (!view) {
        return null;
    }

    // Public pages have no app shell
    if (view.route.public || !view.user) {
        return <PageHost key={view.key} view={view} />;
    }

    return (
        <Shell user={view.user} path={view.path}>
            <PageHost key={view.key} view={view} />
        </Shell>
    );
}

//------------------------ Root application component
export default function App() {
    return (
        <BrowserRouter>
            <AppRoutes />
        </BrowserRouter>
    );
}
