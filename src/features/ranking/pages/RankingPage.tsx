import { useState } from "react";
import { motion } from "framer-motion";
import {
  daysAgoInputDate,
  formatMoney,
  todayInputDate,
} from "../../../lib/format";
import { useItemsRanking } from "../../orders/queries";
import { PageTransition } from "../../../components/PageTransition";
import { PageHeader } from "../../../components/ui/PageHeader";
import { Boxes, Trophy, Wallet } from "lucide-react";
import {
  Input,
  Label,
  TextField,
  Select,
  ListBox,
  Button,
} from "@heroui/react";
import { EmptyState } from "../../../components/ui/EmptyState";
import { fadeUpItem, staggerContainer } from "../../cash/pages/CashPage";

const RANK_CLASSES: Record<number, string> = {
  1: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  2: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
  3: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
};

const TOP_OPTIONS = [5, 10, 20];

export const RankingPage = () => {
  const [from, setFrom] = useState(daysAgoInputDate(30));
  const [to, setTo] = useState(todayInputDate());
  const [limit, setLimit] = useState(10);
  const { data, isLoading, isError } = useItemsRanking(
    from,
    to,
    limit /*, true*/,
  );

  const maxQuantity = Math.max(1, ...(data ?? []).map((r) => r.quantity));
  const totalUnidades = (data ?? []).reduce((a, r) => a + r.quantity, 0);
  const totalSubtotal = (data ?? []).reduce((a, r) => a + r.subtotalCents, 0);
  return (
    <PageTransition>
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Artículos más solicitados"
          subtitle="Ranking de artículos personalizados (campo abierto, sin catálogo) por cantidad pedida en el rango de fechas elegido."
          kpis={[
            {
              label: "Artículos en el ranking",
              value: data ? String(data.length) : "—",
              icon: Trophy,
              tone: "default",
            },
            {
              label: "Unidades pedidas",
              value: data ? String(totalUnidades) : "—",
              icon: Boxes,
              tone: "cyan",
            },
            {
              label: "Subtotal del ranking",
              value: data ? formatMoney(totalSubtotal) : "—",
              icon: Wallet,
              tone: "green",
            },
          ]}
        />

        <div className="flex flex-wrap gap-2">
          <TextField
            name="from"
            value={from}
            onChange={setFrom}
            className="flex w-48 flex-col gap-1.5"
          >
            <Label>Desde</Label>
            <Input type="date" />
          </TextField>
          <TextField
            name="to"
            value={to}
            onChange={setTo}
            className="flex w-48 flex-col gap-1.5"
          >
            <Label>Hasta</Label>
            <Input type="date" />
          </TextField>
          <Select.Root
            name="top"
            aria-label="Cantidad de artículos"
            selectedKey={String(limit)}
            onSelectionChange={(key) => setLimit(Number(key ?? 10))}
            className="flex w-32 flex-col gap-1.5"
          >
            <Label>Top</Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {TOP_OPTIONS.map((n) => (
                  <ListBox.Item
                    key={String(n)}
                    id={String(n)}
                    textValue={`Top ${n}`}
                  >
                    Top {n}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select.Root>
        </div>

        {isLoading && (
          <div
            className="flex animate-pulse flex-col gap-3"
            aria-label="Cargando ranking"
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
                <div className="mt-3 h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        )}
        {isError && (
          <p className="text-red-600 dark:text-red-400">
            No se pudo cargar el ranking.
          </p>
        )}
        {!isLoading && !isError && (!data || data.length === 0) && (
          <EmptyState
            icon={Trophy}
            title="No hay artículos en ese rango de fechas"
            description="Prueba con un rango más amplio o con otro top."
          />
        )}

        {!isLoading && !isError && data && data.length > 0 && (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="show"
            className="flex flex-col gap-3"
          >
            {data.map((r, i) => (
              <motion.div
                key={r.name}
                variants={fadeUpItem}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 font-semibold dark:text-slate-200">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${RANK_CLASSES[i + 1] ?? "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}
                    >
                      {i + 1}
                    </span>
                    {r.name}
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {r.quantity} uds. • {r.ordersCount} orden(es) •{" "}
                    {formatMoney(r.subtotalCents)}
                  </p>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-500 dark:bg-blue-400"
                    style={{
                      width: `${Math.round((r.quantity / maxQuantity) * 100)}%`,
                    }}
                  />
                </div>
              </motion.div>
            ))}
            <motion.div variants={fadeUpItem}>
              <Button
                variant="primary"
                className="self-start"
                onPress={() => {
                  setFrom(daysAgoInputDate(30));
                  setTo(todayInputDate());
                }}
              >
                Últimos 30 días
              </Button>
            </motion.div>
          </motion.div>
        )}
      </div>
    </PageTransition>
  );
};
