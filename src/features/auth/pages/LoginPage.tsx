import { AuthLayout } from "../../../components/layout/AuthLayout";
import { PageTransition } from "../../../components/PageTransition";
import { LoginForm } from "../components/LoginForm";

export const LoginPage = () => {
  return (
    <AuthLayout>
      <PageTransition>
        <LoginForm />
      </PageTransition>
    </AuthLayout>
  );
};
