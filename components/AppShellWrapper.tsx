"use client";

import React from "react";
import ClickSpark from "@/components/reactbits/ClickSpark";

export function AppShellWrapper({ children }: { children: React.ReactNode }) {
  return (
    <ClickSpark
      sparkColor={["#2196F3", "#90CAF9", "#0D47A1"]}
      sparkSize={9}
      sparkRadius={16}
      sparkCount={7}
      duration={360}
      easing="ease-out"
    >
      {children}
    </ClickSpark>
  );
}
