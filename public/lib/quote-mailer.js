import nodemailer from 'nodemailer';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.emirates-car.com';

export function createQuoteTransporter() {
    return nodemailer.createTransport({
        service: 'Gmail',
        auth: {
            user: 'emiratesautomobileparts@gmail.com',
            pass: process.env.PASSKEY,
        },
    });
}

/**
 * Sends RFQ email with one-tap magic link to a single supplier.
 */
export async function sendSupplierRfqEmail(transporter, { supplier, inquiry, token }) {
    const quoteUrl = `${SITE_URL}/quotes?token=${encodeURIComponent(token)}`;
    const vehicleTitle = `${inquiry.year} ${inquiry.brand} ${inquiry.model}`.trim();

    const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
      <div style="background-color: #1e3a8a; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 18px;">EMIRATES-CAR — New Part Quote Request</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: #bfdbfe;">Inquiry Ref: #${inquiry.refNo}</p>
      </div>
      <div style="padding: 24px;">
        <p style="margin-top: 0;">Hello <strong>${supplier.businessName}</strong>,</p>
        <p>We have an active buyer inquiry matching your specialty. Submit your <strong>Genuine</strong> and/or <strong>Aftermarket</strong> brand prices using the private link below (no login required):</p>
        
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr>
            <td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc; width: 35%;"><strong>Vehicle</strong></td>
            <td style="padding: 8px; border: 1px solid #e2e8f0;">${vehicleTitle}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc;"><strong>Parts Needed</strong></td>
            <td style="padding: 8px; border: 1px solid #e2e8f0;">${inquiry.partList}</td>
          </tr>
          ${inquiry.condition
            ? `<tr>
                  <td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc;"><strong>Preferred Condition</strong></td>
                  <td style="padding: 8px; border: 1px solid #e2e8f0;">${inquiry.condition}</td>
                </tr>`
            : ''
        }
        </table>

        <div style="text-align: center; margin: 28px 0;">
          <a href="${quoteUrl}" style="background-color: #1d4ed8; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 6px; font-weight: bold; display: inline-block;">
            Submit Your Quote Now
          </a>
        </div>

        <p style="font-size: 12px; color: #64748b; margin-bottom: 0;">
          Note: You can quote multiple Genuine and Aftermarket brands in one submission. Only submit parts currently available in stock.
        </p>
      </div>
    </div>
  `;

    return transporter.sendMail({
        from: '"EMIRATES-CAR Sourcing" <emiratesautomobileparts@gmail.com>',
        to: supplier.email,
        subject: `RFQ #${inquiry.refNo}: ${vehicleTitle} — ${inquiry.partList}`,
        html,
    });
}

/**
 * Triggered ONLY manually by Admin when selecting a winning quote.
 */
export async function sendWinnerSelectionEmail(transporter, { supplierEmail, supplierName, inquiryRefNo, vehicleTitle, quote }) {
    const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
      <div style="background-color: #1e3a8a; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 18px;">EMIRATES-CAR — Quote Selected (#${inquiryRefNo})</h2>
      </div>
      <div style="padding: 24px;">
        <p style="margin-top: 0;">Hello <strong>${supplierName}</strong>,</p>
        <p>Your quote for Inquiry <strong>#${inquiryRefNo}</strong> (${vehicleTitle}) has been selected by our procurement team:</p>
        
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr>
            <td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc; width: 35%;"><strong>Part Item</strong></td>
            <td style="padding: 8px; border: 1px solid #e2e8f0;">${quote.partItem}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc;"><strong>Type & Brand</strong></td>
            <td style="padding: 8px; border: 1px solid #e2e8f0;">${quote.partType} — ${quote.brandName}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc;"><strong>Agreed Supplier Price</strong></td>
            <td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>AED ${quote.supplierPriceAED}</strong></td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #e2e8f0; background: #f8fafc;"><strong>Condition / Warranty</strong></td>
            <td style="padding: 8px; border: 1px solid #e2e8f0;">${quote.condition} (${quote.warrantyDays} days warranty)</td>
          </tr>
        </table>

        <p>Please keep this item reserved. Our team will coordinate pickup/delivery shortly.</p>
        <p style="margin-bottom: 0;">Regards,<br/><strong>EMIRATES-CAR Procurement Team</strong></p>
      </div>
    </div>
  `;

    return transporter.sendMail({
        from: '"EMIRATES-CAR Procurement" <emiratesautomobileparts@gmail.com>',
        to: supplierEmail,
        subject: `Quote Selected — Ref #${inquiryRefNo} (${quote.partItem})`,
        html,
    });
}