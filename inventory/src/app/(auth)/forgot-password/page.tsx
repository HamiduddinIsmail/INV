import Link from "next/link";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md">
        <CardTitle>Reset your password</CardTitle>
        <CardContent className="mt-4 space-y-4">
          <p className="text-sm text-slate-500">
            Enter the email tied to your account and we’ll send a secure reset link.
          </p>
          <ForgotPasswordForm />
          <p className="text-center text-sm text-slate-500">
            Remembered it?{" "}
            <Link href="/login" className="text-blue-600">
              Back to login
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}


