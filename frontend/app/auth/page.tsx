"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Sparkles, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiFetch, ApiError } from "@/lib/api";
import type { User } from "@/types/workspace";

export default function AuthPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register state
  const [fullName, setFullName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function checkSession() {
      try {
        const me = await apiFetch<User>("/api/auth/me");
        if (!cancelled) setUser(me);
      } catch (err) {
        if (!cancelled && !(err instanceof ApiError && err.status === 401)) {
          setError("Could not reach the backend server.");
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    }
    checkSession();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const signedIn = await apiFetch<User>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      setUser(signedIn);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await apiFetch<User>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: registerEmail.trim(),
          password: registerPassword,
        }),
      });
      setUser(created);
      router.push("/");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create account."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch<void>("/api/auth/logout", { method: "POST" });
      setUser(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign out.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto py-8 space-y-6">
      <div className="text-center space-y-1">
        <div className="inline-flex items-center gap-2 text-blue-600 font-semibold text-sm">
          <Sparkles className="h-4 w-4" />
          Expert Assistant Account
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          {user ? "Your Account" : "Welcome Back"}
        </h1>
        <p className="text-sm text-slate-600">
          {user
            ? "Your HttpOnly session cookie is active."
            : "Sign in or create an account to sync tasks, notes, and events."}
        </p>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
          {error}
        </p>
      )}

      {checking ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-slate-500">
            Checking session...
          </CardContent>
        </Card>
      ) : user ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <UserIcon className="h-4 w-4 text-blue-600" />
              Signed In
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-slate-50 border p-3 text-sm space-y-1">
              <p className="font-medium text-slate-900">{user.full_name}</p>
              <p className="text-slate-600">{user.email}</p>
            </div>
            <div className="flex gap-2">
              <Button
                className="flex-1"
                nativeButton={false}
                render={<Link href="/" />}
              >
                Go to Dashboard
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleLogout}
                disabled={submitting}
                className="gap-1.5"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-4">
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="login">Sign In</TabsTrigger>
                <TabsTrigger value="register">Create Account</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="login-email"
                      className="text-xs font-medium text-slate-700"
                    >
                      Email
                    </label>
                    <Input
                      id="login-email"
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="login-password"
                      className="text-xs font-medium text-slate-700"
                    >
                      Password
                    </label>
                    <Input
                      id="login-password"
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full"
                  >
                    {submitting ? "Signing in..." : "Sign In"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register">
                <form onSubmit={handleRegister} className="space-y-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="reg-name"
                      className="text-xs font-medium text-slate-700"
                    >
                      Full Name
                    </label>
                    <Input
                      id="reg-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your name"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="reg-email"
                      className="text-xs font-medium text-slate-700"
                    >
                      Email
                    </label>
                    <Input
                      id="reg-email"
                      type="email"
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="reg-password"
                      className="text-xs font-medium text-slate-700"
                    >
                      Password (min 8 characters)
                    </label>
                    <Input
                      id="reg-password"
                      type="password"
                      minLength={8}
                      value={registerPassword}
                      onChange={(e) => setRegisterPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full"
                  >
                    {submitting ? "Creating account..." : "Create Account"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
