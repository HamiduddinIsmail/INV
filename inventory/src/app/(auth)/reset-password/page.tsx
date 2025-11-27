import Link from "next/link";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md">
        <CardTitle>Choose a new password</CardTitle>
        <CardContent className="mt-4 space-y-4">
          <ResetPasswordForm />
          <p className="text-center text-sm text-slate-500">
            All set?{" "}
            <Link href="/login" className="text-blue-600">
              Return to login
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}


