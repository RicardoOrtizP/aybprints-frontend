// ---------------------------------------------------------------------------
// NewOrderForm = Formulario de Nueva Orden
// Contenido del formulario de alta, para montarse dentro del DialogModal
// del modal global (el modal pone el encabezado; aquí solo va el
// formulario). Validaciones Zod, resumen en vivo, búsqueda de cliente por
// teléfono y artículos con useFieldArray.
//
// A diferencia de la versión anterior, este formulario NO muta ni navega:
// al enviar (válido) llama a onReview con los valores y el resumen, y el
// MODAL es quien muestra la confirmación, manda el POST y enseña el
// recibo. "Cancelar" llama a onClose (cierra el modal).
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  newOrderDefaults,
  newOrderSchema,
  type NewOrderFormValues,
} from "../schemas";
import { type Customer } from "../types";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { computeOrderSummary, type OrderSummary } from "../lib/order-totals";
import { CustomerSection, type PhoneState } from "./CustomerSection";
import { getCustomerByPhone } from "../api";
import type { Product } from "../../inventory/types";
import { fadeUpItem, staggerContainer } from "../../cash/pages/CashPage";
import { OrderItemsSection } from "./OrderItemsSection";
import { PaymentSection } from "./PaymentSection";
import { OrderSummaryCard } from "./OrderSummaryCard";
import { Button } from "@heroui/react";
import { useProducts } from "../../inventory/queries";

interface NewOrderFormProps {
  onClose: () => void;
  onReview: (value: NewOrderFormValues, summary: OrderSummary) => void;
}

export const NewOrderForm = ({ onClose, onReview }: NewOrderFormProps) => {
  // Estado de la búsqueda de cliente por telefono
  const [foundCustomer, setFoundCustomer] = useState<Customer | null>(null);
  const [phoneState, setPhoneState] = useState<PhoneState>("idle");

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<NewOrderFormValues>({
    resolver: zodResolver(newOrderSchema),
    defaultValues: newOrderDefaults,
    mode: "onBlur",
  });

  // useFieldArray = arreglo dinámico de artículos (agregar/quitar).
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  // useWatch, observar valores actuales para el resumend en vivo
  const watched = useWatch({ control });
  const items = watched.items ?? [];

  // Resumen en vivo con el helper compartido (un solo lugar de cálculo).
  const summary = useMemo(
    () =>
      computeOrderSummary({
        items,
        discountType: watched.discountType ?? "SIN_DESCUENTO",
        discountValue: watched.discountValue ?? 0,
        depositPesos: watched.depositPesos ?? 0,
        needsInvoice: watched.needsInvoice ?? false,
      }),
    [
      items,
      watched.discountType,
      watched.discountValue,
      watched.depositPesos,
      watched.needsInvoice,
    ],
  );

  // Método del anticipo por defecto (el usuario lo puede cambiar en
  // PaymentSection): con anticipo, EFECTIVO lo fija solo; con
  // TRANSFERENCIA arranca en Transferencia; a CRÉDITO arranca en
  // Transferencia. Sin anticipo no se pregunta ni se manda. Solo se
  // escribe cuando el valor actual no vale, para no pisar lo elegido.
  const paymentType = watched.paymentType ?? "EFECTIVO";
  const depositPesos = watched.depositPesos ?? 0;
  const depositMethod = watched.depositMethod;
  useEffect(() => {
    if (depositPesos <= 0) return;
    if (paymentType === "EFECTIVO" && depositMethod !== "EFECTIVO") {
      setValue("depositMethod", "EFECTIVO", { shouldValidate: true });
    } else if (
      paymentType === "TRANSFERENCIA" &&
      depositMethod !== "TRANSFERENCIA" &&
      depositMethod !== "DEPOSITO"
    ) {
      setValue("depositMethod", "TRANSFERENCIA", { shouldValidate: true });
    } else if (paymentType === "CREDITO" && !depositMethod) {
      setValue("depositMethod", "TRANSFERENCIA", { shouldValidate: true });
    }
  }, [paymentType, depositPesos, depositMethod, setValue]);

  // lastLookupPhoneRef = último teléfono buscado: evita buscar dos veces
  // el mismo número (el debounce y el blur pueden coincidir).
  const lastLookupPhoneRef = useRef("");
  // lookupRequestIdRef = id de la última búsqueda lanzada: si una
  // respuesta lenta llega después de una búsqueda más reciente, se ignora
  // (sin esto, el banner podría mostrar el cliente del número viejo).
  const lookupRequestIdRef = useRef(0);

  // lookupPhone = buscarClientePorTelefono: consulta GET /customers/by-phone
  // para reutilizar un cliente existente. Es el único punto de entrada:
  // lo llaman el debounce (al dejar de escribir) y el blur (al salir del
  // campo). Con menos de 8 dígitos no busca y limpia el banner anterior.
  const lookupPhone = useCallback(async (phone: string) => {
    const clean = phone.trim();
    if (clean.length < 8) {
      lastLookupPhoneRef.current = "";
      setPhoneState("idle");
      setFoundCustomer(null);
      return;
    }
    if (clean === lastLookupPhoneRef.current) return; // ya se buscó este número
    lastLookupPhoneRef.current = clean;
    const requestId = ++lookupRequestIdRef.current;
    setPhoneState("checking");
    try {
      const customer = await getCustomerByPhone(clean);
      if (requestId !== lookupRequestIdRef.current) return; // llegó otra búsqueda después
      if (customer) {
        setFoundCustomer(customer);
        setPhoneState("found");
      } else {
        setFoundCustomer(null);
        setPhoneState("new");
      }
    } catch {
      // Si la búsqueda falla, se trata como cliente nuevo (no se bloquea).
      if (requestId !== lookupRequestIdRef.current) return; // llegó otra búsqueda después
      setFoundCustomer(null);
      setPhoneState("new");
    }
  }, []);

  // lookupDebounce = búsqueda al dejar de escribir: 500 ms después de la
  // última tecla se busca el teléfono, sin esperar a salir del campo.
  // Antes el lookup solo vivía en el onBlur del FormField, así que si el
  // usuario escribía el número y se quedaba en el campo, no pasaba nada.
  // El blur sigue existiendo como atajo inmediato; lookupPhone ignora el
  // número si ya se buscó, así no se dispara dos veces.
  const phone = watched.phone ?? "";
  useEffect(() => {
    const clean = phone.trim();
    if (clean.length < 8) {
      // Número incompleto: se esconde el banner del número anterior.
      lastLookupPhoneRef.current = "";
      setPhoneState("idle");
      setFoundCustomer(null);
      return;
    }
    const timer = setTimeout(() => void lookupPhone(clean), 500);
    return () => clearTimeout(timer);
  }, [phone, lookupPhone]);

  // useFoundCustomer = usarClienteEncontrado: autocompleta nombre y guarda su id.
  const useFoundCustomer = () => {
    if (!foundCustomer) return;
    setValue("name", foundCustomer.name, { shouldValidate: true });
    setValue("customerId", foundCustomer.id);
  };

  // onSubmit = alEnviar: el formulario ya validó con zod; pasa los valores
  // y el resumen al modal para la confirmación (aquí NO se manda el POST).
  const onSubmit = (values: NewOrderFormValues) => {
    onReview(values, summary);
  };

  // Catalogo para el select de producto de cada articulo
  const { data: productsPage } = useProducts({ isActive: true });
  const products = productsPage?.data ?? [];
  return (
    <form id="new-order-form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-4"
      >
        <motion.div variants={fadeUpItem}>
          <CustomerSection
            control={control}
            errors={errors}
            phoneState={phoneState}
            foundCustomer={foundCustomer}
            onLookupPhone={lookupPhone}
            onUseFoundCustomer={useFoundCustomer}
          />
        </motion.div>

        <motion.div variants={fadeUpItem}>
          <OrderItemsSection
            control={control}
            errors={errors}
            fields={fields}
            append={append}
            remove={remove}
            products={products}
            watchedItems={items}
            setValue={setValue}
          />
        </motion.div>

        <motion.div variants={fadeUpItem}>
          <PaymentSection
            control={control}
            errors={errors}
            paymentType={watched.paymentType ?? "EFECTIVO"}
            discountType={watched.discountType ?? "SIN_DESCUENTO"}
            needsInvoice={watched.needsInvoice ?? false}
            depositPesos={watched.depositPesos ?? 0}
            setValue={setValue}
          />
        </motion.div>

        <motion.div variants={fadeUpItem}>
          <OrderSummaryCard
            summary={summary}
            needsInvoice={watched.needsInvoice ?? false}
          />
        </motion.div>

        <motion.div variants={fadeUpItem} className="flex gap-2">
          <Button type="submit" variant="primary" className="flex-1">
            Revisar orden
          </Button>
          <Button variant="secondary" onPress={onClose}>
            Cancelar
          </Button>
        </motion.div>
      </motion.div>
    </form>
  );
};
