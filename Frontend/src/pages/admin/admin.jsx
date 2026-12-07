import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, Clock3, CheckCircle2, Users, MapPin, ArrowRight } from "lucide-react";
import { apiRequest } from "../../services/api";
import { useAdminI18n } from "../../i18n/useAdminI18n.js";

export default function AdminHome() {
    const { L } = useAdminI18n();
    const [properties, setProperties] = useState([]);
    const [propertyTotal, setPropertyTotal] = useState(0);
    const [pending, setPending] = useState(0);
    const [active, setActive] = useState(0);
    const [userTotal, setUserTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        // Counts come from the server's totalCount (pageSize=1), so they stay right with any number of listings.
        Promise.all([
            apiRequest("/admin/properties?pageSize=7"),
            apiRequest("/admin/properties?status=Pending&pageSize=1"),
            apiRequest("/admin/properties?status=Active&pageSize=1"),
            apiRequest("/admin/users?pageSize=1"),
        ])
            .then(([latest, pendingPage, activePage, userPage]) => {
                setProperties(latest?.items ?? []);
                setPropertyTotal(latest?.totalCount ?? 0);
                setPending(pendingPage?.totalCount ?? 0);
                setActive(activePage?.totalCount ?? 0);
                setUserTotal(userPage?.totalCount ?? 0);
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    const statusLabels = {
        Pending: "Onay Bekliyor",
        Active: "Aktif",
        Rejected: "Reddedildi",
        Sold: L("Satıldı"),
        Archived: L("Arşivde"),
    };
    const stats = [
        { label: L("Toplam İlan"), value: propertyTotal, icon: Building2, color: "bg-[#ebe4d7] text-[#806844]" },
        { label: L("Aktif İlan"), value: active, icon: CheckCircle2, color: "bg-emerald-100 text-emerald-700" },
        { label: L("Onay Bekleyen"), value: pending, icon: Clock3, color: "bg-amber-100 text-amber-700" },
        { label: L("Kullanıcı"), value: userTotal, icon: Users, color: "bg-blue-100 text-blue-700" },
    ];

    return (
        <div className="mx-auto max-w-[1400px]">
            <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9a794f]">{L("Yönetim Paneli")}</p>
                    <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{L("Genel Bakış")}</h1>
                </div>
                <Link to="/admin/elanlar" className="inline-flex items-center gap-2 rounded-xl bg-[#252920] px-4 py-3 text-sm font-semibold text-white">
                    {L("İlanları Görüntüle")} <ArrowRight size={16} />
                </Link>
            </div>

            {loading ? (
                <div className="grid min-h-52 place-items-center rounded-2xl border border-[#e2e4dc] bg-white text-sm text-slate-500">{L("Veriler yükleniyor...")}</div>
            ) : error ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-8 text-sm text-red-700">{error}</div>
            ) : (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {stats.map(({ label, value, icon: Icon, color }) => (
                            <div key={label} className="rounded-2xl border border-[#e2e4dc] bg-white p-5 shadow-sm">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="text-sm text-[#777c71]">{label}</p>
                                        <p className="mt-2 text-3xl font-bold tabular-nums">{value}</p>
                                    </div>
                                    <span className={`grid size-11 place-items-center rounded-xl ${color}`}><Icon size={20} /></span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
                        <section className="overflow-hidden rounded-2xl border border-[#e2e4dc] bg-white">
                            <div className="flex items-center justify-between border-b border-[#eceee7] px-5 py-4">
                                <h2 className="font-semibold">{L("Son İlanlar")}</h2>
                                <Link to="/admin/elanlar" className="text-xs font-semibold text-[#94713f]">{L("Tümünü Gör")}</Link>
                            </div>
                            <div className="divide-y divide-[#f0f1ec]">
                                {properties.slice(0, 7).map((item) => (
                                    <div key={item.id} className="flex items-center justify-between gap-4 px-5 py-4">
                                        <div className="min-w-0">
                                            <p className="truncate font-medium">{item.title}</p>
                                            <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} /> {item.city} / {item.district}</p>
                                        </div>
                                        <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{statusLabels[item.status] ? L(statusLabels[item.status]) : item.status}</span>
                                    </div>
                                ))}
                                {!properties.length && <p className="px-5 py-10 text-center text-sm text-slate-500">{L("İlan bulunmuyor.")}</p>}
                            </div>
                        </section>

                        <section className="rounded-2xl border border-[#e2e4dc] bg-[#252920] p-5 text-white">
                            <h2 className="font-semibold">{L("Hızlı İşlemler")}</h2>
                            <div className="mt-5 space-y-3">
                                <Link to="/admin/elanlar" className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm hover:bg-white/[0.08]">
                                    {L("Yeni İlan Oluştur")} <Building2 size={17} />
                                </Link>
                                <Link to="/admin/istifadeciler" className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm hover:bg-white/[0.08]">
                                    {L("Kullanıcıları Yönet")} <Users size={17} />
                                </Link>
                                <Link to="/admin/yerler" className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm hover:bg-white/[0.08]">
                                    {L("Şehir ve İlçeler")} <MapPin size={17} />
                                </Link>
                            </div>
                        </section>
                    </div>
                </>
            )}
        </div>
    );
}
