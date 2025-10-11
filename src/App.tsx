import {useEffect, useMemo, useState} from 'react'
import './App.css'
import {type Address, makeClient, type Role, type UserInfo} from './api'

function App() {
    const [userId, setUserId] = useState('demo')
    const [userName, setUserName] = useState('Demo User')
    const [role, setRole] = useState<Role>('USER')
    const client = useMemo(() => makeClient(userId, role, userName), [userId, role, userName])
    const [me, setMe] = useState<UserInfo | null>(null)
    const [users, setUsers] = useState<UserInfo[]>([])
    const [selectedUserId, setSelectedUserId] = useState<string>('')
    const [addresses, setAddresses] = useState<Address[]>([])
    const [newAddress, setNewAddress] = useState<Address>({label: '', addressLine: '', city: '', country: 'USA'})

    useEffect(() => {
        client.me().then(setMe).catch(() => setMe(null))
    }, [client])
    useEffect(() => {
        if (role === 'ADMIN') client.listUsers().then(setUsers).catch(() => setUsers([]))
    }, [client, role])
    useEffect(() => {
        refreshAddresses()
    }, [client, role, selectedUserId])

    async function refreshAddresses() {
        const uid = role === 'ADMIN' && selectedUserId ? selectedUserId : undefined
        try {
            setAddresses(await client.listAddresses(uid))
        } catch (e) {
            setAddresses([])
        }
    }

    async function addAddress() {
        const uid = role === 'ADMIN' && selectedUserId ? selectedUserId : undefined
        const created = await client.createAddress(newAddress, uid)
        setNewAddress({label: '', addressLine: '', city: '', country: 'USA'})
        setAddresses([created, ...addresses])
    }

    async function deleteAddress(id: string) {
        await client.deleteAddress(id)
        setAddresses(addresses.filter(a => a.id !== id))
    }

    return (
        <div style={{padding: 16, maxWidth: 900, margin: '0 auto'}}>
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
                    <input placeholder="Label" value={newAddress.label}
                           onChange={e => setNewAddress({...newAddress, label: e.target.value})}/>
                    <input placeholder="Address" value={newAddress.addressLine}
                           onChange={e => setNewAddress({...newAddress, addressLine: e.target.value})}/>
                    <input placeholder="City" value={newAddress.city}
                           onChange={e => setNewAddress({...newAddress, city: e.target.value})}/>
                    <input placeholder="Country" value={newAddress.country}
                           onChange={e => setNewAddress({...newAddress, country: e.target.value})}/>
                    <button onClick={addAddress}>Add Address</button>
                </div>

                <ul>
                    {addresses.map(a => (
                        <li key={a.id} style={{display: 'flex', alignItems: 'center', gap: 8}}>
                            <div style={{flex: 1}}>
                                <b>{a.label}</b> – {a.addressLine}, {a.city}{a.state ? `, ${a.state}` : ''} {a.postalCode ? a.postalCode : ''} {a.country}
                            </div>
                            <button onClick={() => deleteAddress(a.id!)}>Delete</button>
                            <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${a.addressLine}, ${a.city} ${a.country}`)}`}
                               target="_blank">Open in Google Maps</a>
                        </li>
                    ))}
                </ul>
            </section>

            <section style={{border: '1px solid #ddd', padding: 12, borderRadius: 8}}>
                <h2>Planned Route (Placeholder)</h2>
                <p>Select multiple addresses and compute route will be implemented in next phases. For now, you can open
                    each address in Google Maps.</p>
            </section>
        </div>
    )
}

export default App
