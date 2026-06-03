"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { getAllUsersForExport } from "@/app/admin/users/actions";

interface ExportUsersPdfButtonProps {
  filters: { q?: string; role?: string; status?: string };
  totalCount: number;
}

export function ExportUsersPdfButton({ filters, totalCount }: ExportUsersPdfButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    try {
      // Fetch all records (no pagination) matching the current filters
      const users = await getAllUsersForExport(filters);

      const { default: jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");

      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

      // Header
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
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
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

      // Page numbers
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
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleExport}
      disabled={loading || totalCount === 0}
    >
      {loading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <Download className="mr-2 h-4 w-4" />
      )}
      {loading ? "Exporting…" : "Export PDF"}
    </Button>
  );
}
