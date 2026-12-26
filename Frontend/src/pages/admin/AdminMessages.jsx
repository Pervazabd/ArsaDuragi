import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Mail, MailOpen, Phone, Trash2 } from "lucide-react";
import { apiRequest } from "../../services/api";
import { useAdminI18n } from "../../i18n/useAdminI18n.js";

const PAGE_SIZE = 20;

export default function AdminMessages() {
    const { L } = useAdminI18n();
    const [unreadOnly, setUnreadOnly] = useState(false);
    const [page, setPage] = useState(1);
    const [reloadToken, setReloadToken] = useState(0);
    const [list, setList] = useState({ key: null, items: [], totalPages: 0, totalCount: 0, error: "" });
    const [error, setError] = useState("");
    const [openId, setOpenId] = useState(null);

    const listKey = JSON.stringify([page, unreadOnly, reloadToken]);
    const loading = list.key !== listKey;

    useEffect(() => {
        let active = true;
        const [requestPage, onlyUnread] = JSON.parse(listKey);
        const params = new URLSearchParams({ page: String(requestPage), pageSize: String(PAGE_SIZE) });
        if (onlyUnread) params.set("unreadOnly", "true");

        apiRequest(`/admin/contact-messages?${params}`)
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

    const reload = () => {
        setReloadToken((value) => value + 1);
        window.dispatchEvent(new Event("arsaDuragi:contactMessagesChanged"));
    };

    const act = async (action) => {
        setError("");
        try {
            await action();
            reload();
        } catch (err) {
            setError(err.message);
        }
    };

    const toggleOpen = (message) => {
        const opening = openId !== message.id;
        setOpenId(opening ? message.id : null);
        if (opening && !message.isRead) {
            act(() => apiRequest(`/admin/contact-messages/${message.id}/read?isRead=true`, { method: "PUT" }));
        }
    };

    const markUnread = (message) =>
        act(() => apiRequest(`/admin/contact-messages/${message.id}/read?isRead=false`, { method: "PUT" }));

    const remove = (message) => {
        if (!window.confirm(L('"{subject}" mesajı silinsin mi?', { subject: message.subject }))) return;
        act(() => apiRequest(`/admin/contact-messages/${message.id}`, { method: "DELETE" }));
    };

    return (
        <div className="mx-auto max-w-[1100px]">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9a794f]">{L("Yönetim")}</p>
                    <h1 className="mt-2 text-3xl font-bold">{L("Mesajlar")}</h1>
                    <p className="mt-1 text-sm text-slate-500">{L("İletişim formundan gelen mesajlar")}</p>
                </div>
                <label className="inline-flex items-center gap-2 rounded-xl border border-[#e2e4dc] bg-white px-4 py-3 text-sm font-semibold">
                    <input type="checkbox" checked={unreadOnly} onChange={(event) => { setUnreadOnly(event.target.checked); setPage(1); }} />
                    {L("Sadece okunmamışlar")}
                </label>
            </div>

            {(error || list.error) && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error || list.error}</div>}

            <div className="overflow-hidden rounded-2xl border border-[#e2e4dc] bg-white">
                {loading && <p className="py-14 text-center text-sm text-slate-500">{L("Yükleniyor...")}</p>}
                {!loading && !list.items.length && <p className="py-14 text-center text-sm text-slate-500">{L("Mesaj yok.")}</p>}
                {!loading && list.items.map((message) => (
                    <article key={message.id} className="border-b border-[#f0f1ec] last:border-b-0">
                        <button type="button" onClick={() => toggleOpen(message)} className="flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-[#fafbf8]">
                            <span className={`mt-1 grid size-8 shrink-0 place-items-center rounded-full ${message.isRead ? "bg-slate-100 text-slate-400" : "bg-amber-100 text-amber-700"}`}>
                                {message.isRead ? <MailOpen size={15} /> : <Mail size={15} />}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-baseline justify-between gap-2">
                                    <span className={`truncate ${message.isRead ? "font-medium" : "font-bold"}`}>{message.subject}</span>
                                    <span className="text-xs text-slate-500">{new Date(message.createdAt).toLocaleString("tr-TR")}</span>
                                </span>
                                <span className="mt-0.5 block truncate text-sm text-slate-500">{message.name} · {message.email}</span>
                            </span>
                        </button>
                        {openId === message.id && (
                            <div className="px-5 pb-5 pl-16">
                                <p className="whitespace-pre-line rounded-xl bg-[#fafbf8] p-4 text-sm leading-6 text-slate-700">{message.message}</p>
                                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                                    <a href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 font-semibold hover:bg-slate-50"><Mail size={15} /> {L("Yanıtla")}</a>
                                    <a href={`tel:${message.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 font-semibold hover:bg-slate-50"><Phone size={15} /> {message.phone}</a>
                                    <button type="button" onClick={() => markUnread(message)} className="rounded-lg border border-slate-200 px-3 py-2 font-semibold hover:bg-slate-50">{L("Okunmadı yap")}</button>
                                    <button type="button" onClick={() => remove(message)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 font-semibold text-red-700 hover:bg-red-50"><Trash2 size={15} /> {L("Sil")}</button>
                                </div>
                            </div>
                        )}
                    </article>
                ))}
                {list.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-[#eceee7] px-5 py-3 text-sm">
                        <span className="text-slate-500">{L("Toplam {count} mesaj", { count: list.totalCount })}</span>
                        <div className="flex items-center gap-2">
                            <button type="button" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)} className="grid size-9 place-items-center rounded-lg border border-[#e2e4dc] disabled:opacity-40" aria-label={L("Önceki sayfa")}><ChevronLeft size={16} /></button>
                            <span>{L("Sayfa {page} / {total}", { page, total: list.totalPages })}</span>
                            <button type="button" disabled={page >= list.totalPages || loading} onClick={() => setPage(page + 1)} className="grid size-9 place-items-center rounded-lg border border-[#e2e4dc] disabled:opacity-40" aria-label={L("Sonraki sayfa")}><ChevronRight size={16} /></button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
