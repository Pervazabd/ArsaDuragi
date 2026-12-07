import { useEffect, useState } from "react";
import { Search, Lock, Unlock, ShieldCheck, UserRound, RefreshCw, Pencil, ChevronLeft, ChevronRight } from "lucide-react";
import { apiRequest } from "../../services/api";

const PAGE_SIZE = 25;

export default function AdminUsers() {
    const [search, setSearch] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [page, setPage] = useState(1);
    const [reloadToken, setReloadToken] = useState(0);
    const [list, setList] = useState({ key: null, items: [], totalPages: 0, totalCount: 0, error: "" });
    const [error, setError] = useState("");
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);

    const listKey = JSON.stringify([page, appliedSearch, reloadToken]);
    const loading = list.key !== listKey;
    const users = list.items;

    useEffect(() => {
        let active = true;
        const [requestPage, searchText] = JSON.parse(listKey);
        const params = new URLSearchParams({ page: String(requestPage), pageSize: String(PAGE_SIZE) });
        if (searchText) params.set("search", searchText);

        apiRequest(`/admin/users?${params}`)
            .then((data) => {
                if (active) setList({ key: listKey, items: data?.items ?? [], totalPages: data?.totalPages ?? 0, totalCount: data?.totalCount ?? 0, error: "" });
            })
            .catch((err) => {
                if (active) setList({ key: listKey, items: [], totalPages: 0, totalCount: 0, error: err.message });
            });
        return () => {
            active = false;
        };
    }, [listKey]);

    const load = () => setReloadToken((value) => value + 1);

    const applySearch = () => {
        setAppliedSearch(search.trim());
        setPage(1);
        load();
    };

    const setLocked = async (user, lock) => {
        if (lock && !window.confirm(`${user.fullName || user.email} adlı kullanıcıyı engellemek istiyor musunuz?`)) return;
        try {
            await apiRequest(`/admin/users/${encodeURIComponent(user.id)}/${lock ? "lock" : "unlock"}`, { method: "PUT" });
            load();
        } catch (err) {
            setError(err.message);
        }
    };

    const openEditor = (user) => {
        setEditing({
            id: user.id,
            fullName: user.fullName || "",
            email: user.email || "",
            phoneNumber: user.phoneNumber || "",
            role: user.roles?.includes("Admin") ? "Admin" : "User",
        });
    };

    const saveUser = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        try {
            await apiRequest(`/admin/users/${encodeURIComponent(editing.id)}`, {
                method: "PUT",
                body: {
                    fullName: editing.fullName,
                    email: editing.email,
                    phoneNumber: editing.phoneNumber || null,
                    role: editing.role,
                },
            });
            setEditing(null);
            load();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="mx-auto max-w-[1400px]">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9a794f]">Yönetim</p>
                    <h1 className="mt-2 text-3xl font-bold">Kullanıcılar</h1>
                </div>
                <button type="button" onClick={load} className="inline-flex items-center gap-2 rounded-xl border border-[#dde0d5] bg-white px-4 py-3 text-sm font-semibold">
                    <RefreshCw size={16} /> Yenile
                </button>
            </div>

            {(error || list.error) && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error || list.error}</div>}

            <div className="mb-5 flex rounded-2xl border border-[#e2e4dc] bg-white p-3">
                <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#e7e8e1] px-3">
                    <Search size={17} className="text-[#9a794f]" />
                    <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === "Enter" && applySearch()} placeholder="Ad, e-posta veya telefon ile ara..." className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
                </label>
                <button type="button" onClick={applySearch} className="ml-3 h-11 rounded-xl bg-[#252920] px-4 text-sm font-semibold text-white">Ara</button>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#e2e4dc] bg-white">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-sm">
                        <thead className="border-b border-[#eceee7] bg-[#fafbf8] text-xs uppercase tracking-wide text-[#7b8074]">
                            <tr><th className="px-5 py-4">Kullanıcı</th><th className="px-5 py-4">İletişim</th><th className="px-5 py-4">Rol</th><th className="px-5 py-4">Durum</th><th className="px-5 py-4 text-right">İşlem</th></tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0f1ec]">
                            {users.map((user) => (
                                <tr key={user.id} className="hover:bg-[#fafbf8]">
                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-3">
                                            <span className="grid size-10 place-items-center rounded-xl bg-[#eee8dc] text-[#806844]"><UserRound size={18} /></span>
                                            <div><p className="font-semibold">{user.fullName || "Adı Yok"}</p><p className="mt-0.5 text-xs text-slate-500">ID: {user.id.slice(0, 8)}...</p></div>
                                        </div>
                                    </td>
                                    <td className="px-5 py-4"><p>{user.email}</p><p className="mt-1 text-xs text-slate-500">{user.phoneNumber || "Telefon yok"}</p></td>
                                    <td className="px-5 py-4">
                                        <div className="flex flex-wrap gap-1">{user.roles?.map((role) => <span key={role} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs"><ShieldCheck size={12} /> {role}</span>)}</div>
                                    </td>
                                    <td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${user.isLockedOut ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}>{user.isLockedOut ? "Engellenmiş" : "Aktif"}</span></td>
                                    <td className="px-5 py-4 text-right">
                                        <div className="flex justify-end gap-2">
                                            <button type="button" onClick={() => openEditor(user)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Pencil size={15} /> Düzenle</button>
                                            {user.isLockedOut ? (
                                                <button type="button" onClick={() => setLocked(user, false)} className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"><Unlock size={15} /> Engel Kaldır</button>
                                            ) : (
                                                <button type="button" onClick={() => setLocked(user, true)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"><Lock size={15} /> Engelle</button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {loading && <p className="py-14 text-center text-sm text-slate-500">Yükleniyor...</p>}
                    {!loading && !users.length && <p className="py-14 text-center text-sm text-slate-500">Kullanıcı bulunamadı.</p>}
                    {list.totalPages > 1 && (
                        <div className="flex items-center justify-between border-t border-[#eceee7] px-5 py-3 text-sm">
                            <span className="text-slate-500">Toplam {list.totalCount} kullanıcı</span>
                            <div className="flex items-center gap-2">
                                <button type="button" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)} className="grid size-9 place-items-center rounded-lg border border-[#e2e4dc] disabled:opacity-40" aria-label="Önceki sayfa"><ChevronLeft size={16} /></button>
                                <span>Sayfa {page} / {list.totalPages}</span>
                                <button type="button" disabled={page >= list.totalPages || loading} onClick={() => setPage(page + 1)} className="grid size-9 place-items-center rounded-lg border border-[#e2e4dc] disabled:opacity-40" aria-label="Sonraki sayfa"><ChevronRight size={16} /></button>
                            </div>
                        </div>
                    )}
                </div>

                {editing && (
                    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="dialog" aria-modal="true">
                        <form onSubmit={saveUser} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                            <h2 className="text-xl font-bold">Kullanıcıyı Düzenle</h2>
                            <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                <label className="text-sm font-semibold sm:col-span-2">Ad Soyad
                                    <input required value={editing.fullName} onChange={(event) => setEditing({ ...editing, fullName: event.target.value })} className="mt-2 h-11 w-full rounded-xl border border-[#dde0d5] px-3 font-normal outline-none" />
                                </label>
                                <label className="text-sm font-semibold sm:col-span-2">E-posta
                                    <input required type="email" value={editing.email} onChange={(event) => setEditing({ ...editing, email: event.target.value })} className="mt-2 h-11 w-full rounded-xl border border-[#dde0d5] px-3 font-normal outline-none" />
                                </label>
                                <label className="text-sm font-semibold">Telefon
                                    <input value={editing.phoneNumber} onChange={(event) => setEditing({ ...editing, phoneNumber: event.target.value })} className="mt-2 h-11 w-full rounded-xl border border-[#dde0d5] px-3 font-normal outline-none" />
                                </label>
                                <label className="text-sm font-semibold">Rol
                                    <select value={editing.role} onChange={(event) => setEditing({ ...editing, role: event.target.value })} className="mt-2 h-11 w-full rounded-xl border border-[#dde0d5] px-3 font-normal outline-none">
                                        <option value="User">User</option>
                                        <option value="Admin">Admin</option>
                                    </select>
                                </label>
                            </div>
                            <div className="mt-6 flex justify-end gap-3">
                                <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold">İptal</button>
                                <button type="submit" disabled={saving} className="rounded-xl bg-[#252920] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Kaydediliyor..." : "Kaydet"}</button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </div>
    );
}
