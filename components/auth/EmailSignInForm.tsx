"use client";

import { type FormEvent, startTransition, useActionState } from "react";
import { type SignInState, signInWithEmail } from "@/lib/actions/auth";

export function EmailSignInForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signInWithEmail, {});
  // Not the form `action` prop: that resets the form, clearing the email after an error.
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };
  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <div className="space-y-1">
        <label htmlFor="email" className="font-bold">
          البريد الإلكتروني
        </label>
        <input
          id="email"
          name="email"
          type="email"
          dir="ltr"
          autoComplete="email"
          inputMode="email"
          required
          aria-invalid={Boolean(state.error)}
          aria-describedby={state.error ? "email-error" : undefined}
          className="w-full rounded-md border border-line bg-surface p-3 text-start"
        />
      </div>
      {state.error ? (
        <p id="email-error" role="alert" className="rounded-md bg-bad-soft px-4 py-2 text-bad">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-brand px-4 py-3 font-bold text-white hover:bg-brand-strong disabled:opacity-70"
      >
        {pending ? "جارٍ الإرسال…" : "أرسل رابط الدخول"}
      </button>
    </form>
  );
}
