import { AnimatePresence } from "framer-motion";
import { Route, Routes, useLocation } from "react-router-dom";
import { BrandingPage } from "../features/branding/pages/BrandingPage";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { AuthLayout } from "../components/layout/AuthLayout";
import { RegisterPage } from "../features/auth/pages/RegisterPage";
import { AppLayout } from "../components/layout/AppLayout";
import { UsersPage } from "../features/users/pages/UsersPage";
import { CustomersPage } from "../features/customers/pages/CustomersPage";
import { CashPage } from "../features/cash/pages/CashPage";
import { CashHistoryPage } from "../features/cash/pages/CashHistoryPage";
import { OrderPage } from "../features/orders/pages/OrdersPage";
import { CreditsPage } from "../features/credits/pages/CreditsPage";
import { KanbanPage } from "../features/kanban/pages/KanbanPage";
import { RankingPage } from "../features/ranking/pages/RankingPage";
import { VerifyEmailPage } from "../features/auth/pages/VerifyEmailPage";
import { RequireAuth } from "./RequireAuth";
import { ForgotPasswordPage } from "../features/auth/pages/ForgotPasswordPage";
import { ResetPasswordPage } from "../features/auth/pages/ResetPasswordPage";
import { RequireNoAuth } from "./RequireNoAuth";
import { UnauthorizedPage } from "../features/auth/pages/UnauthorizedPage";
import { NotFoundPage } from "../features/auth/pages/NotFoundPage";
import { RequireRole } from "../features/auth/components/RequireRole";
import { DashboardPage } from "../features/dashboard/pages/DashboardPage";
import { ProfilePage } from "../features/profile/pages/ProfilePage";
import { InventoryPage } from "../features/inventory/pages/InventoryPage";
import { BankAccountsPage } from "../features/bank/BankAccountsPage";

export const AppRoutes = () => {
  const location = useLocation();
  return (
    <>
      <AnimatePresence mode="wait">
        <Routes location={location}>
          <Route element={<RequireNoAuth />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/" element={<BrandingPage />} />
          </Route>
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              {/* <Route path="/home" element={<>Home page</>} /> */}
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/cash" element={<CashPage />} />
              <Route path="/orders" element={<OrderPage />} />
              <Route path="/credits" element={<CreditsPage />} />
              <Route path="/boards" element={<KanbanPage />} />
              <Route path="/ranking" element={<RankingPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/catalog" element={<InventoryPage />} />
              <Route element={<RequireRole roles={["ADMIN"]} />}>
                <Route path="/users" element={<UsersPage />} />
                <Route path="/bank-accounts" element={<BankAccountsPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/cash-history" element={<CashHistoryPage />} />
              </Route>

              <Route path="/unauthorized" element={<UnauthorizedPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </AnimatePresence>
    </>
  );
};
