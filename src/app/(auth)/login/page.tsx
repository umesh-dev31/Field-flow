import { loginAction } from "@/actions/auth";
import { AuthForm } from "@/components/auth/auth-form";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  account_disabled: "Your account is currently deactivated. Contact an admin.",
  auth_callback_failed:
    "Email verification link expired or was invalid. Try signing in again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const nextParam =
    typeof params.next === "string" ? params.next : undefined;
  const errorKey =
    typeof params.error === "string" ? params.error : undefined;
  const initialError = errorKey ? ERROR_MESSAGES[errorKey] : undefined;

  return (
    <AuthForm
      mode="login"
      action={loginAction}
      nextPath={nextParam}
      initialError={initialError}
    />
  );
}
