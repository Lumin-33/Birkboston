"use client";

import { useState } from "react";
import { Sidebar } from "@/components/layout/sidebar";

export function SidebarShell({
  role,
  enabledTabs,
}: {
  role: string;
  enabledTabs: string[];
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <Sidebar
          isOpen={!collapsed}
          setIsOpen={setCollapsed}      
      
    />
  );
}
