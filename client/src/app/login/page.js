"use client";
import Main_Api from "@/app/Auth_Interceptor/MainApi";
import { useRouter } from "next/navigation";
import { useState } from "react";
import '../globals.css';

export default function Login() {
    const router = useRouter();
    const [form, setForm] = useState({ username: "", password: "" });
    const [show, setShow] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const change = (e) => {
        setError("");
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    async function login(e) {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            const { data } = await Main_Api.post("auth/login", form);
            localStorage.setItem("token", data.token);
            localStorage.setItem("role", data.role);
            router.replace("/");
        } catch (err) {
            setError(err.response?.status === 401 ? "Wrong username or password" : "Could not log in");
            setBusy(false);
        }
    }

    return (
        <div className="screen">
            <style>{`body > header { display: none; }`}</style>

            <form className="box" onSubmit={login}>
                <h1>Signage Job Manager</h1>

                <label htmlFor="username">Username</label>
                <input id="username" name="username" autoComplete="username"
                    value={form.username} onChange={change} required />

                <label htmlFor="password">Password</label>
                <input id="password" name="password" type={show ? "text" : "password"}
                    autoComplete="current-password" value={form.password} onChange={change} required />

                <label className="show">
                    <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
                    Show password
                </label>

                {error && <p role="alert" className="error">{error}</p>}
                <button disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
            </form>
        </div>
    );
}