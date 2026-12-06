import { AuthLayout } from "../../../components/layout/AuthLayout";
import { PageTransition } from "../../../components/PageTransition";
import { RegisterForm } from "../components/RegisterForm";

export const RegisterPage = () => {
  return (
    <AuthLayout>
      <PageTransition>
        <RegisterForm />
      </PageTransition>
    </AuthLayout>
  );
};
