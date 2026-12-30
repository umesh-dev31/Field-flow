import { signupAction } from "@/actions/auth";
import { AuthForm } from "@/components/auth/auth-form";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  return <AuthForm mode="signup" action={signupAction} />;
}
