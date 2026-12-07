import { useEffect, useState } from "react";
import { Outlet, Navigate } from "react-router-dom";
import { getMyProfile, getSession, updateStoredProfile } from "../../services/api";
import AdminSidebar from "./AdminSidebar.jsx";
import { useAdminI18n } from "../../i18n/useAdminI18n.js";

const hasAdminRole = (roles) =>
    (roles ?? []).some((role) => String(role).toLowerCase() === "admin");

export default function AdminLayout() {
    const { L } = useAdminI18n();
    const session = getSession();
    const hasSession = Boolean(session);
    // The roles saved at login can be stale (e.g. the admin role was removed since), so ask the server once.
    const [serverCheck, setServerCheck] = useState("pending");

    useEffect(() => {
        if (!hasSession) return undefined;

        let active = true;
        getMyProfile()
            .then((me) => {
                if (!active) return;
                updateStoredProfile(me);
                setServerCheck(hasAdminRole(me?.roles) ? "admin" : "denied");
            })
            .catch(() => {
                if (active) setServerCheck("denied");
            });

        return () => {
            active = false;
        };
    }, [hasSession]);

    if (!session || !hasAdminRole(session.roles) || serverCheck === "denied") {
        return <Navigate to="/login" replace state={{ from: "/admin" }} />;
    }

    if (serverCheck === "pending") {
        return (
            <div className="grid min-h-screen place-items-center bg-[#f4f5f1] text-sm text-slate-500">
                {L("Yükleniyor...")}
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#f4f5f1] text-[#20241e] md:grid md:grid-cols-[260px_minmax(0,1fr)]">
            <AdminSidebar />
            <main className="min-w-0 p-4 sm:p-6 lg:p-8">
                <Outlet />
            </main>
        </div>
    );
}
