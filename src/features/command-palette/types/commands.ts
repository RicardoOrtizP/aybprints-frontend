import {
  BanknoteIcon,
  ClipboardList,
  CreditCard,
  History,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  Package,
  PackageOpen,
  PlusCircle,
  Trophy,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type CommandSection = "Navegación" | "Acciones";

export type CommandAction = "open-new-order";

export interface Command {
  id: string;
  title: string;
  subtitle: string;
  section: CommandSection;
  keywords: string[];
  icon: LucideIcon;
  path?: string;
  action?: CommandAction;
  roles?: string[];
}

export const COMMAND_SECTIONS: CommandSection[] = ["Acciones", "Navegación"];

export const COMMANDS: Command[] = [
  {
    id: "nueva-orden",
    title: "Nueva orden",
    subtitle: "Crear un pedido nuevo para un cliente",
    section: "Acciones",
    keywords: [
      "nueva orden",
      "crear pedido",
      "nuevo pedido",
      "crear orden",
      "alta",
    ],
    icon: PlusCircle,
    // Sin path: abre el modal global de Nueva orden sobre la página
    // actual (no navega a /imprenta/nueva-orden).
    action: "open-new-order",
  },
  {
    id: "pedidos",
    title: "Pedidos",
    subtitle: "Lista de órdenes de la imprenta",
    section: "Navegación",
    keywords: ["pedidos", "ordenes", "órdenes", "ventas", "lista"],
    icon: ClipboardList,
    path: "/orders",
  },
  {
    id: "kanban",
    title: "Tablero",
    subtitle: "Tablero de pedidos por estatus",
    section: "Navegación",
    keywords: ["tablero", "kanban", "columnas"],
    icon: LayoutGrid,
    path: "/boards",
  },
  {
    id: "historial-caja",
    title: "Historial de caja",
    subtitle: "Historial de cajas cerradas en cierto periodo",
    section: "Navegación",
    keywords: ["historial", "entregadas", "archivo"],
    icon: History,
    path: "/cash-history",
    roles: ["ADMIN"],
  },
  {
    id: "ranking",
    title: "Ranking",
    subtitle: "Los productos más vendidos",
    section: "Navegación",
    keywords: ["ranking", "top", "más vendidos", "populares"],
    icon: Trophy,
    path: "/ranking",
  },
  // {
  //   id: "inventario",
  //   title: "Inventario",
  //   subtitle: "Productos, stock y alertas",
  //   section: "Navegación",
  //   keywords: ["inventario", "productos", "stock", "almacén"],
  //   icon: Package,
  //   path: "/imprenta/inventario",
  // },
  {
    id: "caja",
    title: "Caja",
    subtitle: "Apertura, movimientos y cierre",
    section: "Navegación",
    keywords: ["caja", "dinero", "efectivo", "cierre", "apertura"],
    icon: Wallet,
    path: "/cash",
  },
  {
    id: "creditos",
    title: "Créditos",
    subtitle: "Créditos activos, abonos y deudas",
    section: "Navegación",
    keywords: ["créditos", "creditos", "abonos", "deudas", "pagos"],
    icon: CreditCard,
    path: "/credits",
  },
  {
    id: "clientes",
    title: "Clientes",
    subtitle: "Buscar clientes por teléfono",
    section: "Navegación",
    keywords: ["clientes", "contactos", "teléfono"],
    icon: Users,
    path: "/customers",
  },
  {
    id: "cuentas",
    title: "Cuentas",
    subtitle: "Cuentas de banco para depositos y transferencias",
    section: "Navegación",
    keywords: ["bank", "accounts", "banco", "cuentas"],
    icon: BanknoteIcon,
    path: "/bank-accounts",
  },
  {
    id: "catalogo",
    title: "Catálogo",
    subtitle: "Lista de artículos disponibles",
    section: "Navegación",
    keywords: ["catalogo", "articulos", "productos"],
    icon: PackageOpen,
    path: "/catalog",
  },
  {
    id: "perfil",
    title: "Perfil",
    subtitle: "Mis datos y mi cuenta",
    section: "Navegación",
    keywords: ["perfil", "mi cuenta", "mis datos"],
    icon: User,
    path: "/profile",
  },
  {
    id: "panel",
    title: "Dashboard",
    subtitle: "Inicio de la aplicación",
    section: "Navegación",
    keywords: ["panel", "inicio", "dashboard", "home"],
    icon: LayoutDashboard,
    path: "/dashboard",
    roles: ["ADMIN"],
  },
];

export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function commandMatches(command: Command, query: string): boolean {
  const normalizedQuery = normalizeText(query);
  if (normalizedQuery === "") {
    return true;
  }
  const haystack = normalizeText(
    [command.title, command.subtitle, ...command.keywords].join(" "),
  );
  return normalizedQuery.split(/\s+/).every((word) => haystack.includes(word));
}

export function filterCommands(query: string): Command[] {
  if (normalizeText(query) === "") {
    return COMMANDS;
  }
  return COMMANDS.filter((command) => commandMatches(command, query));
}
