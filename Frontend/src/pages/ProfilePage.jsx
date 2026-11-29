import { useEffect, useState } from "react";
import { Eye, EyeOff, LockKeyhole, Save, UserRound } from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import {
    changeMyPassword,
    clearSession,
    getMyProfile,
    getSession,
    updateMyProfile,
} from "../services/api";

export default function ProfilePage() {
    const navigate = useNavigate();
    const session = getSession();
    const [profile, setProfile] = useState({
        fullName: "",
        email: "",
        phoneNumber: "",
    });
    const [passwords, setPasswords] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [showPasswords, setShowPasswords] = useState(false);

    useEffect(() => {
        if (!session) return;
        getMyProfile()
            .then((data) => setProfile({
                fullName: data.fullName || "",
                email: data.email || "",
                phoneNumber: data.phoneNumber || "",
            }))
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    if (!session) {
        return <Navigate to="/login" replace />;
    }

    const wantsPasswordChange =
        passwords.currentPassword ||
        passwords.newPassword ||
        passwords.confirmPassword;

    const save = async (event) => {
        event.preventDefault();
        setError("");
        setMessage("");

        if (!profile.fullName.trim() || profile.fullName.trim().length < 2) {
            setError("Ad soyad ən azı 2 simvol olmalıdır.");
            return;
        }

        if (wantsPasswordChange) {
            if (!passwords.currentPassword || !passwords.newPassword || !passwords.confirmPassword) {
                setError("Şifrə dəyişməsi üçün bütün şifrə sahələrini doldurun.");
                return;
            }
            if (passwords.newPassword !== passwords.confirmPassword) {
                setError("Yeni şifrələr uyğun gəlmir.");
                return;
            }
            if (!window.confirm("Profil məlumatlarını və şifrəni dəyişmək istədiyinizə əminsiniz?")) {
                return;
            }
        } else if (!window.confirm("Şifrəni dəyişmədən profil məlumatlarını yadda saxlamaq istədiyinizə əminsiniz?")) {
            return;
        }

        setSaving(true);
        try {
            await updateMyProfile(profile);

            if (wantsPasswordChange) {
                await changeMyPassword(passwords);
                clearSession();
                navigate("/login", {
                    replace: true,
                    state: { passwordChanged: true },
                });
                return;
            }

            setMessage("Profil məlumatları uğurla yeniləndi.");
            setPasswords({
                currentPassword: "",
                newPassword: "",
                confirmPassword: "",
            });
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <main className="mx-auto min-h-[70vh] max-w-3xl px-4 py-10 sm:px-6">
            <div className="rounded-3xl border border-[#e2e4dc] bg-white p-5 shadow-sm sm:p-8">
                <div className="flex items-center gap-3">
                    <span className="grid size-12 place-items-center rounded-2xl bg-[#eee8dc] text-[#806844]">
                        <UserRound size={24} />
                    </span>
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9a794f]">Hesab</p>
                        <h1 className="mt-1 text-2xl font-bold text-[#20241e]">Profili düzəliş et</h1>
                    </div>
                </div>

                {error && <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
                {message && <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}

                {loading ? (
                    <p className="py-10 text-sm text-slate-500">Profil yüklənir...</p>
                ) : (
                    <form onSubmit={save} className="mt-7 space-y-7">
                        <section className="grid gap-4 sm:grid-cols-2">
                            <label className="text-sm font-semibold text-[#32372f] sm:col-span-2">
                                Ad soyad
                                <input value={profile.fullName} onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} className="mt-2 h-12 w-full rounded-xl border border-[#dde0d5] px-3 font-normal outline-none focus:border-[#b79a70]" />
                            </label>
                            <label className="text-sm font-semibold text-[#32372f]">
                                E-poçt
                                <input type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} className="mt-2 h-12 w-full rounded-xl border border-[#dde0d5] px-3 font-normal outline-none focus:border-[#b79a70]" />
                            </label>
                            <label className="text-sm font-semibold text-[#32372f]">
                                Telefon
                                <input value={profile.phoneNumber} onChange={(event) => setProfile({ ...profile, phoneNumber: event.target.value })} className="mt-2 h-12 w-full rounded-xl border border-[#dde0d5] px-3 font-normal outline-none focus:border-[#b79a70]" />
                            </label>
                        </section>

                        <section className="rounded-2xl border border-[#e7e8e1] p-4 sm:p-5">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <LockKeyhole size={18} className="text-[#806844]" />
                                    <h2 className="font-bold">Şifrəni dəyiş</h2>
                                </div>
                                <button type="button" onClick={() => setShowPasswords((visible) => !visible)} className="grid size-10 place-items-center rounded-lg border border-[#dde0d5]" aria-label={showPasswords ? "Şifrələri gizlət" : "Şifrələri göstər"}>
                                    {showPasswords ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            <p className="mt-2 text-xs text-slate-500">Şifrəni dəyişməyəcəksinizsə bu sahələri boş buraxın.</p>
                            <div className="mt-4 grid gap-4">
                                {[
                                    ["currentPassword", "Cari şifrə"],
                                    ["newPassword", "Yeni şifrə"],
                                    ["confirmPassword", "Yeni şifrəni təkrarla"],
                                ].map(([key, label]) => (
                                    <label key={key} className="text-sm font-semibold text-[#32372f]">
                                        {label}
                                        <input type={showPasswords ? "text" : "password"} autoComplete={key === "currentPassword" ? "current-password" : "new-password"} value={passwords[key]} onChange={(event) => setPasswords({ ...passwords, [key]: event.target.value })} className="mt-2 h-12 w-full rounded-xl border border-[#dde0d5] px-3 font-normal outline-none focus:border-[#b79a70]" />
                                    </label>
                                ))}
                            </div>
                        </section>

                        <button type="submit" disabled={saving} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#252920] px-5 text-sm font-semibold text-white disabled:opacity-60">
                            <Save size={17} />
                            {saving ? "Yadda saxlanır..." : "Yadda saxla"}
                        </button>
                    </form>
                )}
            </div>
        </main>
    );
}
