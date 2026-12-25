"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function useRole() {
    const router = useRouter();
    const [role, setRole] = useState(null);

    useEffect(() => {
        const saved = localStorage.getItem("role");
        if (!saved) router.replace("/login");
        else setRole(saved);
    }, [router]);

    return role;
}