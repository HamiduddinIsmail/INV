import Link from "next/link";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { Card, CardContent, CardTitle } from "@/components/ui/card";

export default function RegisterPage() {
  return (
    <div
      className="relative flex min-h-screen items-center justify-center bg-cover bg-center bg-no-repeat px-4"
      style={{
        backgroundImage: "url('/login-bg.webp')",
      }}
    >
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />

      <Card className="relative z-10 w-full max-w-md bg-white/95">
        <CardTitle>Create tenant</CardTitle>
        <CardContent className="mt-4 space-y-4">
          <RegisterForm />
          <p className="text-center text-sm text-slate-500">
            Already onboard?{" "}
            <Link href="/login" className="text-blue-600">
              Log in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}


