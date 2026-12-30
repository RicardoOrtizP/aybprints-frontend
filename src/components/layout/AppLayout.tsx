import { useState } from "react";
import {
  CommandPalette,
  CommandPaletteButton,
} from "../../features/command-palette/components/CommandPalette";
import { CommandPaletteProvider } from "../../features/command-palette/hooks/useCommandPalette";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeftToLine,
  Banknote,
  BanknoteIcon,
  BookA,
  CircleDollarSign,
  Contact,
  Gauge,
  Kanban,
  Landmark,
  MenuIcon,
  Moon,
  PackageOpen,
  Podium,
  Sun,
  Users,
  X,
} from "lucide-react";
import { Button } from "@heroui/react";
import { useTheme } from "../../context/ThemeContext";
import { useAuthUser } from "../../features/auth/store/auth-store";
import { NotificationBell } from "../../features/notifications/components/NotificationBell";
import { UserMenu } from "../ui/UserMenu";
import { NewOrderModal } from "../../features/orders/components/NewOrderModal";
import "../receipt-print.css";
import { useLogout } from "../../features/auth/mutations";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: Gauge, roles: ["ADMIN"] },
  { name: "Tablero", href: "/boards", icon: Kanban },
  { name: "Pedidos", href: "/orders", icon: BookA },
  { name: "Ranking", href: "/ranking", icon: Podium },
  { name: "Créditos", href: "/credits", icon: Banknote },
  // { name: "Cotizaciones", href: "/quotes", icon: Quote },
  { name: "Caja", href: "/cash", icon: CircleDollarSign },
  {
    name: "Historial de caja",
    href: "/cash-history",
    icon: Landmark,
    roles: ["ADMIN"],
  },
  { name: "Catálogo", href: "/catalog", icon: PackageOpen },
  { name: "Clientes", href: "/customers", icon: Contact },
  {
    name: "Cuentas",
    href: "/bank-accounts",
    icon: BanknoteIcon,
    roles: ["ADMIN"],
  },
  { name: "Usuarios", href: "/users", icon: Users, roles: ["ADMIN"] },
];

export const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const { dark, toggle } = useTheme();
  const user = useAuthUser();
  const logoutMutation = useLogout();

  const location = useLocation();
  const navigate = useNavigate();
  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => navigate("/login", { replace: true }),
    });
  };

  const visibleNavigation = navigation.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role)),
  );
  return (
    <CommandPaletteProvider>
      <div className="min-h-screen bg-slate-50 dark:bg-zinc-800 flex flex-col font-sans text-slate-800 transition-colors duration-300">
        {/* Overlay movil */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          ></div>
        )}
        {/* Sidebar (Ancho adaptativo en PC w-64 vs-20) */}
        <aside
          className={`fixed top-0 bottom-0 left-0 z-50 bg-white dark:bg-zinc-900 border-r border-slate-200 dark:border-zinc-700 flex flex-col justify-between transition-all duration-300 ease-in-out 
            ${/* Comportamiento de Movil*/ ""}
            ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0
            ${/* Comportamiento de escritorio*/ ""}
            ${desktopCollapsed ? "lg:w-20" : "lg:w-64"}
            `}
        >
          <div className="flex flex-col flex-1 min-h-0">
            {/* Header */}
            <div className="h-16 flex items-center justify-between px-4 border-b dark:border-zinc-800 border-slate-100 ">
              <div
                className={`flex items-center gap-3 overflow-hidden ${desktopCollapsed ? "lg:justify-center lg:w-full" : ""}`}
              >
                {/* <div className="w-10 h-10 rounded-xl bg-indigo-600 dark:bg-white flex items-center justify-center text-white dark:text-zinc-900 font-bold text-lg shadow-indigo-600/50 shrink-0">
                  A
                </div> */}
                <div className="w-10 h-10 rounded-xl bg-transparent dark:bg-white flex items-center justify-center text-white dark:text-zinc-900 font-bold text-lg shadow-indigo-600/50 shrink-0">
                  <img
                    src="/aybprints.svg"
                    alt="A&B Prints"
                    className="h-10 w-10 object-contain"
                  />
                </div>
                {!desktopCollapsed && (
                  <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate lg:block">
                    A&B Prints
                  </span>
                )}
              </div>
              {/* Boton de cerrar para la vista movil */}
              <button
                type="button"
                aria-label="Cerrar menú"
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {/* Menu de navegacion */}
            <nav className="p-3 space-y-1.5 flex-1 overflow-y-auto">
              {!desktopCollapsed && (
                <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Menú principal
                </p>
              )}
              {visibleNavigation.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        desktopCollapsed ? "lg:justify-center" : ""
                      } ${
                        isActive
                          ? "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
                      }`
                    }
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    {/* Texto visible solo si el Sidebar NO esta colapsado en PC */}
                    {!desktopCollapsed && (
                      <span className="trunctate">{item.name}</span>
                    )}
                    {/* Tooltip */}
                    {desktopCollapsed && (
                      <div className="hidden lg:group-hover:flex fixed left-20 ml-2 px-3 py-1.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold rounded-lg shadow-xl whitespace-nowrap z-50 items-center pointer-events-none">
                        {item.name}
                        <span className="absolute -left-1 top-1/2 -translate-y-1/2 border-y-4 border-y-transparent border-r-4 border-r-slate-900 dark:border-r-slate-100" />
                      </div>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </aside>
        {/* Area contenedora */}
        <div
          className={`flex min-w-0 flex-col min-h-screen transition-all duration-300 ease-in-out ${desktopCollapsed ? "lg:pl-20" : "lg:pl-64"}`}
        >
          {/* Navbar superior */}
          <header className="sticky top-0 z-30 bg-white dark:bg-zinc-900 backdrop-blur-md h-16 border-b border-slate-200 dark:border-zinc-700 px-4 sm:px-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Toggle para abrir el menu movil */}
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              >
                <MenuIcon className="w-6 h-6" />
              </button>
              {/* Toggle para colapsar / expandir en escritorio */}
              <button
                onClick={() => setDesktopCollapsed(!desktopCollapsed)}
                className="hidden lg:flex p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
                title={desktopCollapsed ? "Expandir menú" : "Colapsar menú"}
              >
                <ArrowLeftToLine
                  className={`w-5 h-5 transition-transform duration-300 ${desktopCollapsed ? "rotate-180" : ""}`}
                />
              </button>
            </div>
            <div>
              <CommandPaletteButton />
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Button
                  isIconOnly
                  variant="ghost"
                  aria-label={
                    dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"
                  }
                  onPress={toggle}
                  className="dark:bg-slate-200 dark:text-zinc-900 bg-zinc-900 text-slate-200"
                >
                  {dark ? <Sun size={18} /> : <Moon size={18} />}
                </Button>
              </div>
              <NotificationBell />
              <UserMenu
                userName={user?.name ?? ""}
                userEmail={user?.email ?? ""}
                onLogout={handleLogout}
                onNavigate={(path) => navigate(path)}
              />
            </div>
          </header>
          {/* Contenido principal */}
          <main className="flex-1 min-w-0 p-2 sm:p-6 lg:p-2 w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>
      <CommandPalette />
      <NewOrderModal />
    </CommandPaletteProvider>
  );
};
