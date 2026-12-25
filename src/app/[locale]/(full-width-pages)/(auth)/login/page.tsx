'use client';

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { LoaderCircle, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && data.authenticated) router.replace("/");
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : "ورود ناموفق بود. لطفاً دوباره تلاش کنید.");
      }
      window.location.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ورود ناموفق بود. لطفاً دوباره تلاش کنید.");
      setBusy(false);
    }
  };

  if (checking) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <LoaderCircle className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-md">
      <div className="mb-8 flex flex-col items-center text-center lg:items-start lg:text-start">
        <Image
          width={160}
          height={44}
          src="/images/logo-aca.svg"
          alt="آذین چاپ البرز"
          className="mb-6 dark:hidden"
          style={{ width: "auto", height: "auto" }}
        />
        <Image
          width={160}
          height={44}
          src="/images/logo-aca-white.svg"
          alt="آذین چاپ البرز"
          className="mb-6 hidden dark:block"
          style={{ width: "auto", height: "auto" }}
        />
        <h1 className="text-2xl font-semibold text-gray-800 dark:text-white/90">
          ورود به پنل مدیریت
        </h1>
        <p className="mt-2 text-sm leading-7 text-gray-500 dark:text-gray-400">
          برای ورود به پنل مدیریت آذین چاپ، اطلاعات حساب کاربری خود را وارد کنید.
        </p>
      </div>

      <div className="space-y-5">
        <Field>
          <FieldLabel htmlFor="admin-email">ایمیل مدیر</FieldLabel>
          <Input
            id="admin-email"
            type="email"
            autoComplete="username"
            required
            dir="ltr"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@example.com"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="admin-password">رمز عبور</FieldLabel>
          <Input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            required
            dir="ltr"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
          />
        </Field>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400"
          >
            {error}
          </p>
        )}

        <Button type="submit" disabled={busy} className="w-full">
          {busy ? (
            <LoaderCircle className="animate-spin" size={16} />
          ) : (
            <ShieldCheck size={16} />
          )}
          ورود امن به پنل
        </Button>
      </div>

      <p className="mt-7 text-center text-xs text-gray-400 lg:text-start">
        دسترسی فقط برای کاربران مجاز است.
      </p>
    </form>
  );
}
