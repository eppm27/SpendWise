import { lazy, Suspense } from "react";
import Cashflow from "./pages/Cashflow";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import SecurityQuestions from "./pages/SecurityQuestions";
const Dashboard = lazy(() => import("./pages/Dashboard"));
import ForgotPassword from "./pages/ForgotPassword";
import Signup from "./pages/Signup";
const Expense = lazy(() => import("./pages/Expense"));
const Goals = lazy(() => import("./pages/Goals"));
const Reports = lazy(() => import("./pages/Reports"));
const Achievements = lazy(() => import("./pages/Achievements"));
import Settings from "./pages/Settings";
import DashboardLayout from "./components/DashboardLayout";
const Suggestions = lazy(() => import("./pages/Suggestions"));
import AccessLayout, { MissingPage } from "./components/AccessLayout";
import "./ledger.css";
import Footer from "./components/Footer";
import Account from "./pages/Account";
import CurrencyConversion from "./pages/CurrencyConversion";
import { FontProvider } from "./context/FontContext";
import { AuthProvider } from "./context/AuthContext";
import { DarkModeProvider } from "./context/DarkModeContext";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <>
      <BrowserRouter>
        <DarkModeProvider>
          <FontProvider>
            <AuthProvider>
              <Suspense fallback={<p role="status">Opening wallet…</p>}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route element={<AccessLayout />}>
                    <Route path="*" element={<MissingPage />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route
                      path="/forgot-password"
                      element={<ForgotPassword />}
                    />
                    <Route
                      path="/security-questions"
                      element={<SecurityQuestions />}
                    />
                  </Route>

                  {/* 使用ProtectedRoute保护需要登录的路由 */}
                  <Route element={<ProtectedRoute />}>
                    {/* Dashboard相关页面包装在DashboardLayout中 */}
                    <Route element={<DashboardLayout />}>
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/expense" element={<Expense />} />
                      <Route path="/cashflow" element={<Cashflow />} />
                      <Route path="/goals" element={<Goals />} />
                      <Route path="/reports" element={<Reports />} />
                      <Route path="/suggestions" element={<Suggestions />} />
                      <Route path="/achievements" element={<Achievements />} />
                      <Route path="/settings" element={<Settings />} />
                      <Route path="/account" element={<Account />} />
                      <Route
                        path="/currency-conversion"
                        element={<CurrencyConversion />}
                      />
                    </Route>
                  </Route>
                </Routes>
              </Suspense>
              <Footer />
            </AuthProvider>
          </FontProvider>
        </DarkModeProvider>
      </BrowserRouter>
    </>
  );
}

export default App;
