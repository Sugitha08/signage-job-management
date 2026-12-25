"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Main_Api from "./Auth_Interceptor/MainApi";

function LogoutIcon() {
    return (
        <div style={{
            backgroundColor: "#f3f4f6",
            padding: "6px",
            borderRadius: "8px",
            display: "inline-flex"
        }}>
            <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#374151"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="M16 17l5-5-5-5" />
                <path d="M21 12H9" />
            </svg>
        </div>
    );
}

export default function AppShell({ children }) {
    const pathname = usePathname();
    const [user, setUser] = useState({ role: null, name: "" });

    // read the user again after login or logout
    useEffect(() => {
        setUser({
            role: localStorage.getItem("role"),
            name: localStorage.getItem("name") || "",
        });
    }, [pathname]);

    async function logout() {
        try {
            await Main_Api.post("auth/logout");
        } finally {
            localStorage.clear();
            window.location.href = "/login";
        }
    }

    if (pathname === "/login") return <main>{children}</main>;

    return (
        <>
            <header>
                <Link href="/" className="brand">Signage Jobs</Link>
                <nav>

                    {user.role === "admin" && (
                        <>
                            <Link href="/">Jobs</Link>
                            <Link href="/jobs/neworder">New job</Link>
                            <Link href="/masters">Masters</Link>
                        </>
                    )}
                </nav>

                <div className="user-menu">
                    {user.name && (
                        <>
                            <span className="avatar" aria-hidden="true">
                                {user.name.charAt(0).toUpperCase()}
                            </span>
                            <span>{user.name}</span>
                        </>
                    )}
                    <div role="button" onClick={logout}
                        title="Logout" aria-label="Logout">
                        <LogoutIcon />
                    </div>
                </div>
            </header>
            <main>{children}</main>
        </>
    );
}