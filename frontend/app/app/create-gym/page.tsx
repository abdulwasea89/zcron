"use client";

import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { CreateGymForm } from "@/components/CreateGymForm";

// Direct-link fallback. The workspace menu opens the same form as a dialog.
export default function CreateGymPage() {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-xl py-8">
      <PageHeader title="Create a new gym" subtitle="Add another gym to your account. The workspace unlocks once payment succeeds." />
      <CreateGymForm onCancel={() => router.back()} />
    </div>
  );
}
