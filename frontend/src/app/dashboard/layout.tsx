"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/shell/Sidebar";
import { ApiClient, User, TenantMembership } from "@/lib/api";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [memberships, setMemberships] = useState<TenantMembership[]>([]);
  const [activeTenantId, setActiveTenantId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const token = localStorage.getItem("finora_access_token");
    const rawUser = localStorage.getItem("finora_user");
    const currentTenant = localStorage.getItem("finora_active_tenant_id");

    // Enforce strict authentication check: redirect unauthenticated users
    if (!token) {
      router.push("/login");
      return;
    }

    if (rawUser) {
      try {
        setUser(JSON.parse(rawUser));
      } catch {}
    }

    if (currentTenant) {
      setActiveTenantId(currentTenant);
    }

    // Fetch verified live memberships from backend
    ApiClient.listTenants()
      .then((mems) => {
        setMemberships(mems);
        if (!currentTenant && mems.length > 0) {
          setActiveTenantId(mems[0].tenant_id);
          localStorage.setItem("finora_active_tenant_id", mems[0].tenant_id);
          localStorage.setItem("finora_active_role", mems[0].role);
        }
      })
      .catch((err) => {
        // If authentication token is rejected by backend, clear session and redirect to /login
        ApiClient.clearSession();
        router.push("/login");
      });
  }, [router]);

  const handleSelectTenant = (tenantId: string) => {
    setActiveTenantId(tenantId);
    localStorage.setItem("finora_active_tenant_id", tenantId);
    const m = memberships.find((item) => item.tenant_id === tenantId);
    if (m) {
      localStorage.setItem("finora_active_role", m.role);
    }
  };

  if (!mounted) {
    return <div className="min-h-screen bg-canvas" />;
  }

  return (
    <div className="min-h-screen bg-canvas flex text-ink-primary font-sans antialiased">
      {/* 220px Left Sidebar */}
      <Sidebar
        user={user}
        memberships={memberships}
        activeTenantId={activeTenantId}
        onSelectTenant={handleSelectTenant}
      />

      {/* Main Workspace Canvas */}
      <div className="flex-1 flex flex-col min-w-0 bg-canvas overflow-x-hidden">
        {children}
      </div>
    </div>
  );
}
