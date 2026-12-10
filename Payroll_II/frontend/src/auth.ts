// Base API endpoint URL (defaults to /api so Vite proxy works for local & network/public URLs)
const BASE: string = import.meta.env.VITE_API_URL || '/api';
export const TOKEN_KEY = 'payroll_token';
export const USER_KEY = 'payroll_user';

//------------------------ Authenticated API request helper
// Core HTTP request wrapper with automatic Authorization header
export async function request<T>(path: string, init: RequestInit = {}, auth = true): Promise<T> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };

    if (auth) {
        const token = localStorage.getItem(TOKEN_KEY);
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }
    }

    let res: Response;
    try {
        res = await fetch(BASE + path, { ...init, headers, cache: 'no-store' });
    } catch {
        throw new Error('Cannot reach the server. Is the backend running?');
    }

    // Token missing or expired: redirect back to login
    if (res.status === 401 && auth) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        window.location.href = '/login';
        throw new Error('Session expired. Please sign in again.');
    }

    const data = (await res.json().catch(() => null)) as { message?: string | string[] } | null;

    if (!res.ok) {
        const m = data?.message;
        if (Array.isArray(m)) {
            throw new Error(m.join(', '));
        }
        throw new Error(m || 'Something went wrong');
    }

    return data as T;
}


//------------------------ Auth and permission types
export type Rights = { view: boolean; add: boolean; amend: boolean; delete: boolean };

export type Screen = string;

export type Access = { admin: boolean } & Record<Screen, Rights>;

export interface AuthUser {
    access?: Access;
    id: number;
    username: string;
    name: string;
    role: string;
}



//------------------------ Read current user from storage
// Get current logged-in user from localStorage
export function currentUser(): AuthUser | null {
    try {
        if (!localStorage.getItem(TOKEN_KEY)) {
            return null;
        }
        return JSON.parse(localStorage.getItem(USER_KEY) || 'null') as AuthUser | null;
    } catch {
        return null;
    }
}

//------------------------ User login request and session persistence
// Authenticate user and persist credentials
export async function login(username: string, password: string): Promise<AuthUser> {
    const res = await request<{ token: string; user: AuthUser }>('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }, false);
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    return res.user;
}

//------------------------ Clear stored session credentials
// Log out user and clear stored token and profile
export function logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}

//------------------------ Refresh signed-in user profile and rights
// Refresh current user permissions from backend /auth/me
export async function refreshUser(): Promise<AuthUser> {
    const result = await request<AuthUser>('/auth/me');
    const user = { ...currentUser(), ...result };
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return user;
}

//------------------------ Employee screen permission helper
// Check employee permission flags (view, add, amend, delete)
export function canEmployee(action: 'view' | 'add' | 'amend' | 'delete'): boolean {
    return can('employees', action);
}

//------------------------ Screen action permission check
// Check the user's right (view, add, amend, delete) on a screen
export function can(screen: Screen, action: keyof Rights = 'view'): boolean {
    return currentUser()?.access?.[screen]?.[action] === true;
}

//------------------------ Resolve default landing route for user
// First page the user is allowed to open after sign-in
export function homeFor(user: AuthUser | null): string {
    if (!user) {
        return '/login';
    }
    // if(user.access?.rights?.view){
    //     return '/blank'
    // }
    if (user.access?.dashboard?.view) {
        return '/dashboard';
    }
    if (user.access?.employees?.view) {
        return '/employees';
    }
    if (user.access?.a_inqempatt?.view) {
        return '/a_inqempatt';
    }
    if (user.access?.a_holm?.view) {
        return '/a_holm';
    }
    if (user.access?.depm?.view) {
        return '/departments';
    }
    if (user.access?.noptrn?.view) {
        return '/noptrn';
    }
    if (user.access?.p_noptrn?.view) {
        return '/p_noptrn';
    }
    if (user.access?.p_disppayslp_alllangempall?.view) {
        return '/p_disppayslpAllLangEmpAll';
    }
    if (user.access?.p_disppayslp?.view) {
        return '/p_disppayslp';
    }
    if (user.access?.disppays?.view) {
        return '/disppays';
    }
    if (user.access?.p_sysm?.view) {
        return '/p_sysm';
    }
    if (user.access?.sysenter?.view) {
        return '/sysenter';
    }
    if (user.access?.p_sysenterall?.view) {
        return '/p_sysenterall';
    }
    if (user.access?.a_sysm?.view) {
        return '/a_sysm';
    }
    if (user.access?.p_lonm?.view) {
        return '/p_lonm';
    }
    if (user.access?.p_lonm_all?.view) {
        return '/p_lonm_all';
    }
    if (user.access?.p_ptrenterall?.view) {
        return '/p_ptrenterall';
    }
    if (user.access?.p_ptrenter?.view) {
        return '/p_ptrenter';
    }
    if (user.access?.a_correctatt?.view) {
        return '/a_correctatt';
    }
    if (user.access?.hstnew_payslip?.view) {
        return '/hstnew_payslip';
    }
    if (user.access?.p_payrolsht?.view) {
        return '/p_payrolsht';
    }
    if (user.access?.new_payslip?.view) {
        return '/new_payslip';
    }
    if (user.access?.p_payslipnew?.view) {
        return '/p_payslipnew';
    }
    if (user.access?.p_lonenter?.view) {
        return '/p_lonenter';
    }
    if (user.access?.p_ptrenter1?.view) {
        return '/p_ptrenter1';
    }
    if (user.access?.p_trfenter?.view) {
        return '/p_trfenter';
    }
    if (user.access?.p_trnenter?.view) {
        return '/p_trnenter';
    }
    if (user.access?.p_pclcmn?.view) {
        return '/p_pclcmn';
    }
    if (user.access?.p_menenter?.view) {
        return '/p_menenter';
    }
    if (user.access?.p_incworkday?.view) {
        return '/p_incworkday';
    }
    if (user.access?.a_uploadatts?.view) {
        return '/a_uploadatts';
    }
    if (user.access?.a_transfernop?.view) {
        return '/a_transfernop';
    }
    if (user.access?.a_att_inq?.view) {
        return '/a_att_inq';
    }
    if (user.access?.a_dlym?.view) {
        return '/a_dlym';
    }
    if (user.access?.a_niginq?.view) {
        return '/a_niginq';
    }
    if (user.access?.a_transfnigatt?.view) {
        return '/a_transfnigatt';
    }
    if (user.access?.a_transferotpay?.view) {
        return '/a_transferotpay';
    }
    if (user.access?.updtrn_excel?.view) {
        return '/updtrn_excel';
    }
    if (user.access?.users?.view) {
        return '/program/users';
    }
    if (user.access?.programs?.view) {
        return '/program/programs';
    }
    if (user.access?.rights?.view) {
        return '/usrenter';
    }
    if (user.access?.blank?.view) {
        return '/blank';
    }

    return '/account';
}
