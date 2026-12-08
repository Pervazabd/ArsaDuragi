import { useEffect, useState } from "react";
import { Plus, Search, Pencil, Trash2, Star, CheckCircle2, XCircle, X, ImagePlus, ImageOff, BadgeCheck, Archive, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react";
import { apiRequest } from "../../services/api";
import { useAdminI18n } from "../../i18n/useAdminI18n.js";
import { parseCoordinates } from "../../utils/location.js";

const emptyForm = {
    title: "", description: "", address: "", price: "", area: "",
    propertyType: "Land", zoning: "Residential", terrain: "Flat",
    roadAccess: "RoadFrontage", roadDistanceMeters: "", utilities: [],
    cityId: "", districtId: "", coordinates: "",
};

const MAX_IMAGES = 10;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const PAGE_SIZE = 20;

const statuses = { Pending: "Onay Bekliyor", Active: "Aktif", Rejected: "Reddedildi", Sold: "Satıldı", Archived: "Arşivde" };

export default function AdminListings() {
    const { L } = useAdminI18n();
    const [cities, setCities] = useState([]);
    const [districts, setDistricts] = useState([]);
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState({ status: "", search: "" });
    const [page, setPage] = useState(1);
    const [reloadToken, setReloadToken] = useState(0);
    const [list, setList] = useState({ key: null, items: [], totalPages: 0, totalCount: 0, error: "" });
    const [error, setError] = useState("");
    const [modal, setModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [images, setImages] = useState([]);
    const [imageBusy, setImageBusy] = useState(false);
    const [imageError, setImageError] = useState("");
    const [notice, setNotice] = useState("");

    const listKey = JSON.stringify([page, query.status, query.search, reloadToken]);
    const loading = list.key !== listKey;
    const items = list.items;

    useEffect(() => {
        let active = true;
        Promise.all([apiRequest("/cities", { auth: false }), apiRequest("/districts", { auth: false })])
            .then(([cityItems, districtItems]) => {
                if (!active) return;
                setCities(cityItems ?? []);
                setDistricts(districtItems ?? []);
            })
            .catch((err) => active && setError(err.message));
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        let active = true;
        const [requestPage, status, searchText] = JSON.parse(listKey);
        const params = new URLSearchParams({ page: String(requestPage), pageSize: String(PAGE_SIZE) });
        if (searchText) params.set("search", searchText);
        if (status) params.set("status", status);

        apiRequest(`/admin/properties?${params}`)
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
        setQuery((current) => ({ ...current, search: search.trim() }));
        setPage(1);
        load();
    };

    const changeStatusFilter = (value) => {
        setQuery((current) => ({ ...current, status: value }));
        setPage(1);
    };

    /** Runs a row action and shows its error instead of failing silently. */
    const act = async (action) => {
        setError("");
        try {
            await action();
            load();
        } catch (err) {
            setError(err.message);
        }
    };

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setImages([]);
        setImageError("");
        setNotice("");
        setModal(true);
    };

    const closeModal = () => {
        setModal(false);
        // Image changes are saved immediately, so the list must be refreshed (main photo shown in the table).
        if (editing) load();
    };

    const openEdit = async (item) => {
        try {
            const detail = await apiRequest(`/properties/${item.id}`);
            setEditing(item);
            setImages(detail.images ?? []);
            setImageError("");
            setNotice("");
            setForm({
                title: detail.title ?? "", description: detail.description ?? "",
                address: detail.address ?? "", price: detail.price ?? "", area: detail.area ?? "",
                propertyType: detail.typeCode ?? "Land", zoning: detail.zoningCode ?? "Residential",
                terrain: detail.terrainCode ?? "Flat", roadAccess: detail.roadAccessCode ?? "RoadFrontage",
                roadDistanceMeters: detail.roadDistanceMeters ?? "",
                utilities: detail.utilityCodes ?? [], cityId: detail.cityId ?? "",
                districtId: detail.districtId ?? "",
                coordinates: detail.latitude != null && detail.longitude != null
                    ? `${detail.latitude}, ${detail.longitude}`
                    : "",
            });
            setModal(true);
        } catch (err) {
            setError(err.message);
        }
    };

    const save = async (event) => {
        event.preventDefault();
        const point = parseCoordinates(form.coordinates);
        if (point === undefined) {
            setError(L("Koordinatlar anlaşılamadı. Örnek: 40.4093, 49.8671"));
            return;
        }
        setSaving(true);
        setError("");
        try {
            const payload = {
                ...form,
                latitude: point?.latitude ?? null,
                longitude: point?.longitude ?? null,
                price: Number(form.price), area: Number(form.area),
                roadDistanceMeters: form.roadDistanceMeters ? Number(form.roadDistanceMeters) : null,
                cityId: Number(form.cityId), districtId: Number(form.districtId),
            };
            delete payload.coordinates; // form-only text box; the API gets latitude / longitude
            if (editing) {
                await apiRequest(`/properties/${editing.id}`, { method: "PUT", body: payload });
                setModal(false);
                load();
            } else {
                // Keep the modal open on the new listing so photos can be added right away.
                const created = await apiRequest("/properties", { method: "POST", body: payload });
                setEditing(created);
                setImages(created?.images ?? []);
                setNotice(L("İlan oluşturuldu. Şimdi fotoğraf ekleyebilirsiniz."));
                load();
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const remove = (item) => {
        if (!window.confirm(L('"{title}" ilanını silmek istiyor musunuz?', { title: item.title }))) return;
        act(() => apiRequest(`/properties/${item.id}`, { method: "DELETE" }));
    };

    const featured = (item) =>
        act(() => apiRequest(`/admin/properties/${item.id}/featured`, { method: "PUT", body: { isFeatured: !item.featured } }));

    const approve = (item) => act(() => apiRequest(`/admin/properties/${item.id}/approve`, { method: "POST" }));

    const reject = (item) => {
        const reason = window.prompt(L("Ret sebebini yazın:"), item.rejectionReason ?? "");
        if (reason === null) return;
        if (!reason.trim()) {
            setError(L("Ret sebebi boş olamaz."));
            return;
        }
        act(() => apiRequest(`/admin/properties/${item.id}/reject`, { method: "POST", body: { reason: reason.trim() } }));
    };

    /** Sold / Archived, or "Pending" = publish again (an admin's listing becomes Active right away). */
    const changeStatus = (item, status, question) => {
        if (question && !window.confirm(question)) return;
        act(() => apiRequest(`/properties/${item.id}/status`, { method: "PUT", body: { status } }));
    };

    const reloadImages = async (propertyId) => {
        const detail = await apiRequest(`/properties/${propertyId}`);
        setImages(detail?.images ?? []);
    };

    const runImageAction = async (action) => {
        if (!editing) return;
        setImageBusy(true);
        setImageError("");
        try {
            await action(editing.id);
            await reloadImages(editing.id);
        } catch (err) {
            setImageError(err.message);
        } finally {
            setImageBusy(false);
        }
    };

    const uploadImages = (event) => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = "";
        if (!files.length) return;

        if (images.length + files.length > MAX_IMAGES) {
            setImageError(L("Bir ilanda en fazla {max} fotoğraf olabilir (şu an {count}).", { max: MAX_IMAGES, count: images.length }));
            return;
        }
        const invalid = files.find((file) => !IMAGE_TYPES.includes(file.type));
        if (invalid) {
            setImageError(L('"{name}" desteklenmiyor. Sadece JPEG, PNG veya WebP yükleyin.', { name: invalid.name }));
            return;
        }
        const tooLarge = files.find((file) => file.size > MAX_IMAGE_BYTES);
        if (tooLarge) {
            setImageError(L('"{name}" çok büyük. Fotoğraf başına en fazla 5 MB.', { name: tooLarge.name }));
            return;
        }

        runImageAction(async (id) => {
            const data = new FormData();
            files.forEach((file) => data.append("files", file));
            await apiRequest(`/properties/${id}/images`, { method: "POST", body: data });
        });
    };

    const deleteImage = (image) => {
        if (!window.confirm(L("Bu fotoğrafı silmek istiyor musunuz?"))) return;
        runImageAction((id) => apiRequest(`/properties/${id}/images/${image.id}`, { method: "DELETE" }));
    };

    /** Swaps a photo with its neighbour. The cover photo always stays first, so only the others move. */
    const moveImage = (image, step) => {
        const ids = images.map((item) => item.id);
        const from = ids.indexOf(image.id);
        const to = from + step;
        if (from < 0 || to < 0 || to >= ids.length || images[to].isMain) return;
        [ids[from], ids[to]] = [ids[to], ids[from]];
        runImageAction((id) => apiRequest(`/properties/${id}/images/order`, { method: "PUT", body: { imageIds: ids } }));
    };

    const setMainImage = (image) =>
        runImageAction((id) => apiRequest(`/properties/${id}/images/${image.id}/main`, { method: "PUT" }));

    const toggleUtility = (value) => setForm((current) => ({
        ...current,
        utilities: current.utilities.includes(value)
            ? current.utilities.filter((item) => item !== value)
            : [...current.utilities, value],
    }));

    const filteredDistricts = districts.filter((item) => !form.cityId || item.cityId === Number(form.cityId));

    return (
        <div className="mx-auto max-w-[1400px]">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9a794f]">{L("Yönetim")}</p>
                    <h1 className="mt-2 text-3xl font-bold">{L("İlanlar")}</h1>
                </div>
                <button type="button" onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#252920] px-4 py-3 text-sm font-semibold text-white">
                    <Plus size={17} /> {L("Yeni İlan")}
                </button>
            </div>

            {(error || list.error) && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error || list.error}</div>}

            <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#e2e4dc] bg-white p-3 sm:flex-row">
                <label className="flex min-h-11 flex-1 items-center gap-2 rounded-xl border border-[#e7e8e1] px-3">
                    <Search size={17} className="text-[#9a794f]" />
                    <input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === "Enter" && applySearch()} placeholder={L("İlan ara...")} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
                </label>
                <select value={query.status} onChange={(event) => changeStatusFilter(event.target.value)} className="h-11 rounded-xl border border-[#e7e8e1] bg-white px-3 text-sm">
                    <option value="">{L("Tüm Durumlar")}</option>
                    {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{L(label)}</option>)}
                </select>
                <button type="button" onClick={applySearch} className="h-11 rounded-xl border border-[#dfe1d8] px-4 text-sm font-semibold">{L("Ara")}</button>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#e2e4dc] bg-white">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left text-sm">
                        <thead className="border-b border-[#eceee7] bg-[#fafbf8] text-xs uppercase tracking-wide text-[#7b8074]">
                            <tr><th className="px-5 py-4">{L("İlan")}</th><th className="px-5 py-4">{L("Konum")}</th><th className="px-5 py-4">{L("Fiyat")}</th><th className="px-5 py-4">{L("Durum")}</th><th className="px-5 py-4 text-right">{L("İşlemler")}</th></tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0f1ec]">
                            {!loading && items.map((item) => (
                                <tr key={item.id} className="hover:bg-[#fafbf8]">
                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-3">
                                            {item.image
                                                ? <img src={item.image} alt="" className="size-12 shrink-0 rounded-lg object-cover" />
                                                : <span title={L("Fotoğraf yok")} className="grid size-12 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-400"><ImageOff size={18} /></span>}
                                            <div><p className="max-w-xs font-semibold">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.area} m² · {item.type}</p></div>
                                        </div>
                                    </td>
                                    <td className="px-5 py-4 text-slate-600">{item.city}<br /><span className="text-xs">{item.district}</span></td>
                                    <td className="px-5 py-4 font-semibold">{Number(item.price).toLocaleString("az-AZ")} AZN</td>
                                    <td className="px-5 py-4"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{statuses[item.status] ? L(statuses[item.status]) : item.status}</span></td>
                                    <td className="px-5 py-4">
                                        <div className="flex justify-end gap-1">
                                            {item.status === "Pending" && <button title={L("Onayla")} onClick={() => approve(item)} className="grid size-9 place-items-center rounded-lg text-emerald-700 hover:bg-emerald-50"><CheckCircle2 size={17} /></button>}
                                            {item.status === "Pending" && <button title={L("Reddet")} onClick={() => reject(item)} className="grid size-9 place-items-center rounded-lg text-red-600 hover:bg-red-50"><XCircle size={17} /></button>}
                                            {item.status === "Active" && <button title={L("Satıldı olarak işaretle")} onClick={() => changeStatus(item, "Sold", L('"{title}" satıldı olarak işaretlensin mi? İlan sitede görünmez olur.', { title: item.title }))} className="grid size-9 place-items-center rounded-lg text-sky-700 hover:bg-sky-50"><BadgeCheck size={17} /></button>}
                                            {item.status !== "Archived" && <button title={L("Arşivle")} onClick={() => changeStatus(item, "Archived", L('"{title}" arşivlensin mi? İlan sitede görünmez olur.', { title: item.title }))} className="grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"><Archive size={17} /></button>}
                                            {(item.status === "Archived" || item.status === "Rejected") && <button title={L("Yeniden yayınla")} onClick={() => changeStatus(item, "Pending")} className="grid size-9 place-items-center rounded-lg text-emerald-700 hover:bg-emerald-50"><RotateCcw size={17} /></button>}
                                            {item.status === "Active" && <button title={L("Öne Çıkan")} onClick={() => featured(item)} className={`grid size-9 place-items-center rounded-lg hover:bg-amber-50 ${item.featured ? "text-amber-600" : "text-slate-400"}`}><Star size={17} fill={item.featured ? "currentColor" : "none"} /></button>}
                                            <button title={L("Düzenle")} onClick={() => openEdit(item)} className="grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100"><Pencil size={17} /></button>
                                            <button title={L("Sil")} onClick={() => remove(item)} className="grid size-9 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 size={17} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {loading && <p className="py-14 text-center text-sm text-slate-500">{L("Yükleniyor...")}</p>}
                    {!loading && !items.length && <p className="py-14 text-center text-sm text-slate-500">{L("İlan bulunamadı.")}</p>}
                </div>
                {list.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-[#eceee7] px-5 py-3 text-sm">
                        <span className="text-slate-500">{L("Toplam {count} ilan", { count: list.totalCount })}</span>
                        <div className="flex items-center gap-2">
                            <button type="button" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)} className="grid size-9 place-items-center rounded-lg border border-[#e2e4dc] disabled:opacity-40" aria-label={L("Önceki sayfa")}><ChevronLeft size={16} /></button>
                            <span>{L("Sayfa {page} / {total}", { page, total: list.totalPages })}</span>
                            <button type="button" disabled={page >= list.totalPages || loading} onClick={() => setPage(page + 1)} className="grid size-9 place-items-center rounded-lg border border-[#e2e4dc] disabled:opacity-40" aria-label={L("Sonraki sayfa")}><ChevronRight size={16} /></button>
                        </div>
                    </div>
                )}
            </div>

            {modal && (
                <div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-black/55 p-4">
                    <form onSubmit={save} className="my-4 w-full max-w-3xl rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
                        <div className="mb-5 flex items-center justify-between">
                            <h2 className="text-xl font-bold">{editing ? L("İlanı Düzenle") : L("Yeni İlan")}</h2>
                            <button type="button" onClick={closeModal} className="grid size-9 place-items-center rounded-lg hover:bg-slate-100"><X size={18} /></button>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label={L("Başlık")}><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></Field>
                            <Field label="Adres"><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required /></Field>
                            <Field label="Fiyat (AZN)" type="number"><input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></Field>
                            <Field label="Alan (m²)" type="number"><input type="number" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} required /></Field>
                            <Field label="Şehir"><select value={form.cityId} onChange={(e) => setForm({ ...form, cityId: e.target.value, districtId: "" })} required><option value="">{L("Seçin")}</option>{cities.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
                            <Field label="İlçe"><select value={form.districtId} onChange={(e) => setForm({ ...form, districtId: e.target.value })} required><option value="">{L("Seçin")}</option>{filteredDistricts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
                            <Field label="Arazi Türü"><select value={form.propertyType} onChange={(e) => setForm({ ...form, propertyType: e.target.value })}><option value="Land">{L("Arsa")}</option><option value="Field">{L("Tarla")}</option><option value="VineyardOrchard">{L("Bağ / Bahçe")}</option></select></Field>
                            <Field label="İmar"><select value={form.zoning} onChange={(e) => setForm({ ...form, zoning: e.target.value })}><option value="Residential">{L("Konut imarlı")}</option><option value="Agricultural">{L("Tarım arazisi")}</option><option value="Investment">{L("Yatırımlık arsa")}</option></select></Field>
                            <Field label="Arazi Yapısı"><select value={form.terrain} onChange={(e) => setForm({ ...form, terrain: e.target.value })}><option value="Flat">{L("Düz arazi")}</option><option value="SlightlySloped">{L("Hafif eğimli arazi")}</option><option value="Sloped">{L("Eğimli arazi")}</option><option value="FlatFertile">{L("Düz ve verimli toprak")}</option></select></Field>
                            <Field label="Yol Durumu"><select value={form.roadAccess} onChange={(e) => setForm({ ...form, roadAccess: e.target.value })}><option value="RoadFrontage">{L("Yola cepheli")}</option><option value="AsphaltFrontage">{L("Asfalt yola cepheli")}</option><option value="DirtRoadFrontage">{L("Toprak yola cepheli")}</option><option value="VillageRoadFrontage">{L("Köy yoluna cepheli")}</option><option value="MainRoadNearby">{L("Ana yola yakın")}</option><option value="AsphaltRoadNearby">{L("Asfalt yola yakın")}</option></select></Field>
                            <Field label="Yol Mesafesi (m)"><input type="number" value={form.roadDistanceMeters} onChange={(e) => setForm({ ...form, roadDistanceMeters: e.target.value })} /></Field>
                            <div className="sm:col-span-2">
                                <span className="mb-2 block text-xs font-semibold">{L("Altyapı")}</span>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {[["Electricity",L("Elektrik")],["Water",L("Su")],["NaturalGas",L("Doğalgaz")],["IrrigationWater",L("Sulama suyu")]].map(([value,label]) => (
                                        <label key={value} className="flex items-center gap-2 rounded-xl border border-[#e4e6de] px-3 py-2.5 text-sm"><input type="checkbox" checked={form.utilities.includes(value)} onChange={() => toggleUtility(value)} /> {label}</label>
                                    ))}
                                </div>
                            </div>
                            <div className="sm:col-span-2">
                                <Field label={L("Konum (enlem, boylam)")}><input value={form.coordinates} onChange={(e) => setForm({ ...form, coordinates: e.target.value })} placeholder="40.4093, 49.8671" inputMode="decimal" /></Field>
                                <p className="mt-1.5 text-xs text-slate-500">{L("Google Haritalar'da arsanın üzerine sağ tıklayın, en üstteki koordinatlara tıklayıp kopyalayın ve buraya yapıştırın. Boş kalırsa harita adrese göre gösterilir.")}</p>
                            </div>
                            <Field label={L("Açıklama")}><textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required /></Field>
                        </div>
                        {notice && <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

                        <div className="mt-6 border-t border-[#eceee7] pt-5">
                            <div className="mb-3 flex items-center justify-between gap-3">
                                <div>
                                    <span className="block text-xs font-semibold text-[#55594f]">{L("Fotoğraflar")} ({images.length}/{MAX_IMAGES})</span>
                                    <span className="text-xs text-slate-500">{L("JPEG, PNG veya WebP · en fazla 5 MB · yıldızlı fotoğraf kapak olur")}</span>
                                </div>
                                {editing && (
                                    <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#dfe1d8] px-3 py-2 text-sm font-semibold ${imageBusy || images.length >= MAX_IMAGES ? "pointer-events-none opacity-50" : "hover:bg-slate-50"}`}>
                                        <ImagePlus size={16} /> {imageBusy ? L("Yükleniyor...") : L("Fotoğraf Ekle")}
                                        <input type="file" accept={IMAGE_TYPES.join(",")} multiple className="hidden" onChange={uploadImages} disabled={imageBusy || images.length >= MAX_IMAGES} />
                                    </label>
                                )}
                            </div>
                            {!editing && <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">{L("Fotoğraf eklemek için önce ilanı kaydedin.")}</p>}
                            {imageError && <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{imageError}</div>}
                            {editing && !images.length && <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">{L("Bu ilanın henüz fotoğrafı yok.")}</p>}
                            {!!images.length && (
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {images.map((image, index) => (
                                        <div key={image.id} className={`group relative overflow-hidden rounded-xl border-2 ${image.isMain ? "border-amber-500" : "border-transparent"}`}>
                                            <img src={image.thumbnailUrl || image.url} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
                                            {image.isMain && <span className="absolute top-2 left-2 rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white">{L("Kapak")}</span>}
                                            {!image.isMain && (
                                                <div className="absolute bottom-2 left-2 flex gap-1">
                                                    <button type="button" title={L("Sola taşı")} disabled={imageBusy || index === 0 || images[index - 1]?.isMain} onClick={() => moveImage(image, -1)} className="grid size-8 place-items-center rounded-lg bg-white/90 text-slate-700 shadow hover:bg-white disabled:opacity-40"><ChevronLeft size={15} /></button>
                                                    <button type="button" title={L("Sağa taşı")} disabled={imageBusy || index === images.length - 1} onClick={() => moveImage(image, 1)} className="grid size-8 place-items-center rounded-lg bg-white/90 text-slate-700 shadow hover:bg-white disabled:opacity-40"><ChevronRight size={15} /></button>
                                                </div>
                                            )}
                                            <div className="absolute right-2 bottom-2 flex gap-1">
                                                {!image.isMain && <button type="button" title={L("Kapak yap")} disabled={imageBusy} onClick={() => setMainImage(image)} className="grid size-8 place-items-center rounded-lg bg-white/90 text-amber-600 shadow hover:bg-white"><Star size={15} /></button>}
                                                <button type="button" title={L("Sil")} disabled={imageBusy} onClick={() => deleteImage(image)} className="grid size-8 place-items-center rounded-lg bg-white/90 text-red-600 shadow hover:bg-white"><Trash2 size={15} /></button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="mt-6 flex justify-end gap-3">
                            <button type="button" onClick={closeModal} className="rounded-xl border border-[#e2e4dc] px-4 py-3 text-sm font-semibold">{L("İptal")}</button>
                            <button type="submit" disabled={saving} className="rounded-xl bg-[#252920] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Kaydediliyor..." : "Kaydet"}</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

function Field({ label, children }) {
    return (
        <label className="block text-xs font-semibold text-[#55594f]">
            {label}
            <span className="mt-2 block [&>input]:h-11 [&>input]:w-full [&>input]:rounded-xl [&>input]:border [&>input]:border-[#e2e4dc] [&>input]:px-3 [&>input]:text-sm [&>input]:font-normal [&>select]:h-11 [&>select]:w-full [&>select]:rounded-xl [&>select]:border [&>select]:border-[#e2e4dc] [&>select]:bg-white [&>select]:px-3 [&>select]:text-sm [&>select]:font-normal [&>textarea]:w-full [&>textarea]:rounded-xl [&>textarea]:border [&>textarea]:border-[#e2e4dc] [&>textarea]:px-3 [&>textarea]:py-3 [&>textarea]:text-sm [&>textarea]:font-normal [&>textarea]:outline-none">
                {children}
            </span>
        </label>
    );
}
