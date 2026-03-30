import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { InvoiceRecord, QuotationRecord, ClientMaster, AgencySettings } from '../types';
import { format } from 'date-fns';
import { QUOTATION_SERVICES } from './serviceConstants';

export const generateInvoicePDF = (
    invoice: InvoiceRecord,
    client: ClientMaster,
    settings: AgencySettings | null
) => {
    try {
        console.log("PDF_GEN: Starting modern clean generation for", invoice.invoiceNumber);
        const doc = new jsPDF() as any;

        // Colors
        const TEAL: [number, number, number] = [0, 108, 131]; // Deeper teal for a premium feel
        const BLACK: [number, number, number] = [0, 0, 0];
        const GREY: [number, number, number] = [128, 128, 128];
        const LIGHT_GREY: [number, number, number] = [240, 245, 245];

        // Data Prep
        const total = invoice.totalAmount || 0;
        const invNum = invoice.invoiceNumber || 'N/A';
        const company = client.company || 'Client';
        const issueDate = invoice.issueDate ? format(new Date(invoice.issueDate), 'dd MMMM, yyyy') : 'N/A';

        // --- HEADER ---
        // Logo and Company Name (Left)
        try {
            doc.addImage('/kpmlogoo.png', 'PNG', 15, 10, 30, 16);
        } catch (e) { }

        doc.setFontSize(22);
        doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
        doc.setFont('helvetica', 'bold');
        doc.text('KPM Digital Solutions', 48, 18);

        doc.setFontSize(10);
        doc.setTextColor(TEAL[0], TEAL[1], TEAL[2]);
        doc.setFont('helvetica', 'normal');
        doc.text('Create. Analyse. Grow', 48, 23);

        // INVOICE Title (Right)
        doc.setDrawColor(TEAL[0], TEAL[1], TEAL[2]);
        doc.setLineWidth(1.5);
        doc.line(140, 12, 140, 28); // Vertical bar to the left of INVOICE

        doc.setFontSize(26);
        doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
        doc.setFont('helvetica', 'bold');
        doc.text('INVOICE', 145, 22);

        doc.setFontSize(10);
        doc.setTextColor(GREY[0], GREY[1], GREY[2]);
        doc.setFont('helvetica', 'normal');
        doc.text('Invoice No:', 145, 30);
        doc.text('Date:', 145, 37);

        doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
        doc.setFont('helvetica', 'bold');
        doc.text(invNum, 195, 30, { align: 'right' });
        doc.text(issueDate, 195, 37, { align: 'right' });

        // Horizontal Line
        doc.setDrawColor(240);
        doc.setLineWidth(0.5);
        doc.line(15, 48, 195, 48);

        // --- ADDRESSING ---
        doc.setFontSize(10);
        doc.setTextColor(GREY[0], GREY[1], GREY[2]);
        doc.setFont('helvetica', 'bold');
        doc.text('From:', 15, 58);
        doc.text('Bill To:', 110, 58);

        doc.setFontSize(12);
        doc.setTextColor(TEAL[0], TEAL[1], TEAL[2]);
        doc.setFont('helvetica', 'bold');
        doc.text('KPM Digital Solutions', 15, 65);
        doc.text(company, 110, 65);

        doc.setFontSize(9);
        doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
        doc.setFont('helvetica', 'normal');

        // Wrap From Address
        const fromAddr = "A 309, Solitare Business Park, Near Jivan Vikas High School, Boisar Road, Palghar - 401404";
        const fromAddrWrapped = doc.splitTextToSize(fromAddr, 75);
        doc.text(fromAddrWrapped, 15, 71);

        doc.setFont('helvetica', 'bold');
        doc.text("Email:", 15, 83);
        doc.setFont('helvetica', 'normal');
        doc.text("info@kpmdigitalsolutions.in", 27, 83);

        doc.setFont('helvetica', 'bold');
        doc.text("Phone:", 15, 88);
        doc.setFont('helvetica', 'normal');
        doc.text("+91 9326505645", 27, 88);

        // Wrap Client Address
        const clientAddr = [
            client.address?.streetAddress || '',
            client.address?.city || '',
            client.address?.pincode || ''
        ].filter(Boolean).join(', ');
        const clientAddrWrapped = doc.splitTextToSize(clientAddr, 75);
        doc.text(clientAddrWrapped, 110, 71);

        if (client.email) {
            doc.setFont('helvetica', 'bold');
            doc.text("Email:", 110, 83);
            doc.setFont('helvetica', 'normal');
            doc.text(client.email, 122, 83);
        }

        // --- TABLE ---
        autoTable(doc, {
            startY: 95,
            head: [['Service', 'Quantity', 'Rate', 'Amount']],
            body: [
                [
                    { content: invoice.serviceName || 'Project Delivery', styles: { fontStyle: 'bold' as any, fontSize: 11 } },
                    '1',
                    `Rs ${total.toLocaleString()}`,
                    `Rs ${total.toLocaleString()}`
                ]
            ],
            theme: 'plain',
            headStyles: { fillColor: LIGHT_GREY, textColor: BLACK, fontSize: 11, fontStyle: 'bold' as any, cellPadding: 5 },
            bodyStyles: { fontSize: 11, cellPadding: 8, textColor: BLACK },
            columnStyles: {
                0: { cellWidth: 80 },
                1: { cellWidth: 30, halign: 'center' },
                2: { cellWidth: 35, halign: 'right' },
                3: { cellWidth: 35, halign: 'right' }
            },
            margin: { left: 15, right: 15 }
        });

        // --- SEPARATOR LINE ---
        const lastTableY = (doc as any).lastAutoTable.finalY;
        doc.setDrawColor(240, 240, 240);
        doc.setLineWidth(0.5);
        doc.line(15, lastTableY + 4, 195, lastTableY + 4);

        // --- SERVICES INCLUDED CHECKLIST ---
        const tableY = lastTableY + 12;
        const serviceMatch = QUOTATION_SERVICES.find(s =>
            invoice.serviceName?.toLowerCase().includes(s.title.toLowerCase()) ||
            s.title.toLowerCase().includes(invoice.serviceName?.toLowerCase() || '')
        );

        if (serviceMatch && serviceMatch.items) {
            doc.setFontSize(12);
            doc.setTextColor(TEAL[0], TEAL[1], TEAL[2]);
            doc.setFont('helvetica', 'bold');
            doc.text('Services Included:', 15, tableY);

            // Grey separator line next to header
            doc.setDrawColor(220);
            doc.setLineWidth(0.3);
            doc.line(55, tableY - 1, 125, tableY - 1);

            doc.setFontSize(8); // Reduced from 9 for better fit
            doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
            doc.setFont('helvetica', 'bold');

            // Two column rendering for checklist
            const items = serviceMatch.items;
            const mid = Math.ceil(items.length / 2);

            items.forEach((item, i) => {
                const col = i < mid ? 0 : 1;
                const row = i < mid ? i : i - mid;
                const x = 15 + (col * 100); // Widened to midpoint (105 is middle, 100 gives safe 85mm text)
                const y = tableY + 8 + (row * 6);

                // Draw Tick Mark Icon
                doc.setDrawColor(TEAL[0], TEAL[1], TEAL[2]);
                doc.setFillColor(TEAL[0], TEAL[1], TEAL[2]);
                doc.circle(x + 2, y - 1, 1.8, 'F');

                // White checkmark inside
                doc.setDrawColor(255);
                doc.setLineWidth(0.4);
                doc.line(x + 1.2, y - 1, x + 1.9, y - 0.3);
                doc.line(x + 1.9, y - 0.3, x + 3.0, y - 1.8);

                doc.text(item, x + 6, y);
            });
        }

        // --- SUMMARY BOX (Right Side) ---
        const lastFinalY = (doc as any).lastAutoTable.finalY;
        const serviceItemsHeight = serviceMatch?.items ? Math.ceil(serviceMatch.items.length / 2) * 6 : 0;
        const summaryY = Math.max(lastFinalY + 10, tableY + serviceItemsHeight + 2);
        const boxX = 140;
        const boxWidth = 55;

        doc.setDrawColor(230);
        doc.setLineWidth(0.5);
        doc.rect(boxX, summaryY, boxWidth, 30); // Main Box Border

        doc.setFontSize(10);
        doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
        doc.setFont('helvetica', 'bold');
        doc.text('Subtotal', boxX + 5, summaryY + 8);
        doc.text(`INR ${total.toLocaleString()}`, boxX + boxWidth - 5, summaryY + 8, { align: 'right' });

        doc.text('Tax', boxX + 5, summaryY + 16);
        doc.text('-', boxX + boxWidth - 5, summaryY + 16, { align: 'right' });

        doc.line(boxX + 5, summaryY + 20, boxX + boxWidth - 5, summaryY + 20);

        // Total Teal Bar
        doc.setFillColor(TEAL[0], TEAL[1], TEAL[2]);
        doc.rect(boxX, summaryY + 30, boxWidth, 12, 'F');

        doc.setTextColor(255);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('TOTAL', boxX + 5, summaryY + 38);
        doc.text(`Rs ${total.toLocaleString()}`, boxX + boxWidth - 5, summaryY + 38, { align: 'right' });

        // --- THANK YOU ---
        const endY = 245;
        doc.setFontSize(22);
        doc.setTextColor(TEAL[0], TEAL[1], TEAL[2]);
        doc.setFont('times', 'italic');
        doc.text('Thank you for your business!', 105, endY, { align: 'center' });

        doc.setFontSize(11);
        doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
        doc.setFont('helvetica', 'normal');
        doc.text('We appreciate your trust in ', 101, endY + 10, { align: 'right' });
        doc.setFont('helvetica', 'bold');
        doc.text('KPM Digital Solutions.', 103, endY + 10, { align: 'left' });

        // --- FOOTER ---
        doc.setDrawColor(220);
        doc.line(15, 270, 195, 270);

        doc.setFontSize(10);
        doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
        doc.setFont('helvetica', 'normal');

        // Center aligned icon/text
        doc.setFillColor(TEAL[0], TEAL[1], TEAL[2]);
        doc.circle(42, 280, 2.5, 'F'); // Globe icon placeholder
        doc.text('www.kpmdigitalsolutions.in  |  info@kpmdigitalsolutions.in', 105, 281, { align: 'center' });

        console.log("PDF_GEN: Saving file...");
        doc.save(`Invoice_${invNum}_${company.replace(/\s+/g, '_')}.pdf`);
        console.log("PDF_GEN: Done.");
    } catch (error: any) {
        console.error("PDF_GEN_ERROR:", error);
        alert(`Failed to generate PDF: ${error.message}`);
    }
};
export const generateQuotationPDF = (
    quotation: QuotationRecord,
    client: ClientMaster,
    settings: AgencySettings | null
) => {
    try {
        console.log("PDF_GEN: Starting modern quotation generation for", quotation.quotationNumber);
        const doc = new jsPDF() as any;

        // Colors
        const TEAL: [number, number, number] = [0, 108, 131];
        const BLACK: [number, number, number] = [0, 0, 0];
        const GREY: [number, number, number] = [128, 128, 128];
        const LIGHT_GREY: [number, number, number] = [240, 245, 245];

        // Data Prep
        const quotNum = quotation.quotationNumber || 'N/A';
        const company = client.company || 'Client';
        const issueDate = quotation.createdAt ? format(new Date(quotation.createdAt), 'dd MMMM, yyyy') : format(new Date(), 'dd MMMM, yyyy');
        const validTill = quotation.validTill ? format(new Date(quotation.validTill), 'dd MMMM, yyyy') : 'N/A';

        // --- HEADER ---
        try {
            doc.addImage('/kpmlogoo.png', 'PNG', 15, 10, 30, 16);
        } catch (e) { }

        doc.setFontSize(22);
        doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
        doc.setFont('helvetica', 'bold');
        doc.text('KPM Digital Solutions', 48, 18);

        doc.setFontSize(10);
        doc.setTextColor(TEAL[0], TEAL[1], TEAL[2]);
        doc.setFont('helvetica', 'normal');
        doc.text('Create. Analyse. Grow', 48, 23);

        // QUOTATION Title (Right)
        doc.setDrawColor(TEAL[0], TEAL[1], TEAL[2]);
        doc.setLineWidth(1.5);
        doc.line(135, 12, 135, 28);

        doc.setFontSize(26);
        doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
        doc.setFont('helvetica', 'bold');
        doc.text('QUOTATION', 140, 22);

        doc.setFontSize(10);
        doc.setTextColor(GREY[0], GREY[1], GREY[2]);
        doc.setFont('helvetica', 'normal');
        doc.text('Quote No:', 140, 30);
        doc.text('Date:', 140, 37);
        doc.text('Valid Till:', 140, 44);

        doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
        doc.setFont('helvetica', 'bold');
        doc.text(quotNum, 195, 30, { align: 'right' });
        doc.text(issueDate, 195, 37, { align: 'right' });
        doc.text(validTill, 195, 44, { align: 'right' });

        // Horizontal Line
        doc.setDrawColor(240);
        doc.setLineWidth(0.5);
        doc.line(15, 52, 195, 52);

        // --- ADDRESSING ---
        doc.setFontSize(10);
        doc.setTextColor(GREY[0], GREY[1], GREY[2]);
        doc.setFont('helvetica', 'bold');
        doc.text('From:', 15, 62);
        doc.text('Proposal For:', 110, 62);

        doc.setFontSize(12);
        doc.setTextColor(TEAL[0], TEAL[1], TEAL[2]);
        doc.setFont('helvetica', 'bold');
        doc.text('KPM Digital Solutions', 15, 69);
        doc.text(company, 110, 69);

        doc.setFontSize(9);
        doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
        doc.setFont('helvetica', 'normal');

        const fromAddr = "A 309, Solitare Business Park, Near Jivan Vikas High School, Boisar Road, Palghar - 401404";
        const fromAddrWrapped = doc.splitTextToSize(fromAddr, 75);
        doc.text(fromAddrWrapped, 15, 75);

        doc.setFont('helvetica', 'bold');
        doc.text("Email:", 15, 87);
        doc.setFont('helvetica', 'normal');
        doc.text("info@kpmdigitalsolutions.in", 27, 87);

        const clientAddr = [
            client.address?.streetAddress || '',
            client.address?.city || '',
            client.address?.pincode || ''
        ].filter(Boolean).join(', ');
        const clientAddrWrapped = doc.splitTextToSize(clientAddr, 75);
        doc.text(clientAddrWrapped, 110, 75);

        if (client.email) {
            doc.setFont('helvetica', 'bold');
            doc.text("Email:", 110, 87);
            doc.setFont('helvetica', 'normal');
            doc.text(client.email, 122, 87);
        }

        // --- TABLE ---
        const tableBody = (quotation.services || []).map(s => [
            { content: s.title || 'Service', styles: { fontStyle: 'bold' as any, fontSize: 10 } },
            '1',
            `Rs ${(s.price || 0).toLocaleString()}`,
            `Rs ${(s.price || 0).toLocaleString()}`
        ]);

        autoTable(doc, {
            startY: 95,
            head: [['Service Description', 'Qty', 'Rate', 'Amount']],
            body: tableBody,
            theme: 'plain',
            headStyles: { fillColor: LIGHT_GREY, textColor: BLACK, fontSize: 11, fontStyle: 'bold' as any, cellPadding: 5 },
            bodyStyles: { fontSize: 10, cellPadding: 6, textColor: BLACK },
            columnStyles: {
                0: { cellWidth: 80 },
                1: { cellWidth: 20, halign: 'center' },
                2: { cellWidth: 40, halign: 'right' },
                3: { cellWidth: 40, halign: 'right' }
            },
            margin: { left: 15, right: 15 }
        });

        // --- SEPARATOR LINE ---
        const lastTableY = (doc as any).lastAutoTable.finalY;
        doc.setDrawColor(240, 240, 240);
        doc.setLineWidth(0.5);
        doc.line(15, lastTableY + 4, 195, lastTableY + 4);

        // --- SERVICES INCLUDED CHECKLIST ---
        const tableY = lastTableY + 12;
        const mainService = quotation.services?.[0]?.title || '';
        const serviceMatch = QUOTATION_SERVICES.find(s =>
            mainService.toLowerCase().includes(s.title.toLowerCase()) ||
            s.title.toLowerCase().includes(mainService.toLowerCase())
        );

        if (serviceMatch && serviceMatch.items) {
            doc.setFontSize(12);
            doc.setTextColor(TEAL[0], TEAL[1], TEAL[2]);
            doc.setFont('helvetica', 'bold');
            doc.text('Key Deliverables & Inclusions:', 15, tableY);

            doc.setDrawColor(220);
            doc.setLineWidth(0.3);
            doc.line(75, tableY - 1, 135, tableY - 1);

            doc.setFontSize(8);
            doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
            doc.setFont('helvetica', 'bold');

            const items = serviceMatch.items;
            const mid = Math.ceil(items.length / 2);

            items.forEach((item, i) => {
                const col = i < mid ? 0 : 1;
                const row = i < mid ? i : i - mid;
                const x = 15 + (col * 90);
                const y = tableY + 8 + (row * 6);

                doc.setDrawColor(TEAL[0], TEAL[1], TEAL[2]);
                doc.setFillColor(TEAL[0], TEAL[1], TEAL[2]);
                doc.circle(x + 2, y - 1, 1.8, 'F');
                doc.setDrawColor(255);
                doc.setLineWidth(0.4);
                doc.line(x + 1.2, y - 1, x + 1.9, y - 0.3);
                doc.line(x + 1.9, y - 0.3, x + 3.0, y - 1.8);
                doc.text(item, x + 6, y);
            });
        }

        // --- SUMMARY BOX (Right Side) ---
        const serviceItemsHeight = serviceMatch?.items ? Math.ceil(serviceMatch.items.length / 2) * 6 : 0;
        const summaryY = Math.max(lastTableY + 25, tableY + serviceItemsHeight + 10);
        const boxX = 135;
        const boxWidth = 60;

        doc.setDrawColor(230);
        doc.setLineWidth(0.5);
        doc.rect(boxX, summaryY, boxWidth, 30);

        doc.setFontSize(10);
        doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
        doc.setFont('helvetica', 'bold');
        doc.text('Subtotal', boxX + 5, summaryY + 8);
        doc.text(`INR ${quotation.subtotal?.toLocaleString()}`, boxX + boxWidth - 5, summaryY + 8, { align: 'right' });

        doc.text(`Tax (${quotation.taxPercentage}%)`, boxX + 5, summaryY + 16);
        doc.text(`INR ${quotation.taxAmount?.toLocaleString()}`, boxX + boxWidth - 5, summaryY + 16, { align: 'right' });

        doc.line(boxX + 5, summaryY + 20, boxX + boxWidth - 5, summaryY + 20);

        doc.setFillColor(TEAL[0], TEAL[1], TEAL[2]);
        doc.rect(boxX, summaryY + 30, boxWidth, 12, 'F');

        doc.setTextColor(255);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('TOTAL', boxX + 5, summaryY + 38);
        doc.text(`Rs ${quotation.totalAmount?.toLocaleString()}`, boxX + boxWidth - 5, summaryY + 38, { align: 'right' });

        // --- THANK YOU ---
        const endY = 245;
        doc.setFontSize(20);
        doc.setTextColor(TEAL[0], TEAL[1], TEAL[2]);
        doc.setFont('times', 'italic');
        doc.text('We look forward to working with you!', 105, endY, { align: 'center' });

        // --- FOOTER ---
        doc.setDrawColor(220);
        doc.line(15, 270, 195, 270);
        doc.setFontSize(10);
        doc.setTextColor(BLACK[0], BLACK[1], BLACK[2]);
        doc.setFont('helvetica', 'normal');
        doc.setFillColor(TEAL[0], TEAL[1], TEAL[2]);
        doc.circle(42, 280, 2.5, 'F');
        doc.text('www.kpmdigitalsolutions.in  |  info@kpmdigitalsolutions.in', 105, 281, { align: 'center' });

        doc.save(`Quotation_${quotNum}_${company.replace(/\s+/g, '_')}.pdf`);
    } catch (error: any) {
        console.error("PDF_GEN_ERROR:", error);
        alert(`Failed to generate PDF: ${error.message}`);
    }
};
