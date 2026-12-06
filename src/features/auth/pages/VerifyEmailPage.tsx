import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button, Input, Label, TextField } from "@heroui/react";
import { CheckCircle2, XCircle } from "lucide-react";
import { useResendVerification, useVerifyEmail } from "../mutations";
import { getApiErrorMessage } from "../../../lib/api-error";
import { AuthLayout } from "../../../components/layout/AuthLayout";

export const VerifyEmailPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") ?? "";
  const verifyMutation = useVerifyEmail();
  const resendMutation = useResendVerification();
  const [resendEmail, setResendEmail] = useState("");
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!token || attemptedRef.current) return;
    attemptedRef.current = true;
    verifyMutation.mutate(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthLayout>
      <div className="flex flex-col items-center gap-4 p-8 text-center">
        {!token && (
          <>
            <XCircle size={48} className="text-red-600" />
            <h2 className="text-2xl font-bold">Enlace incompleto</h2>
            <p className="text-sm text-muted">
              Este enlace no trae el token de verificación. Abre el enlace tal
              como llegó a tu correo o pide uno nuevo.
            </p>
          </>
        )}

        {token && verifyMutation.isPending && (
          <>
            <h2 className="text-2xl font-bold">Verificando tu correo…</h2>
            <p className="text-sm text-muted">Esto tarda solo un momento.</p>
          </>
        )}

        {token && verifyMutation.isSuccess && (
          <>
            <CheckCircle2 size={48} className="text-green-600" />
            <h2 className="text-2xl font-bold">Correo verificado</h2>
            <p className="text-sm text-muted">{verifyMutation.data.message}</p>
            <Button
              variant="primary"
              size="lg"
              className="w-full font-semibold"
              onPress={() => navigate("/login", { replace: true })}
            >
              Ir a iniciar sesión
            </Button>
          </>
        )}

        {token && verifyMutation.isError && (
          <>
            <XCircle size={48} className="text-red-600" />
            <h2 className="text-2xl font-bold">No se pudo verificar</h2>
            <p className="text-sm text-muted">
              {getApiErrorMessage(verifyMutation.error)}
            </p>
            <div className="flex w-full flex-col gap-2">
              <TextField
                name="resendEmail"
                value={resendEmail}
                onChange={setResendEmail}
                className="flex flex-col gap-1.5 text-left"
              >
                <Label>Correo electrónico</Label>
                <Input type="email" placeholder="tu@correo.com" />
              </TextField>
              <Button
                variant="primary"
                size="lg"
                isPending={resendMutation.isPending}
                isDisabled={!resendEmail.trim() || resendMutation.isSuccess}
                className="w-full font-semibold"
                onPress={() => resendMutation.mutate(resendEmail.trim())}
              >
                {resendMutation.isSuccess
                  ? "Enlace reenviado"
                  : "Pedir otro enlace"}
              </Button>
            </div>
            <Button variant="ghost" onPress={() => navigate("/login")}>
              Iniciar sesión
            </Button>
          </>
        )}
      </div>
    </AuthLayout>
  );
};
