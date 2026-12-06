import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PageTransition } from "../../../components/PageTransition";
import {
  Bell,
  ClipboardList,
  CreditCard,
  LayoutGrid,
  Package,
  Printer,
  Wallet,
} from "lucide-react";
import { Button } from "@heroui/react";
import { DotBackground } from "../../../components/ui/DotBackground";

const FEATURES = [
  {
    icon: ClipboardList,
    title: "Pedidos sin papelitos",
    description:
      "Crea la orden con sus productos, su anticipo y su fecha de entrega. Todo queda registrado, nada en libretas sueltas.",
  },
  {
    icon: LayoutGrid,
    title: "Tablero Kanban",
    description:
      "Cada pedido avanza de Pendiente a Entregado a la vista de todos. Lo que está en producción, se ve.",
  },
  {
    icon: CreditCard,
    title: "Créditos en semanas",
    description:
      "Cobra en 2, 4, 6 u 8 semanas y el plan se arma solo, con sus abonos y su saldo.",
  },
  {
    icon: Wallet,
    title: "Caja diaria y semanal",
    description:
      "Apertura, movimientos y cierre de caja por día, semana o mes, con el corte claro.",
  },
];

// landingStyles = toda la animación del fondo en un solo <style>.
// - dots-drift: la rejilla de puntos se mueve 28px (una celda) en bucle.
// - glow-pulse: los brillos rosa/cian suben y bajan de intensidad.
// - float-dot: cada punto flotante sube y baja con su propio ritmo
//   (la duración y el retraso se ponen en línea por punto).
const landingStyles = `
@keyframes dots-drift {
  from { background-position: 0 0; }
  to { background-position: 28px 28px; }
}
@keyframes glow-pulse {
  0%, 100% { opacity: 0.45; }
  50% { opacity: 0.8; }
}
@keyframes float-dot {
  0%, 100% { transform: translateY(0); opacity: 0.35; }
  50% { transform: translateY(-14px); opacity: 0.9; }
}
@media (prefers-reduced-motion: reduce) {
  .landing-dots, .landing-glow, .landing-float-dot { animation: none !important; }
}
`;

// Puntos que flotan sobre la rejilla: posición, tamaño, color y ritmo
// propios para que no se muevan todos igual.
const FLOATING_DOTS = [
  {
    left: "8%",
    top: "22%",
    size: 10,
    color: "#FF2E7E",
    duration: "7s",
    delay: "0s",
  },
  {
    left: "16%",
    top: "68%",
    size: 7,
    color: "#00C6FF",
    duration: "9s",
    delay: "1s",
  },
  {
    left: "28%",
    top: "14%",
    size: 6,
    color: "#FFC400",
    duration: "8s",
    delay: "0.5s",
  },
  {
    left: "42%",
    top: "78%",
    size: 9,
    color: "#FF2E7E",
    duration: "10s",
    delay: "2s",
  },
  {
    left: "55%",
    top: "12%",
    size: 7,
    color: "#00C6FF",
    duration: "7.5s",
    delay: "1.5s",
  },
  {
    left: "68%",
    top: "70%",
    size: 10,
    color: "#FFC400",
    duration: "9.5s",
    delay: "0.3s",
  },
  {
    left: "78%",
    top: "24%",
    size: 6,
    color: "#FF2E7E",
    duration: "8.5s",
    delay: "1.2s",
  },
  {
    left: "88%",
    top: "60%",
    size: 8,
    color: "#00C6FF",
    duration: "7s",
    delay: "2.5s",
  },
  {
    left: "92%",
    top: "34%",
    size: 6,
    color: "#FFC400",
    duration: "10.5s",
    delay: "0.8s",
  },
  {
    left: "36%",
    top: "40%",
    size: 5,
    color: "#00C6FF",
    duration: "9s",
    delay: "1.8s",
  },
];
export function BrandingPage() {
  const navigate = useNavigate();
  return (
    <PageTransition>
      <div className="relative min-h-screen overflow-hidden bg-[#16262E] text-white">
        <DotBackground />
        {/* Contenido: por encima del fondo (z-10). */}
        <div className="relative z-10 flex min-h-screen flex-col">
          {/* Barra superior: marca + accesos. */}
          <header className="flex items-center justify-between gap-4 px-5 py-4 sm:px-10">
            <div className="flex items-center gap-2.5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#FF2E7E] shadow-lg shadow-[#FF2E7E]/30">
                <Printer size={20} className="text-white" />
              </span>
              <span className="text-lg font-black tracking-tight">
                A<span className="text-[#FF2E7E]">&amp;</span>B Prints
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                className="text-white hover:bg-white/10"
                onPress={() => navigate("/login")}
              >
                Iniciar sesión
              </Button>
              <Button variant="primary" onPress={() => navigate("/register")}>
                Registrarse
              </Button>
            </div>
          </header>

          {/* Hero: la marca, qué es y a dónde ir. */}
          <main className="flex flex-1 flex-col items-center justify-center gap-8 px-5 py-12 text-center">
            <div className="flex flex-col items-center gap-5">
              <span className="flex size-20 items-center justify-center rounded-3xl bg-[#FF2E7E] shadow-2xl shadow-[#FF2E7E]/40">
                <Printer size={40} className="text-white" />
              </span>
              <h1 className="text-5xl font-black tracking-tight sm:text-7xl">
                A<span className="text-[#FF2E7E]">&amp;</span>B{" "}
                <span className="bg-gradient-to-r from-[#00C6FF] to-[#FFC400] bg-clip-text text-transparent">
                  Prints
                </span>
              </h1>
              <p className="max-w-xl text-lg text-white/70 sm:text-xl">
                Tu taller de impresión, ordenado. Órdenes, caja y créditos en un
                solo lugar.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                size="lg"
                variant="primary"
                onPress={() => navigate("/login")}
              >
                Iniciar sesión
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-white/30 text-white hover:bg-white/10"
                onPress={() => navigate("/register")}
              >
                Crear cuenta
              </Button>
            </div>

            {/* Qué hace el taller, de un vistazo. */}
            <div className="mt-4 grid w-full max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="flex flex-col items-start gap-2 rounded-2xl border border-white/10 bg-white/5 p-4 text-left backdrop-blur-sm"
                >
                  <span className="flex size-9 items-center justify-center rounded-lg bg-white/10">
                    <feature.icon size={18} className="text-[#00C6FF]" />
                  </span>
                  <p className="font-bold">{feature.title}</p>
                  <p className="text-sm text-white/60">{feature.description}</p>
                </div>
              ))}
            </div>
          </main>

          <footer className="px-5 py-4 text-center text-sm text-white/40">
            Hecho para talleres de impresión · A&amp;B Prints
          </footer>
        </div>
      </div>
    </PageTransition>
  );
}
