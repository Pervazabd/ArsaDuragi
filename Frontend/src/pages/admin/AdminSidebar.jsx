import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Building2, Users, MapPin, ExternalLink, LogOut, Inbox } from "lucide-react";
import { apiRequest, logout } from "../../services/api";
import { useAdminI18n } from "../../i18n/useAdminI18n.js";
import { languages, useI18n } from "../../i18n/i18nCore.js";

const menu = [
    { label: "Genel Bakış", to: "/admin", icon: LayoutDashboard },
    { label: "İlanlar", to: "/admin/elanlar", icon: Building2 },
    { label: "Kullanıcılar", to: "/admin/istifadeciler", icon: Users },
    { label: "Şehir ve İlçeler", to: "/admin/yerler", icon: MapPin },
    { label: "Mesajlar", to: "/admin/mesajlar", icon: Inbox, badge: "messages" },
];

export default function AdminSidebar() {
    const { L } = useAdminI18n();
    const { language, setLanguage } = useI18n();
    const [menuOpen, setMenuOpen] = useState(false);
    const navigate = useNavigate();
    const [unread, setUnread] = useState(0);

    // Unread contact messages, refreshed when the messages page changes something.
    useEffect(() => {
        let active = true;
        const refresh = () =>
            apiRequest("/admin/contact-messages/unread-count")
                .then((count) => active && setUnread(Number(count) || 0))
                .catch(() => {});
        refresh();
        window.addEventListener("arsaDuragi:contactMessagesChanged", refresh);
        return () => {
            active = false;
            window.removeEventListener("arsaDuragi:contactMessagesChanged", refresh);
        };
    }, []);

    const handleLogout = async () => {
        await logout();
        navigate("/login");
    };

    return (
        <aside className="border-b border-[#e2e4dc] bg-[#192019] p-5 text-white md:min-h-screen md:border-b-0 md:border-r md:border-white/10">
            <div className="flex items-center justify-between gap-3">
                <Link
                    to="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="text-lg font-bold text-[#d7b783]"
                >
                    Arsa Durağı <span className="text-xs font-medium text-white/45">ADMIN</span>
                </Link>

                <button
                    type="button"
                    aria-expanded={menuOpen}
                    aria-controls="admin-menu"
                    onClick={() => setMenuOpen((open) => !open)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm md:hidden"
                >
                    {menuOpen ? L("Kapat") : L("Menü")}
                </button>
            </div>

            <nav
                id="admin-menu"
                aria-label={L("Admin menyusu")}
                className={`${menuOpen ? "block" : "hidden"} mt-5 space-y-1 md:block`}
            >
                {menu.map(({ label, to, icon: Icon, badge }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={to === "/admin"}
                        onClick={() => setMenuOpen(false)}
                        className={({ isActive }) =>
                            `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${isActive
                                ? "bg-[#c5a475] text-[#192019]"
                                : "text-white/65 hover:bg-white/[0.06] hover:text-white"
                            }`
                        }
                    >
                        <Icon size={18} />
                        {L(label)}
                        {badge === "messages" && unread > 0 && (
                            <span className="ml-auto rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-white">{unread}</span>
                        )}
                    </NavLink>
                ))}

                <div className="mt-5 border-t border-white/10 pt-4">
                    <select
                        value={language}
                        onChange={(event) => setLanguage(event.target.value)}
                        aria-label="Language"
                        className="mb-2 h-10 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm text-white/80"
                    >
                        {languages.map((item) => (
                            <option key={item.value} value={item.value} className="text-slate-900">
                                {item.flag} {item.label}
                            </option>
                        ))}
                    </select>
                    <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-white/60 hover:bg-white/[0.06] hover:text-white">
                        <ExternalLink size={17} />
                        {L("Siteye dön")}
                    </Link>
                    <button type="button" onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-white/60 hover:bg-red-500/10 hover:text-red-300">
                        <LogOut size={17} />
                        {L("Çıkış")}
                    </button>
                </div>
            </nav>
        </aside>
    );
}