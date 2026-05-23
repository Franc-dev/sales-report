"use client";

import { useState } from "react";
import { FileDown } from "lucide-react";

export function ExportRepButton({ userId, name }: { userId: string; name: string }) {
  const [loading, setLoading] = useState(false);

  function handleExport() {
    setLoading(true);
    const a = document.createElement("a");
    a.href = `/api/admin/export/user/${userId}`;
    a.download = `Sales_Report_${name.replace(/\s+/g, "_")}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => setLoading(false), 2000);
  }

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
    >
      <FileDown size={13} />
      {loading ? "..." : "Export"}
    </button>
  );
}
