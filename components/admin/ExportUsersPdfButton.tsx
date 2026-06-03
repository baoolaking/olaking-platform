"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Download, Loader2, FileText, Sheet, ChevronDown } from "lucide-react";
import { getAllUsersForExport } from "@/app/admin/users/actions";

interface ExportUsersPdfButtonProps {
  filters: { q?: string; role?: string; status?: string };
  totalCount: number;
}

type ExportFormat = "pdf" | "xlsx";

export function ExportUsersPdfButton({ filters, totalCount }: ExportUsersPdfButtonProps) {
  const [loading, setLoading] = useState<ExportFormat | null>(null);

  const handleExport = async (format: ExportFormat) => {
    setLoading(format);
    try {
      const users = await getAllUsersForExport(filters);

      if (format === "pdf") {
        await exportPdf(users, totalCount);
      } else {
        await exportXlsx(users);
      }
    } finally {
      setLoading(null);
    }
  };

  const isLoading = loading !== null;
  const dateStr = new Date().toISOString().slice(0, 10);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={isLoading || totalCount === 0}>
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Download className="mr-2 h-4 w-4" />
          )}
          {isLoading ? "Exporting…" : "Export"}
          <ChevronDown className="ml-2 h-3 w-3 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel className="text-xs text-muted-foreground font-normal">
          Choose format
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => handleExport("pdf")}
          disabled={isLoading}
          className="cursor-pointer"
        >
          <FileText className="mr-2 h-4 w-4 text-red-500" />
          Export as PDF
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => handleExport("xlsx")}
          disabled={isLoading}
          className="cursor-pointer"
        >
          <Sheet className="mr-2 h-4 w-4 text-green-600" />
          Export as Excel
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── PDF ─────────────────────────────────────────────────────────────────────

async function exportPdf(
  users: Awaited<ReturnType<typeof getAllUsersForExport>>,
  totalCount: number
) {
  const { default: jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text("Users Report", 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Exported on ${new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    })}  •  ${users.length} of ${totalCount} total users`,
    14,
    26
  );

  autoTable(doc, {
    startY: 32,
    head: [["#", "Full Name", "Email", "WhatsApp", "Role", "Wallet", "Orders", "Status", "Joined"]],
    body: users.map((u, i) => [
      i + 1,
      u.full_name || "—",
      u.email || "—",
      u.whatsapp_no || "—",
      u.displayRole,
      u.displayWallet,
      u.displayOrders,
      u.displayStatus,
      u.displayJoined,
    ]),
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: 255,
      fontStyle: "bold",
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 8, halign: "center" },
      1: { cellWidth: 38 },
      2: { cellWidth: 55 },
      3: { cellWidth: 28 },
      4: { cellWidth: 24 },
      5: { cellWidth: 24 },
      6: { cellWidth: 16, halign: "center" },
      7: { cellWidth: 18, halign: "center" },
      8: { cellWidth: 26 },
    },
    margin: { left: 14, right: 14 },
    styles: { overflow: "linebreak" },
  });

  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${p} of ${pageCount}`,
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: "center" }
    );
  }

  const dateStr = new Date().toISOString().slice(0, 10);
  doc.save(`users-report-${dateStr}.pdf`);
}

// ─── XLSX ─────────────────────────────────────────────────────────────────────

async function exportXlsx(users: Awaited<ReturnType<typeof getAllUsersForExport>>) {
  const XLSX = await import("xlsx");

  const rows = users.map((u, i) => ({
    "#": i + 1,
    "Full Name": u.full_name || "—",
    "Email": u.email || "—",
    "WhatsApp": u.whatsapp_no || "—",
    "Role": u.displayRole,
    "Wallet Balance": u.displayWallet,
    "Total Orders": u.displayOrders,
    "Status": u.displayStatus,
    "Joined": u.displayJoined,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);

  // Column widths
  worksheet["!cols"] = [
    { wch: 5 },
    { wch: 25 },
    { wch: 35 },
    { wch: 18 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 10 },
    { wch: 18 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Users");

  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `users-report-${dateStr}.xlsx`);
}
