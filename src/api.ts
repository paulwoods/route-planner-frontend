export type Role = 'USER' | 'ADMIN';

export interface Address {
    id?: string;
    userId?: string;
    label: string;
    addressLine: string;
    city: string;
    state?: string;
    postalCode?: string;
    country: string;
}

export interface RouteConfig {
    id?: string;
    userId?: string;
    name: string;
    stopAddressIds: string[];
    createdAt?: string;
}

export interface UserInfo {
    userId: string;
    displayName: string;
    role: Role;
}

const BASE = 'http://localhost:8080';

export function makeClient(userId: string, role: Role, userName?: string) {
    const headers: HeadersInit = {
        'Content-Type': 'application/json',
        'X-User-Id': userId,
        'X-Role': role,
        'X-User-Name': userName || userId,
    };
    return {
        async me(): Promise<UserInfo> {
            const res = await fetch(`${BASE}/api/me`, {headers});
            if (!res.ok) throw new Error(await res.text());
            return res.json();
        },
        async listUsers() {
            const res = await fetch(`${BASE}/api/users`, {headers});
            if (!res.ok) throw new Error(await res.text());
            return res.json();
        },
        async listAddresses(userIdOverride?: string): Promise<Address[]> {
            const url = new URL(`${BASE}/api/addresses`);
            if (userIdOverride) url.searchParams.set('userId', userIdOverride);
            const res = await fetch(url, {headers});
            if (!res.ok) throw new Error(await res.text());
            return res.json();
        },
        async createAddress(a: Address, userIdOverride?: string): Promise<Address> {
            const url = new URL(`${BASE}/api/addresses`);
            if (userIdOverride) url.searchParams.set('userId', userIdOverride);
            const res = await fetch(url, {method: 'POST', headers, body: JSON.stringify(a)});
            if (!res.ok) throw new Error(await res.text());
            return res.json();
        },
        async updateAddress(id: string, a: Address): Promise<Address> {
            const res = await fetch(`${BASE}/api/addresses/${id}`, {method: 'PUT', headers, body: JSON.stringify(a)});
            if (!res.ok) throw new Error(await res.text());
            return res.json();
        },
        async deleteAddress(id: string): Promise<void> {
            const res = await fetch(`${BASE}/api/addresses/${id}`, {method: 'DELETE', headers});
            if (!res.ok) throw new Error(await res.text());
        },
        async listRoutes(userIdOverride?: string): Promise<RouteConfig[]> {
            const url = new URL(`${BASE}/api/routes`);
            if (userIdOverride) url.searchParams.set('userId', userIdOverride);
            const res = await fetch(url, {headers});
            if (!res.ok) throw new Error(await res.text());
            return res.json();
        },
        async createRoute(r: RouteConfig, userIdOverride?: string): Promise<RouteConfig> {
            const url = new URL(`${BASE}/api/routes`);
            if (userIdOverride) url.searchParams.set('userId', userIdOverride);
            const res = await fetch(url, {method: 'POST', headers, body: JSON.stringify(r)});
            if (!res.ok) throw new Error(await res.text());
            return res.json();
        },
        async deleteRoute(id: string): Promise<void> {
            const res = await fetch(`${BASE}/api/routes/${id}`, {method: 'DELETE', headers});
            if (!res.ok) throw new Error(await res.text());
        },
    };
}
