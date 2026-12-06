import { Spinner } from "@heroui/react";

interface LoaderProps {
  title?: string;
  description?: string;
}

export const Loader = ({ title = "Cargando...", description }: LoaderProps) => {
  return (
    <div className="flex flex-col items-center justify-center gap-3 text-center">
      <Spinner size="xl" color="accent" />
      <p className="text-base font-semibold">{title}</p>
      {description ? (
        <p className="mt-1 text-sm text-muted">{description}</p>
      ) : null}
    </div>
  );
};

export const PageLoader = ({ title, description }: LoaderProps) => {
  return (
    <div className="flex min-h-screen items-center justify-center p-8">
      <Loader title={title} description={description} />
    </div>
  );
};
