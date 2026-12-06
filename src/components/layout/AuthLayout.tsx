import { Printer } from "lucide-react";
import type { ReactNode } from "react";
import { DotBackground } from "../ui/DotBackground";

// export const AuthLayout = ({ children }: { children: ReactNode }) => {
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600 flex items-center justify-center p-4">
//       <div className="w-full max-w-5xl grid md:grid-cols-2 overflow-hidden rounded-3xl bg-white shadow-2xl">
//         <div className="hidden md:flex flex-col justify-between bg-slate-900 p-10 text-white">
//           <div>
//             <p className="text-sm font-semibold tracking-widest text-violet-300">
//               Dev App
//             </p>
//             <h1 className="mt-6 text-4xl font-bold leading-tight">
//               Tu trabajo,
//               <br />
//               en un solo lugar
//             </h1>
//             <p className="mt-4 text-slate-300">
//               Inicia sesión para ver tus tareas, o crea tu cuenta.
//             </p>
//           </div>
//         </div>
//         <div className="p-6 sm:p-10">{children}</div>
//       </div>
//     </div>
//   );
// };

export const AuthLayout = ({ children }: { children: ReactNode }) => (
  <div className="relative min-h-screen overflow-hidden bg-[#16262E] text-white">
    <DotBackground />

    <div className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-4 p-4">
      {/* Marca compacta: solo en móvil, el panel grande ya la trae. */}
      <div className="flex items-center gap-2.5 md:hidden">
        <span className="flex size-10 items-center justify-center rounded-xl bg-[#FF2E7E] shadow-lg shadow-[#FF2E7E]/30">
          <Printer size={20} className="text-white" />
        </span>
        <span className="text-lg font-black tracking-tight">
          A<span className="text-[#FF2E7E]">&amp;</span>B Prints
        </span>
      </div>

      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl shadow-2xl md:grid-cols-2">
        {/* Panel de marca: solo en escritorio. */}
        <div className="hidden flex-col justify-between bg-[#0F1D24] p-10 text-white md:flex">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#FF2E7E] shadow-lg shadow-[#FF2E7E]/30">
                <Printer size={20} className="text-white" />
              </span>
              <span className="text-lg font-black tracking-tight">
                A<span className="text-[#FF2E7E]">&amp;</span>B Prints
              </span>
            </div>
            <h1 className="mt-8 text-4xl font-black leading-tight">
              Tu taller de impresión,
              <br />
              <span className="bg-gradient-to-r from-[#00C6FF] to-[#FFC400] bg-clip-text text-transparent">
                ordenado.
              </span>
            </h1>
            <p className="mt-4 text-white/70">
              Inicia sesión para ver tus órdenes, o crea tu cuenta en menos de
              un minuto. Tu sesión se restaura sola con el refresh token.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs">
              Órdenes
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs">
              Inventario
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs">
              Caja
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs">
              Créditos
            </span>
          </div>
        </div>

        {/* El formulario (login, registro, etc.) va aquí, sin cambios. */}
        <div className="bg-white p-6 text-slate-900 sm:p-10 dark:bg-[#1E323D] dark:text-white">
          {children}
        </div>
      </div>

      <p className="text-sm text-white/40">
        Hecho para talleres de impresión · A&amp;B Prints
      </p>
    </div>
  </div>
);
