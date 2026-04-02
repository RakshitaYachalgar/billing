import { Request, Response } from 'express';
import PDFDocument from 'pdfkit';
import { getInvoiceWithSubscription, listRecentInvoices, runMonthlyBilling } from './billing.service';

export async function runBillingHandler(_req: Request, res: Response) {
  try {
    const invoices = await runMonthlyBilling();
    res.json({ invoices });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}

export async function listInvoicesHandler(_req: Request, res: Response) {
  try {
    const invoices = await listRecentInvoices();
    res.json({ invoices });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}

export async function downloadInvoicePdfHandler(req: Request, res: Response) {
  try {
    const { id } = req.params as { id: string };
    const invoice = await getInvoiceWithSubscription(id);
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${invoice.invoice_id}.pdf"`);
    res.setHeader('Cache-Control', 'no-store');

    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    doc.pipe(res);

    doc.fillColor('#0f172a').fontSize(20).text('POWAHA Billing', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(14).text('Subscription invoice', { align: 'center' });

    doc.moveDown();
    doc.fontSize(12).fillColor('#0f172a');
    doc.text(`Invoice ID: ${invoice.invoice_id}`);
    doc.text(`Tenant ID: ${invoice.tenant_id}`);
    doc.text(`Subscription ID: ${invoice.sub_id}`);
    doc.text(`Generated at: ${new Date(invoice.generated_at).toLocaleString('en-IN')}`);

    doc.moveDown();
    doc.fontSize(13).text('Billing period', { underline: true });
    doc.text(`Start: ${new Date(invoice.period_start).toLocaleDateString('en-IN')}`);
    doc.text(`End:   ${new Date(invoice.period_end).toLocaleDateString('en-IN')}`);
    doc.text(`Days in period: ${invoice.days_in_period}`);

    doc.moveDown();
    doc.fontSize(13).text('Amount summary', { underline: true });
    doc.text(`Revenue (excl. GST): ₹${Number(invoice.revenue_amount).toFixed(2)}`);
    doc.text(`GST: ₹${Number(invoice.gst_amount).toFixed(2)}`);
    doc.text(`Total billed: ₹${Number(invoice.total_amount).toFixed(2)}`);

    const footerY = doc.y + 40;
    doc.moveTo(40, footerY).lineTo(doc.page.width - 40, footerY).strokeColor('#cbd5f5').stroke();
    doc.moveDown();
    doc.fontSize(9).fillColor('#475569').text('Thank you for choosing POWAHA. Payments are collected in advance and revenue is recognized monthly.');

    doc.end();
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
}
