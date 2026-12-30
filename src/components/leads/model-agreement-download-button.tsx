"use client";

import Link from "next/link";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { canDownloadModelAgreement } from "@/lib/agreements/model-agreement";
import type { LeadWithRelations } from "@/lib/domain/types";

export function ModelAgreementDownloadButton({
  lead,
  variant = "header",
}: {
  lead: LeadWithRelations;
  variant?: "header" | "card";
}) {
  if (!canDownloadModelAgreement(lead)) return null;
  if (!lead.name?.trim()) return null;

  const href = `/leads/${lead.id}/model-agreement`;

  if (variant === "header") {
    return (
      <Link href={href} target="_blank" rel="noopener noreferrer">
        <Button type="button" size="sm" variant="secondary">
          <FileDown className="mr-1.5 h-3.5 w-3.5" aria-hidden />
          Model agreement
        </Button>
      </Link>
    );
  }

  return (
    <div className="rounded-xl border border-dashed border-[var(--border)] bg-white p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--primary-light)]">
          <FileDown className="h-4 w-4 text-[var(--primary)]" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-[var(--text-dark)]">Model agreement</h3>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            Print the PM Surya Ghar consumer–vendor draft with this lead’s name, consumer
            number, address, and system particulars.
          </p>
          <div className="mt-3">
            <Link href={href} target="_blank" rel="noopener noreferrer">
              <Button type="button" size="sm" variant="secondary">
                Download / print
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
