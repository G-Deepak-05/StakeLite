"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { register } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import Navbar from "@/components/Navbar";

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  ) : (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    </svg>
  );
}

function PasswordInput({ value, onChange, placeholder }: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        className="input pr-10"
        placeholder={placeholder}
        autoComplete="new-password"
        value={value}
        onChange={onChange}
      />
      <button type="button" onClick={() => setShow(!show)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors">
        <EyeIcon open={show} />
      </button>
    </div>
  );
}

const GUEST_DEFAULT = 1000;

export default function RegisterPage() {
  const { setUser, guestBalance, clearGuestBalance } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "", confirm: "" });
  const [loading, setLoading] = useState(false);

  const validate = () => {
    if (!form.email) { toast.error("Email is required"); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { toast.error("Enter a valid email address"); return false; }
    if (!form.password) { toast.error("Password is required"); return false; }
    if (form.password.length < 6) { toast.error("Password must be at least 6 characters"); return false; }
    if (!form.confirm) { toast.error("Please confirm your password"); return false; }
    if (form.password !== form.confirm) { toast.error("Passwords do not match"); return false; }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const carried = guestBalance > GUEST_DEFAULT ? guestBalance : undefined;
      const data = await register(form.email, form.password, carried);
      setUser({ email: data.email, balance: data.balance, token: data.token });
      clearGuestBalance();
      const msg = carried
        ? `Account created! Your ${Math.round(carried).toLocaleString()} guest coins have been saved 🎉`
        : "Account created! You received 1,000 coins 🎉";
      toast.success(msg);
      router.push("/dashboard");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      if (msg?.toLowerCase().includes("already")) {
        toast.error("An account with this email already exists. Please sign in instead.");
      } else {
        toast.error(msg || "Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen">
      <Navbar />
      <div className="flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <p className="text-2xl font-bold text-white">Create your account</p>
          <p className="text-gray-400 mt-1 text-sm">
            {guestBalance > GUEST_DEFAULT
              ? `Your guest progress (${Math.round(guestBalance).toLocaleString()} coins) will be saved`
              : "Get 1,000 free coins when you sign up"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-5" autoComplete="off">
          <div>
            <label className="label">Email</label>
            <input type="email" className="input" placeholder="you@example.com" autoComplete="off"
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>

          <div>
            <label className="label">Password</label>
            <PasswordInput value={form.password} placeholder="Min 6 characters"
              onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>

          <div>
            <label className="label">Confirm Password</label>
            <PasswordInput value={form.confirm} placeholder="Repeat password"
              onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Creating account…" : "Create Account"}
          </button>

          <p className="text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link href="/auth/login" className="text-brand-500 hover:underline">Sign in</Link>
          </p>
        </form>
      </div>
      </div>
    </main>
  );
}
