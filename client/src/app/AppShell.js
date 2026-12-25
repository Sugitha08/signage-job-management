"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Main_Api from "./Auth_Interceptor/MainApi";

function UserMenu({ name, role, onLogout }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    // close on outside click or Escape
    useEffect(() => {
        const onClick = (e) => !ref.current?.contains(e.target) && setOpen(false);
        const onKey = (e) => e.key === "Escape" && setOpen(false);
        document.addEventListener("mousedown", onClick);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onClick);
            document.removeEventListener("keydown", onKey);
        };
    }, []);

    return (
        <div className="um" ref={ref}>
            <button type="button" className="um-avatar" onClick={() => setOpen(!open)}
                aria-label="Account menu" aria-expanded={open} title={name}>
                {(name || "?").charAt(0).toUpperCase()}
            </button>

            {open && (
                <div className="um-dropdown">
                    <div className="um-info">
                        <strong>{name}</strong>
                        <small>{role === "admin" ? "Admin" : "Employee"}</small>
                    </div>
                    <button type="button" className="um-logout" onClick={onLogout}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <path d="M16 17l5-5-5-5" />
                            <path d="M21 12H9" />
                        </svg>
                        Logout
                    </button>
                </div>
            )}
        </div>
    );
}

export default function AppShell({ children }) {
    const pathname = usePathname();
    const router = useRouter();
    const [user, setUser] = useState(null); // null = not checked or not logged in

    // check login on first load and on every route change
    useEffect(() => {
        const role = localStorage.getItem("role");

        if (!role) {
            setUser(null);
            if (pathname !== "/login") router.replace("/login");
            return;
        }

        setUser({ role, name: localStorage.getItem("name") || "" });
    }, [pathname, router]);

    async function logout() {
        try {
            await Main_Api.post("auth/logout");
        } finally {
            localStorage.clear();
            window.location.href = "/login";
        }
    }

    if (pathname === "/login") return <main>{children}</main>;

    // don't mount the page until the login check passes
    if (!user) return null;

    const tabs = [
        { href: "/masters", label: "Masters", active: pathname.startsWith("/masters") },
        { href: "/jobs/neworder", label: "Create job", active: pathname === "/jobs/neworder" },
        { href: "/", label: "Jobs", active: pathname === "/" || /^\/(jobs\/\d+|outlets\/)/.test(pathname) },
    ];

    return (
        <>
            <header>
                <Link href="/" className="brand">Signage Jobs</Link>
                <nav>
                    {user.role === "admin" && tabs.map((tab) => (
                        <Link
                            key={tab.href}
                            href={tab.href}
                            className={tab.active ? "tab active" : "tab"}
                            aria-current={tab.active ? "page" : undefined}
                        >
                            {tab.label}
                        </Link>
                    ))}
                </nav>

                <UserMenu name={user.name} role={user.role} onLogout={logout} />
            </header>
            <main>{children}</main>
        </>
    );
}