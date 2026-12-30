import { motion } from "framer-motion";
import { PageTransition } from "../../../components/PageTransition";
import { PageHeader } from "../../../components/ui/PageHeader";
import { useCurrentCashSession } from "../queries";
import { expectedCash } from "../types";
import { formatDateTime, formatMoney } from "../../../lib/format";
import {
  Banknote,
  CreditCardX,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";

import type { Variants } from "framer-motion";
import { Button, Card } from "@heroui/react";
import { EmptyState } from "../../../components/ui/EmptyState";
import { CashMovementForm } from "../components/CashMovementForm";
import { useState, type ReactNode } from "react";
import { OpenCashDialogForm } from "../components/OpenCashDialogForm";
import { CloseCashDialogForm } from "../components/CloseCashDialogForm";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { Link } from "react-router-dom";
import { BankMethodKpis } from "../components/BankMethodKpis";
import { CashMovementsTabs } from "../components/CashMovementsTab";

// staggerContainer = contenedorEscalonado: el padre que retrasa la entrada
// de cada hijo. `staggerChildren: 0.05` = cada hijo entra 0.05 s despues
// del anterior, para que la lista aparezca en cascada y no de golpe.
export const staggerContainer: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.05 },
  },
};

// fadeUpItem = elementoConFundido: cada hijo entra invisible (opacity 0)
// y 12 px mas abajo, y termina visible (opacity 1) en su sitio (y 0),
// en 0.3 s con salida suave (`easeOut`).
export const fadeUpItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
};

export const CashPage = () => {
  const { data: session, isLoading, isError } = useCurrentCashSession();

  const [openCashOpen, setOpenCashOpen] = useState(false);
  const [openCashClose, setOpenCashClose] = useState(false);

  const [closeExpectedCents, setCloseExpectedCents] = useState(0);

  const expected =
    session && session.status === "ABIERTA" ? expectedCash(session) : 0;

  let content: ReactNode;

  if (isLoading) {
    content = (
      <PageTransition>
        <div
          className="flex animate-pulse flex-col gap-4"
          aria-label="Cargando caja"
        >
          <div className="h-8 w-40 rounded bg-slate-200 dark:bg-zinc-900" />
          <div className="h-4 w-64 rounded bg-slate-200 dark:bg-zinc-900" />
          <div className="grid gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-20 rounded-xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
              />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="h-56 rounded-xl border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
            <div className="h-56 rounded-xl border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
          </div>
        </div>
      </PageTransition>
    );
  } else if (isError) {
    content = (
      <p className="text-red-600 dark:text-red-400">
        No se pudo cargar la caja.
      </p>
    );
  } else if (!session || session.status !== "ABIERTA") {
    content = (
      <PageTransition>
        <PageHeader
          title="Caja"
          subtitle="No hay ninguna caja abierta el día de hoy."
          kpis={[]}
          actions={<Link to="/cash-history">Ver historial</Link>}
        />
        <motion.div
          initial="hidden"
          animate="show"
          className="flex flex-col gap-4"
        >
          <EmptyState
            icon={Wallet}
            title="No hay ninguna caja abierta el día de hoy"
            description="Abre la caja para registrar los movimientos del día."
            action={
              <Button
                variant="primary"
                className="dark:border-slate-200! px-10 mt-5"
                onClick={() => setOpenCashOpen(true)}
              >
                Abrir caja
              </Button>
            }
          />
        </motion.div>
      </PageTransition>
    );
  } else {
    const cashMovements = session?.movements.filter(
      (m) => m.paymentMethod === null || m.paymentMethod === "EFECTIVO",
    );
    const ingresos = cashMovements
      .filter((m) => m.type === "INGRESO")
      .reduce((a, m) => a + m.amountCents, 0);
    const gastos = cashMovements
      .filter((m) => m.type === "GASTO")
      .reduce((a, m) => a + m.amountCents, 0);

    content = (
      <PageTransition>
        <div className="flex flex-col gap-4">
          <PageHeader
            title="Caja"
            subtitle={`Abierta el ${formatDateTime(session.openedAt)} • ${0 /*session.movements.length*/} movimiento(s) hoy`}
            kpis={[
              {
                label: "Apertura",
                value: formatMoney(session.openingCents),
                icon: Banknote,
                tone: "default",
              },
              {
                label: "Ingresos en efectivo",
                value: formatMoney(ingresos),
                icon: TrendingUp,
                tone: "green",
              },
              {
                label: "Gastos en efectivo",
                value: formatMoney(gastos),
                icon: TrendingDown,
                tone: "magenta",
              },
              {
                label: "Esperado en caja",
                value: formatMoney(expected),
                icon: Wallet,
                tone: "cyan",
              },
            ]}
            actions={
              <Button
                variant="danger"
                size="md"
                className="mt-4"
                onClick={() => {
                  setCloseExpectedCents(expected);
                  setOpenCashClose(true);
                }}
              >
                <CreditCardX />
                Cerrar Caja
              </Button>
            }
          />
          <motion.div variants={fadeUpItem}>
            <BankMethodKpis movements={session.movements} />
          </motion.div>
          <div className="grid gap-4 lg:grid-cols-2">
            <motion.div variants={fadeUpItem}>
              <CashMovementForm />
            </motion.div>
            <motion.div variants={fadeUpItem}>
              <CashMovementsTabs movements={session.movements} />
              {/* <div className="w-full border border-slate-200 dark:border-zinc-900 rounded-xl bg-white dark:bg-zinc-900/50">
                <Card.Header className="px-6 py-5 font-semibold dark:text-slate-100">
                  Movimientos del día
                </Card.Header>
                <Card.Content className="px-6 pb-6">
                  {session.movements.length === 0 ? (
                    <EmptyState
                      icon={Wallet}
                      title="Aún no hay movimientos."
                      description="Registra un ingreso o un gasto."
                    />
                  ) : (
                    <motion.div
                      variants={staggerContainer}
                      initial="hidden"
                      animate="show"
                      className="flex flex-col gap-2 max-h-80 overflow-y-scroll"
                    >
                      {session.movements.map((m) => (
                        <motion.div
                          key={m.id}
                          variants={fadeUpItem}
                          className="flex items-center justify-between border-b border-slate-100 pb-2 text-sm last:border-0 dark:border-zinc-800"
                        >
                          <div>
                            <p className="font-medium text-zinc-900 dark:text-slate-200">
                              {m.concept}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {formatDateTime(m.createdAt)}
                            </p>
                          </div>
                          <span
                            className={
                              m.type === "INGRESO"
                                ? "font-semibold text-green-700 dark:text-green-400"
                                : "font-semibold text-red-700 dark:text-red-400"
                            }
                          >
                            {m.type === "INGRESO" ? "+" : "-"}{" "}
                            {formatMoney(m.amountCents)}
                          </span>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </Card.Content>
              </div> */}
            </motion.div>
          </div>
        </div>
      </PageTransition>
    );
  }

  return (
    <>
      {content}
      <OpenCashDialogForm
        isOpen={openCashOpen}
        onOpenChange={setOpenCashOpen}
      />
      <CloseCashDialogForm
        isOpen={openCashClose}
        onOpenChange={setOpenCashClose}
        expectedCents={closeExpectedCents}
      />
    </>
  );
};
