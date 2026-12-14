import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { Layout } from "@/components/Layout";
import { AuthProvider, AdminRoute } from "@/context/AuthContext";
import HomePage from "@/pages/HomePage";
import MapPage from "@/pages/MapPage";
import CountryPage from "@/pages/CountryPage";
import ArticlePage from "@/pages/ArticlePage";
import AboutPage from "@/pages/AboutPage";
import EditorPage from "@/pages/EditorPage";
import LoginPage from "@/pages/LoginPage";
import PackIndexPage from "@/pages/PackIndexPage";
import GalleryPage from "@/pages/GalleryPage";
import PackPage from "@/pages/PackPage";
import PackEditorPage from "@/pages/PackEditorPage";
import CountriesAdminPage from "@/pages/CountriesAdminPage";
import ClickStatsPage from "@/pages/ClickStatsPage";
import PrivacyPolicyPage from "@/pages/PrivacyPolicyPage";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/mappa" element={<MapPage />} />
            <Route path="/cosa-porto-con-me" element={<PackIndexPage />} />
            <Route path="/galleria" element={<GalleryPage />} />
            <Route path="/accesso" element={<LoginPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/scrivi/nuovo" element={<AdminRoute><EditorPage /></AdminRoute>} />
            <Route path="/scrivi/paesi" element={<AdminRoute><CountriesAdminPage /></AdminRoute>} />
            <Route path="/scrivi/statistiche" element={<AdminRoute><ClickStatsPage /></AdminRoute>} />
            <Route path="/scrivi/pagina/:slug" element={<AdminRoute><PackEditorPage /></AdminRoute>} />
            <Route path="/scrivi/:id" element={<AdminRoute><EditorPage key="edit" /></AdminRoute>} />
            <Route path="/:country" element={<CountryPage />} />
            <Route path="/:country/zaino" element={<PackPage />} />
            <Route path="/:country/:slug" element={<ArticlePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors />
    </AuthProvider>
  );
}

export default App;
