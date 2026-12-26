import { createBrowserRouter, Navigate } from "react-router-dom";

import Layout from "../layout/Layout.jsx";
import HomePage from "../pages/HomePage.jsx";
import PropertiesPage from "../pages/PropertiesPage.jsx";
import PropertyDetailsPage from "../pages/PropertyDetailsPage.jsx";
import NotFoundPage from "../pages/NotFoundPage.jsx";
import RouteError from "../pages/RouteError.jsx";

// The pages most visitors open (home, listings, a listing) are in the main bundle. Everything else -
// sign-in, profile, about, contact, the whole admin panel - is downloaded only when it is opened, so the
// first visit loads far less JavaScript. React Router waits for the file before switching pages, so there is
// no empty flash in between.
const page = (load) => async () => ({ Component: (await load()).default });

const authPage = (mode) => async () => {
    const { default: AuthRoute } = await import("../pages/AuthPage.jsx");
    return { element: <AuthRoute mode={mode} /> };
};

const router = createBrowserRouter([
    // errorElement: a failed page load (most often an old tab after a new deploy) shows a friendly screen
    // or reloads once, instead of React Router's developer error page.
    { path: "/login", lazy: authPage("login"), errorElement: <RouteError /> },
    { path: "/register", lazy: authPage("register"), errorElement: <RouteError /> },
    {
        path: "/admin",
        lazy: page(() => import("../pages/admin/AdminLayout.jsx")),
        errorElement: <RouteError />,
        children: [
            { index: true, lazy: page(() => import("../pages/admin/admin.jsx")) },
            { path: "elanlar", lazy: page(() => import("../pages/admin/AdminListings.jsx")) },
            { path: "istifadeciler", lazy: page(() => import("../pages/admin/AdminUsers.jsx")) },
            { path: "yerler", lazy: page(() => import("../pages/admin/AdminLocations.jsx")) },
            { path: "mesajlar", lazy: page(() => import("../pages/admin/AdminMessages.jsx")) },
        ],
    },
    {
        path: "/",
        element: <Layout />,
        errorElement: <RouteError />,
        children: [
            { index: true, element: <HomePage /> },
            { path: "properties", element: <PropertiesPage /> },
            { path: "properties/:id", element: <PropertyDetailsPage /> },
            { path: "contact", lazy: page(() => import("../pages/Contact.jsx")) },
            { path: "about", lazy: page(() => import("../pages/AboutPage.jsx")) },
            { path: "privacy", lazy: page(() => import("../pages/PrivacyPage.jsx")) },
            { path: "favorites", lazy: page(() => import("../pages/FavoritesPage.jsx")) },
            { path: "profile", lazy: page(() => import("../pages/ProfilePage.jsx")) },
            { path: "products", element: <Navigate to="/properties" replace /> },
            { path: "products/:id", element: <Navigate to="/properties" replace /> },
            { path: "*", element: <NotFoundPage /> },
        ],
    },
]);

export default router;
