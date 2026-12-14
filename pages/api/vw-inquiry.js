import { google } from 'googleapis';
import nodemailer from 'nodemailer';

const escapeHtml = (str = '') =>
    String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

const formatWhatsAppNumber = (phone = '') => {
    // Remove spaces, dashes, parentheses, and leading '+'
    let digits = String(phone).replace(/\D/g, '');
    // Convert local UAE format (05XXXXXXXX) to international (9715XXXXXXXX)
    if (digits.startsWith('05') && digits.length === 10) {
        digits = '971' + digits.slice(1);
    }
    return digits;
};

async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    try {
        const { Timestamp, name, email, phone, address, partList } = req.body || {};

        if (!name || !phone || !partList) {
            return res.status(400).json({ message: 'Name, phone, and part details are required.' });
        }

        // 1. Authenticate with Google Sheets API
        const scopes = ['https://www.googleapis.com/auth/spreadsheets'];
        const jwt = new google.auth.JWT(
            process.env.EMIRATES_CAR_CLIENT_EMAIL,
            null,
            process.env.EMIRATES_CAR_FORMS_PRIVATE_KEY.replace(/\\n/g, '\n'),
            scopes
        );

        const sheets = google.sheets({ version: 'v4', auth: jwt });

        const readData = await sheets.spreadsheets.values.get({
            spreadsheetId: process.env.EMIRATES_CAR_DATABASE_ID,
            range: 'vw-inquiry',
        });

        const today = new Date();
        const thisYear = today.getFullYear();
        const rowCount = readData.data.values?.length || 0;
        const RefNo = `PART-${thisYear.toString().slice(2)}000${rowCount + 1}`;
        const submittedAt = Timestamp || new Date().toISOString();

        // 2. Append row to Google Sheets
        await sheets.spreadsheets.values.append({
            spreadsheetId: process.env.EMIRATES_CAR_DATABASE_ID,
            range: 'vw-inquiry',
            valueInputOption: 'USER_ENTERED',
            requestBody: {
                values: [[submittedAt, RefNo, name, email || '', phone, address || '', partList]],
            },
        });

        // Build pre-filled WhatsApp reply URL
        const waPhone = formatWhatsAppNumber(phone);
        const waReplyText = `Hello ${name}, thank you for contacting EMIRATES CAR (Ref: ${RefNo}). Regarding your inquiry for *${partList}*, here is the availability and price quote:`;
        const whatsappUrl = waPhone
            ? `https://api.whatsapp.com/send?phone=${waPhone}&text=${encodeURIComponent(waReplyText)}`
            : '';

        // 3. Send formatted Telegram notification
        if (process.env.TELEGRAM_BOT && process.env.CHAT_ID) {
            const telegramText = [
                `🚗 <b>New Part Inquiry (${escapeHtml(RefNo)})</b>`,
                ``,
                `<b>Part:</b> ${escapeHtml(partList)}`,
                `<b>Customer:</b> ${escapeHtml(name)}`,
                `<b>Phone / WhatsApp:</b> ${escapeHtml(phone)}`,
                email ? `<b>Email:</b> ${escapeHtml(email)}` : null,
                address ? `<b>Location:</b> ${escapeHtml(address)}` : null,
                `<b>Time:</b> ${escapeHtml(submittedAt)}`,
                whatsappUrl ? `\n💬 <a href="${whatsappUrl}">Reply on WhatsApp</a>` : null,
            ]
                .filter(Boolean)
                .join('\n');

            try {
                const tgRes = await fetch(
                    `https://api.telegram.org/bot${process.env.TELEGRAM_BOT}/sendMessage`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            chat_id: process.env.CHAT_ID,
                            text: telegramText,
                            parse_mode: 'HTML',
                            disable_web_page_preview: true,
                        }),
                    }
                );

                if (!tgRes.ok) {
                    const errBody = await tgRes.text();
                    console.error('Telegram API error:', errBody);
                }
            } catch (err) {
                console.error('Telegram notification failed:', err);
            }
        }

        // 4. Send formatted Email notification
        const transporter = nodemailer.createTransport({
            service: 'Gmail',
            auth: {
                user: 'emiratesautomobileparts@gmail.com',
                pass: process.env.PASSKEY,
            },
        });

        const plainTextEmail = [
            `New Part Inquiry Received — Ref: ${RefNo}`,
            `----------------------------------------`,
            `Part Requested : ${partList}`,
            `Customer Name  : ${name}`,
            `WhatsApp/Phone : ${phone}`,
            `Email          : ${email || 'Not provided'}`,
            `Location       : ${address || 'Not provided'}`,
            `Submitted At   : ${submittedAt}`,
            `----------------------------------------`,
            whatsappUrl ? `Reply on WhatsApp: ${whatsappUrl}` : '',
        ]
            .filter(Boolean)
            .join('\n');

        const htmlEmail = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
        <div style="background-color: #1e40af; color: #ffffff; padding: 16px 20px;">
          <h2 style="margin: 0; font-size: 18px;">New Part Inquiry — ${escapeHtml(RefNo)}</h2>
          <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">EMIRATES CAR Lead Notification</p>
        </div>
        <div style="padding: 20px; color: #111827;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr>
              <td style="padding: 8px 0; color: #6b7280; width: 140px;"><strong>Reference No:</strong></td>
              <td style="padding: 8px 0; font-weight: bold;">${escapeHtml(RefNo)}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280;"><strong>Part Requested:</strong></td>
              <td style="padding: 8px 0; font-weight: bold; color: #1d4ed8;">${escapeHtml(partList)}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280;"><strong>Customer Name:</strong></td>
              <td style="padding: 8px 0;">${escapeHtml(name)}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280;"><strong>Phone / WhatsApp:</strong></td>
              <td style="padding: 8px 0;"><a href="tel:${escapeHtml(phone)}" style="color: #111827; text-decoration: none;">${escapeHtml(phone)}</a></td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280;"><strong>Email:</strong></td>
              <td style="padding: 8px 0;">${email ? `<a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>` : 'Not provided'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280;"><strong>Location:</strong></td>
              <td style="padding: 8px 0;">${escapeHtml(address || 'Not provided')}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #6b7280;"><strong>Submitted At:</strong></td>
              <td style="padding: 8px 0;">${escapeHtml(submittedAt)}</td>
            </tr>
          </table>

          ${whatsappUrl
                ? `<div style="margin-top: 24px; text-align: center;">
                  <a href="${whatsappUrl}" style="display: inline-block; background-color: #16a34a; color: #ffffff; font-weight: bold; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-size: 14px;">
                    Reply on WhatsApp
                  </a>
                </div>`
                : ''
            }
        </div>
      </div>
    `;

        const mailOptions = {
            from: '"EMIRATES CAR Leads" <emiratesautomobileparts@gmail.com>',
            to: 'haksinterlance@gmail.com',
            replyTo: email || undefined,
            subject: `[${RefNo}] ${partList} – ${address || 'UAE'} Inquiry`,
            text: plainTextEmail,
            html: htmlEmail,
        };

        await transporter.sendMail(mailOptions);

        return res.status(201).json({ message: 'Data submitted successfully', refNo: RefNo });
    } catch (error) {
        console.error('Error processing inquiry:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

export default handler;