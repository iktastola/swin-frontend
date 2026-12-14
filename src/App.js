import { useState, useEffect, lazy, Suspense } from "react";
import "@/App.css";
import "@/lib/api";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import Login from "@/pages/Login";
import { Toaster } from "@/components/ui/sonner";
import { API_URL as API, isNetworkOrServerError, wakeBackend } from "@/lib/api";

const SwimmerDashboard = lazy(() => import("@/pages/SwimmerDashboard"));
const CoachDashboard = lazy(() => import("@/pages/CoachDashboard"));
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"));

function App() {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('token');
    const saved = localStorage.getItem('user');
    return token && saved ? JSON.parse(saved) : null;
  });
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    let cancelled = false;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    const validateSession = async () => {
      for (let attempt = 0; attempt < 6 && !cancelled; attempt++) {
        try {
          const res = await axios.get(`${API}/users/me`, { timeout: 60000 });
          if (cancelled) return;
          if (localStorage.getItem('token')) {
            setUser(res.data);
            localStorage.setItem('user', JSON.stringify(res.data));
          }
          setWaking(false);
          return;
        } catch (error) {
          if (cancelled) return;
          if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setUser(null);
            setWaking(false);
            return;
          }
          if (isNetworkOrServerError(error)) {
            setWaking(true);
            wakeBackend();
            await wait(Math.min(3000 * (attempt + 1), 15000));
            continue;
          }
          toast.error("Error de conexión, inténtalo de nuevo");
          setWaking(false);
          return;
        }
      }
      if (!cancelled) {
        setWaking(false);
        toast.error("El servidor está tardando en responder. Recarga en unos segundos.");
      }
    };

    validateSession();
    return () => { cancelled = true; };
  }, []);

  // Interceptor global: cualquier 401 (token caducado/inválido) expulsa al
  // usuario al login. No aplica al propio /auth/login, que usa 401 para
  // credenciales incorrectas.
  useEffect(() => {
    const id = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const status = error.response?.status;
        const url = error.config?.url || "";
        const isLoginCall = url.includes("/auth/login");

        if (status === 401 && !isLoginCall) {
          const wasLoggedIn = !!localStorage.getItem("token");
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setUser(null);
          if (wasLoggedIn) {
            toast.error("Tu sesión ha caducado, vuelve a iniciar sesión");
          }
        }
        return Promise.reject(error);
      }
    );
    return () => axios.interceptors.response.eject(id);
  }, []);

  const handleLogin = (userData, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleUserUpdate = (updatedUserData) => {
    const newUser = { ...user, ...updatedUserData };
    localStorage.setItem('user', JSON.stringify(newUser));
    setUser(newUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <div className="App">
      {waking && user && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-amber-50 border-b border-amber-200 text-amber-800 text-sm text-center py-2 px-4">
          Despertando el servidor, un momento...
        </div>
      )}
      <BrowserRouter>
        <Suspense fallback={
          <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-50">
            <div className="animate-pulse text-[#278D33] text-xl font-semibold">Cargando...</div>
          </div>
        }>
          <Routes>
            <Route
              path="/login"
              element={user ? <Navigate to="/" /> : <Login onLogin={handleLogin} />}
            />
            <Route
              path="/"
              element={
                !user ? (
                  <Navigate to="/login" />
                ) : user.role === "swimmer" ? (
                  <SwimmerDashboard user={user} onLogout={handleLogout} onUserUpdate={handleUserUpdate} />
                ) : user.role === "coach" ? (
                  <CoachDashboard user={user} onLogout={handleLogout} onUserUpdate={handleUserUpdate} />
                ) : user.role === "admin" ? (
                  <AdminDashboard user={user} onLogout={handleLogout} onUserUpdate={handleUserUpdate} />
                ) : (
                  <Navigate to="/login" />
                )
              }
            />
            <Route
              path="*"
              element={<Navigate to="/" />}
            />
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Toaster />
    </div>
  );
}

export default App;
