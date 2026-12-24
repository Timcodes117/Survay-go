import { RedirectIfAuthenticated } from "@/components/auth/require-auth";
import { SignInFlow } from "@/components/auth/sign-in-flow";

export default function LoginPage() {
  return (
    <RedirectIfAuthenticated>
      <SignInFlow />
    </RedirectIfAuthenticated>
  );
}
