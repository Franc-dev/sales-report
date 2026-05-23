"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { NewUserModal } from "./new-user-modal";
import { Upload } from "lucide-react";

export function UsersHeader() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold text-foreground">Sales Reps</h1>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/upload"
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium border border-border text-foreground hover:bg-muted transition-colors"
          >
            <Upload size={13} />
            Import
          </Link>
          <Button size="sm" onClick={() => setIsModalOpen(true)}>+ Add Rep</Button>
        </div>
      </div>
      
      <NewUserModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
}
