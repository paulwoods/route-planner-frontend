import {useEffect, useMemo, useState} from 'react'
import './App.css'
import {type Address, makeClient, type Role, type RouteConfig, type UserInfo} from './api'

function App() {
    const [userId, setUserId] = useState('demo')
    const [userName, setUserName] = useState('Demo User')
    const [role, setRole] = useState<Role>('USER')
    const client = useMemo(() => makeClient(userId, role, userName), [userId, role, userName])
    const [me, setMe] = useState<UserInfo | null>(null)
    const [users, setUsers] = useState<UserInfo[]>([])
    const [selectedUserId, setSelectedUserId] = useState<string>('')
    const [addresses, setAddresses] = useState<Address[]>([])
    const [newAddress, setNewAddress] = useState<Address>({
        addressLine: '',
        city: '',
        state: '',
        postalCode: ''
    })
    const [addressError, setAddressError] = useState<string>('')

    const [addressFilter, setAddressFilter] = useState('')
    const [selectedAddressIds, setSelectedAddressIds] = useState<string[]>([])

    const [routes, setRoutes] = useState<RouteConfig[]>([])
    const [routeName, setRouteName] = useState('My Route')

    useEffect(() => {
        client.me().then(setMe).catch(() => setMe(null))
    }, [client])
    useEffect(() => {
        if (role === 'ADMIN') client.listUsers().then(setUsers).catch(() => setUsers([]))
    }, [client, role])
    useEffect(() => {
        refreshAddresses()
        refreshRoutes()
        setSelectedAddressIds([])
    }, [client, role, selectedUserId])

    async function refreshAddresses() {
        const uid = role === 'ADMIN' && selectedUserId ? selectedUserId : undefined
        try {
            setAddresses(await client.listAddresses(uid))
        } catch (e) {
            setAddresses([])
        }
    }

    async function refreshRoutes() {
        const uid = role === 'ADMIN' && selectedUserId ? selectedUserId : undefined
        try {
            setRoutes(await client.listRoutes(uid))
        } catch (e) {
            setRoutes([])
        }
    }

    async function addAddress() {
        const uid = role === 'ADMIN' && selectedUserId ? selectedUserId : undefined
        try {
            const created = await client.createAddress(newAddress, uid)
            setNewAddress({addressLine: '', city: '', state: '', postalCode: ''})
            setAddresses([created, ...addresses])
            setAddressError('')
        } catch (e: any) {
            const message = e && e.message ? e.message : String(e)
            setAddressError(message)
        }
    }

    async function deleteAddress(id: string) {
        await client.deleteAddress(id)
        setAddresses(addresses.filter(a => a.id !== id))
        setSelectedAddressIds(selectedAddressIds.filter(x => x !== id))
    }

    function toggleSelectAddress(id: string) {
        setSelectedAddressIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
    }

    function formatLocation(a: Address): string {
        const cityState = a.state ? `${a.city}, ${a.state}` : a.city
        return `${a.addressLine}, ${cityState}${a.postalCode ? ` ${a.postalCode}` : ''}`
    }

    function buildGoogleMapsUrl(): string | null {
        const selected = addresses.filter(a => selectedAddressIds.includes(a.id!))
        if (selected.length < 2) return null
        const origin = formatLocation(selected[0])
        const destination = formatLocation(selected[selected.length - 1])
        const waypoints = selected.slice(1, -1).map(formatLocation)
        const url = new URL('https://www.google.com/maps/dir/')
        url.searchParams.set('api', '1')
        url.searchParams.set('origin', origin)
        url.searchParams.set('destination', destination)
        if (waypoints.length > 0) url.searchParams.set('waypoints', waypoints.map(encodeURIComponent).join('|'))
        return url.toString()
    }

    async function saveRoute() {
        const uid = role === 'ADMIN' && selectedUserId ? selectedUserId : undefined
        if (selectedAddressIds.length < 2) return alert('Select at least two addresses')
        const created = await client.createRoute({name: routeName, stopAddressIds: selectedAddressIds}, uid)
        setRoutes([created, ...routes])
    }

    async function deleteRoute(id: string) {
        await client.deleteRoute(id)
        setRoutes(routes.filter(r => r.id !== id))
    }

    function loadRoute(r: RouteConfig) {
        setSelectedAddressIds(r.stopAddressIds.filter(id => addresses.some(a => a.id === id)))
        setRouteName(r.name)
    }

    const filteredAddresses = addresses.filter(a => {
        const q = addressFilter.toLowerCase()
        return !q || [a.addressLine, a.city, a.state, a.postalCode].filter(Boolean).some(v => v!.toLowerCase().includes(q))
    })

    const mapsUrl = buildGoogleMapsUrl()

    return (
        <div style={{padding: 16, maxWidth: 1000, margin: '0 auto'}}>
            <h1>Quick Route Mapper (MVP Demo)</h1>

            <section style={{border: '1px solid #ddd', padding: 12, borderRadius: 8, marginBottom: 16}}>
                <h2>Login (Simulated)</h2>
                <div style={{display: 'flex', gap: 12, flexWrap: 'wrap'}}>
                    <label>
                        User ID
                        <input value={userId} onChange={e => setUserId(e.target.value)} style={{marginLeft: 8}}/>
                    </label>
                    <label>
                        Display Name
                        <input value={userName} onChange={e => setUserName(e.target.value)} style={{marginLeft: 8}}/>
                    </label>
                    <label>
                        Role
                        <select value={role} onChange={e => setRole(e.target.value as Role)} style={{marginLeft: 8}}>
                            <option value="USER">USER</option>
                            <option value="ADMIN">ADMIN</option>
                        </select>
                    </label>
                </div>
                <div style={{marginTop: 8, color: '#555'}}>
                    Current session: {me ? `${me.displayName} (${me.userId}) [${me.role}]` : 'not connected'}
                </div>
            </section>

            <section style={{border: '1px solid #ddd', padding: 12, borderRadius: 8, marginBottom: 16}}>
                <h2>Addresses {role === 'ADMIN' ? '(Admin can select user)' : ''}</h2>
                {role === 'ADMIN' && (
                    <div style={{marginBottom: 8}}>
                        <label>
                            Acting on behalf of user:
                            <select value={selectedUserId} onChange={e => setSelectedUserId(e.target.value)}
                                    style={{marginLeft: 8}}>
                                <option value="">(self)</option>
                                {users.map(u => (
                                    <option key={u.userId} value={u.userId}>{u.displayName} ({u.userId})</option>
                                ))}
                            </select>
                        </label>
                    </div>
                )}

                <div style={{display: 'grid', gap: 8, gridTemplateColumns: '1fr 1fr 1fr 1fr 140px'}}>
                    <input placeholder="Address" value={newAddress.addressLine}
                           onChange={e => setNewAddress({...newAddress, addressLine: e.target.value})}/>
                    <input placeholder="City" value={newAddress.city}
                           onChange={e => setNewAddress({...newAddress, city: e.target.value})}/>
                    <input placeholder="State" value={newAddress.state || ''}
                           onChange={e => setNewAddress({...newAddress, state: e.target.value})}/>
                    <input placeholder="Zip/Postal Code" value={newAddress.postalCode || ''}
                           onChange={e => setNewAddress({...newAddress, postalCode: e.target.value})}/>
                    <button onClick={addAddress}>Add Address</button>
                </div>

                {addressError && (
                    <div
                        style={{color: 'white', backgroundColor: '#d32f2f', padding: 8, borderRadius: 4, marginTop: 8}}>
                        {addressError}
                    </div>
                )}

                <div style={{marginTop: 8}}>
                    <input placeholder="Search/filter addresses" value={addressFilter}
                           onChange={e => setAddressFilter(e.target.value)} style={{width: '100%'}}/>
                </div>

                <ul>
                    {filteredAddresses.map(a => (
                        <li key={a.id} style={{display: 'flex', alignItems: 'center', gap: 8}}>
                            <input type="checkbox" checked={selectedAddressIds.includes(a.id!)}
                                   onChange={() => toggleSelectAddress(a.id!)}/>
                            <div style={{flex: 1}}>
                                {a.addressLine}, {a.city}{a.state ? `, ${a.state}` : ''}{a.postalCode ? ` ${a.postalCode}` : ''}
                            </div>
                            <button onClick={() => deleteAddress(a.id!)}>Delete</button>
                            <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(formatLocation(a))}`}
                               target="_blank">Open in Google Maps</a>
                        </li>
                    ))}
                </ul>
            </section>

            <section style={{border: '1px solid #ddd', padding: 12, borderRadius: 8, marginBottom: 16}}>
                <h2>Route Planning</h2>
                <div style={{display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap'}}>
                    <label>
                        Route name
                        <input value={routeName} onChange={e => setRouteName(e.target.value)} style={{marginLeft: 8}}/>
                    </label>
                    <button onClick={saveRoute} disabled={selectedAddressIds.length < 2}>Save Route</button>
                    {mapsUrl && <a href={mapsUrl} target="_blank">Open Multi-stop in Google Maps</a>}
                </div>
                <p style={{marginTop: 8, color: '#555'}}>Tip: select at least two addresses. The first selected is
                    origin, last selected is destination; others are waypoints.</p>
            </section>

            <section style={{border: '1px solid #ddd', padding: 12, borderRadius: 8}}>
                <h2>Saved Routes</h2>
                {routes.length === 0 && <div>No routes saved yet.</div>}
                <ul>
                    {routes.map(r => (
                        <li key={r.id} style={{display: 'flex', alignItems: 'center', gap: 8}}>
                            <div style={{flex: 1}}>
                                <b>{r.name}</b> ({r.stopAddressIds.length} stops)
                            </div>
                            <button onClick={() => loadRoute(r)}>Load</button>
                            <button onClick={() => deleteRoute(r.id!)}>Delete</button>
                        </li>
                    ))}
                </ul>
            </section>

            {role === 'ADMIN' && (
                <section style={{border: '1px solid #ddd', padding: 12, borderRadius: 8, marginTop: 16}}>
                    <h2>Admin Overview</h2>
                    <div style={{display: 'flex', gap: 24}}>
                        <div><b>Total users:</b> {users.length}</div>
                        <div><b>Addresses (current scope):</b> {addresses.length}</div>
                        <div><b>Routes (current scope):</b> {routes.length}</div>
                    </div>
                </section>
            )}
        </div>
    )
}

export default App
