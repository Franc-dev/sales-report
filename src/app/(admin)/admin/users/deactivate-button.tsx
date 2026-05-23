"use client";

import { useRouter } from "next/navigation";

interface DeactivateButtonProps {
  userId: string;
  isActive: boolean;
  name: string;
}

export function DeactivateButton({ userId, isActive, name }: DeactivateButtonProps) {
  const router = useRouter();

  const handleClick = async () => {
    if (!confirm(`${isActive ? "Deactivate" : "Activate"} ${name}?`)) return;
    await fetch(`/api/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    router.refresh();
  };

  return (
    <button
      onClick={handleClick}
      className={`text-xs hover:underline ${isActive ? "text-destructive" : "text-secondary"}`}
    >
      {isActive ? "Deactivate" : "Activate"}
    </button>
  );
}
