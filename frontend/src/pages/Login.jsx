import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, LogIn, ShieldCheck, UserPlus } from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import api from "../services/api";
import { setAuthSession } from "../services/auth";

export default function Login() {
    const navigate = useNavigate();
    const [mode, setMode] = useState("login");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("developer");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");

        try {
            const endpoint = mode === "login" ? "/api/v1/auth/login" : "/api/v1/auth/register";
            const payload =
                mode === "login"
                    ? { email: email.trim(), password }
                    : { name: name.trim(), email: email.trim(), password, role };

            const result = await api.post(endpoint, payload);
            setAuthSession(result.access_token, result.user);
            navigate("/");
        } catch (err) {
            setError(err.message || "Authentication failed.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="mx-auto max-w-lg space-y-6 animate-fade-up">
            <PageHeader
                title={mode === "login" ? "Sign In" : "Create Account"}
                description="Authenticate to scope workspace settings and role-based permissions."
                eyebrow="BUGWISE SECURITY"
            />

            <section className="bw-card p-6">
                <div className="mb-6 flex gap-2 rounded-xl bg-slate-900/70 p-1">
                    <button
                        type="button"
                        onClick={() => { setMode("login"); setError(""); }}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
                            mode === "login" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
                        }`}
                    >
                        <LogIn size={16} />
                        Sign In
                    </button>
                    <button
                        type="button"
                        onClick={() => { setMode("register"); setError(""); }}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
                            mode === "register" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
                        }`}
                    >
                        <UserPlus size={16} />
                        Register
                    </button>
                </div>

                {error && (
                    <div role="alert" className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {mode === "register" && (
                        <div>
                            <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-slate-300">
                                Full Name
                            </label>
                            <input
                                id="auth-name"
                                type="text"
                                required
                                minLength={2}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Alex Rivera"
                                className="bw-input w-full"
                            />
                        </div>
                    )}

                    <div>
                        <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-slate-300">
                            Email Address
                        </label>
                        <input
                            id="auth-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="alex@company.com"
                            className="bw-input w-full"
                        />
                    </div>

                    <div>
                        <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold text-slate-300">
                            Password
                        </label>
                        <input
                            id="auth-password"
                            type="password"
                            required
                            minLength={mode === "register" ? 8 : 1}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="At least 8 characters"
                            className="bw-input w-full"
                        />
                    </div>

                    {mode === "register" && (
                        <div>
                            <label htmlFor="auth-role" className="mb-1.5 block text-xs font-semibold text-slate-300">
                                Workspace Role
                            </label>
                            <select
                                id="auth-role"
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                                className="bw-input w-full"
                            >
                                <option value="developer">Developer</option>
                                <option value="reviewer">Reviewer</option>
                                <option value="admin">Admin</option>
                            </select>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={busy}
                        className="bw-button-primary flex w-full items-center justify-center gap-2"
                    >
                        <Lock size={16} />
                        {busy
                            ? "Please wait..."
                            : mode === "login"
                                ? "Sign In"
                                : "Create Account"}
                    </button>
                </form>

                <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
                    <ShieldCheck size={15} className="text-emerald-400" />
                    <span>Signed-in sessions use JWT tokens and save personal settings separately.</span>
                </div>
            </section>
        </div>
    );
}
