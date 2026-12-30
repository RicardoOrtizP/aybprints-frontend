/**
 * Imprime un HTML aislado en un iframe, sin heredar estilos del modal,
 * Tailwind ni reglas globales @media print de la aplicación.
 *
 * El HTML se produce desde React (renderToStaticMarkup), por lo que el
 * contenido proporcionado por el usuario está escapado.
 */
const receiptStyles = `
  @page { size: auto; margin: 3mm; }
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; color: #111; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; line-height: 1.4; }
  .receipt-paper { width: 72mm; max-width: 100%; margin: 0; padding: 0; background: white; color: black; overflow-wrap: anywhere; }
  .receipt-paper p, .receipt-paper h2, .receipt-paper h3, .receipt-paper h4 { margin: 0; }
  .receipt-center { text-align: center; }
  .receipt-business-name { font-size: 17px; font-weight: 800; }
  .receipt-title { margin-top: 7px !important; font-size: 11px; font-weight: 700; }
  .receipt-demo { margin-top: 5px !important; font-size: 10px; font-weight: 800; }
  .receipt-header { padding-bottom: 9px; }
  .receipt-section { padding: 9px 0; border-top: 1px dashed #222; }
  .receipt-section-title { margin-bottom: 6px !important; font-weight: 800; }
  .receipt-item { margin-bottom: 8px; break-inside: avoid; page-break-inside: avoid; }
  .receipt-item:last-child { margin-bottom: 0; }
  .receipt-item-name { font-weight: 700; }
  .receipt-muted { font-size: 10px; color: #333; }
  .receipt-line { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  .receipt-line > :last-child { text-align: right; white-space: nowrap; }
  .receipt-strong { font-weight: 800; }
  .receipt-total { margin-top: 5px; padding-top: 5px; border-top: 1px solid #333; font-size: 13px; }
  .receipt-balance { margin-top: 4px; font-size: 12px; }
  .receipt-footer { padding-top: 10px; border-top: 1px dashed #222; }
  .receipt-footer p:last-child { margin-top: 6px; font-size: 9px; }
  .receipt-center { text-align: center; }
`;

export function printReceiptHtml(
  receiptHtml: string,
  fileName = "recibo-pedido",
): void {
  const safeName = fileName.replace(/[^a-zA-Z0-9-]/g, "_");
  const iframe = document.createElement("iframe");

  Object.assign(iframe.style, {
    position: "fixed",
    left: "-10000px",
    top: "0",
    width: "80mm",
    height: "600px",
    border: "0",
  });

  iframe.setAttribute("title", "Impresión de recibo");

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    iframe.remove();
  };

  // Respaldo para navegadores que no dispara
  const timeout = window.setTimeout(cleanup, 60_000);

  iframe.addEventListener(
    "load",
    () => {
      const printWindow = iframe.contentWindow;
      if (!printWindow) {
        window.clearTimeout(timeout);
        cleanup();
        return;
      }

      printWindow.addEventListener(
        "afterprint",
        () => {
          window.clearTimeout(timeout);
          window.setTimeout(cleanup, 300);
        },
        { once: true },
      );

      printWindow.focus();
      printWindow.print();
    },
    { once: true },
  );

  iframe.srcdoc = `<!doctype html>
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>${safeName}</title>
        <style>${receiptStyles}</style>
      </head>
      <body>${receiptHtml}</body>
    </html>`;

  document.body.appendChild(iframe);
}
