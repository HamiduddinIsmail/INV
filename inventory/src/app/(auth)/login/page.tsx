import Link from "next/link";
import { LoginForm } from "@/components/auth/LoginForm";
import { Card, CardContent, CardTitle } from "@/components/ui/card";

export default function LoginPage() {
  return (
    <div 
      className="flex min-h-screen items-center justify-center px-4 relative bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: "url('/login-bg.webp')",
      }}
    >
      {/* Login Form */}
      <Card className="w-full max-w-md relative z-10 bg-white/97">
        <CardTitle>Welcome back</CardTitle>
        <CardContent className="mt-4 space-y-4">
          <LoginForm />
          <p className="text-center text-sm text-slate-500">
            Need an account?{" "}
            <Link href="/register" className="text-blue-600">
              Register
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}


