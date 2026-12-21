import type { Metadata } from "next";
import { Icon, IconTile, PageHeader } from "@/components/ui";
import { countCustomers, listLoans } from "@/lib/data";

export const metadata: Metadata = { title: "Export" };

export default async function ExportPage() {
  const [customers, loans] = await Promise.all([countCustomers(), listLoans()]);
  const emiRows = loans.reduce((s, l) => s + l.schedule.length, 0);

  const docRows = loans.reduce((s, l) => s + l.documents.length, 0);
  const chequeRows = loans.reduce((s, l) => s + l.cheques.length, 0);

  const sheets: { icon: "customers" | "loan" | "calendar" | "document" | "cheque"; name: string; text: string; rows: number }[] = [
    { icon: "customers", name: "Customers", text: "Contact details and your extra fields", rows: customers },
    { icon: "loan", name: "Loans", text: "Loan date, amount, interest, EMI, paid, penalty, left and overdue", rows: loans.length },
    { icon: "calendar", name: "EMI Schedule", text: "Every month of every loan, with cash / GPay and penalty", rows: emiRows },
    { icon: "document", name: "Documents", text: "Papers taken from each customer", rows: docRows },
    { icon: "cheque", name: "Cheques", text: "Cheque number, bank, amount and status", rows: chequeRows },
  ];

  return (
    <>
      <PageHeader eyebrow="Reports" title="Export to Excel" sub="Download all your data as an .xlsx file" art="excel-3d" />

      <div className="card card-pad">
        <h2>Complete workbook</h2>
        <p className="muted" style={{ marginTop: 4 }}>
          One file with five sheets. Opens in Excel, Google Sheets and WPS.
        </p>
        <div className="sheet-list">
          {sheets.map((sh) => (
            <div key={sh.name} className="sheet-row">
              <IconTile name={sh.icon} />
              <div className="grow">
                <div className="title">{sh.name}</div>
                <div className="small muted">{sh.text}</div>
              </div>
              <div className="num sheet-count">
                {sh.rows}
                <span className="small muted"> rows</span>
              </div>
            </div>
          ))}
        </div>
        <a href="/api/export" className="btn btn-gold btn-block" style={{ marginTop: 20, minHeight: 52 }} download>
          <Icon name="export" size={22} /> Download Excel
        </a>
      </div>

      <div className="alert alert-info section">
        <span>
          To export one customer only, open the customer and tap <strong>Excel</strong> at the top of their page.
        </span>
      </div>
    </>
  );
}
