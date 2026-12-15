import { google } from 'googleapis';
import nodemailer from 'nodemailer';
import {
  getMatchingSuppliers,
  createDispatchesBatch,
} from '../../public/lib/quote-sheet';
import {
  createQuoteTransporter,
  sendSupplierRfqEmail,
} from '../../public/lib/quote-mailer';

const sheets = google.sheets('v4');

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const cleanWhatsAppPhone = (phone = '') => {
  let digits = String(phone).replace(/\D/g, '');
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
    const scopes = ['https://www.googleapis.com/auth/spreadsheets'];
    const jwt = new google.auth.JWT(
      process.env.EMIRATES_CAR_CLIENT_EMAIL,
      null,
      process.env.EMIRATES_CAR_FORMS_PRIVATE_KEY.replace(/\\n/g, '\n'),
      scopes,
      null
    );

    const readData = await sheets.spreadsheets.values.get({
      auth: jwt,
      spreadsheetId: process.env.EMIRATES_CAR_DATABASE_ID,
      range: 'emirates-car-sheet',
    });

    const today = new Date();
    const thisYear = today.getFullYear();
    const rowCount = readData.data.values?.length || 0;
    const RefNo = thisYear.toString().substring(2) + '000' + (rowCount + 1);

    const {
      Timestamp,
      name = '',
      brand = '',
      contact = '',
      partList = '',
      email = '',
      year = '',
      model = '',
      address = '',
      condition = '',
      timing = '',
      page = '',
    } = req.body;

    const description = `Ref: ${RefNo}\n${req.body.description || ''}`;
    const waPhone = cleanWhatsAppPhone(contact);

    // Properly encoded WhatsApp links using encodeURIComponent
    const wapShort = `https://api.whatsapp.com/send?phone=${waPhone}&text=${encodeURIComponent(
      description
    )}`;

    const fullReplyText = `${description}\n${page}\nWe received your enquiry for car auto parts for the above vehicle.`;
    const wapFull = `https://api.whatsapp.com/send?phone=${waPhone}&text=${encodeURIComponent(
      fullReplyText
    )}`;

    // 1. Send Telegram notification via POST (prevents '&text=' from splitting the URL)
    if (process.env.TELEGRAM_BOT && process.env.CHAT_ID) {
      const telegramHtml = [
        `🚗 <b>New Auto Parts Inquiry — Ref: ${escapeHtml(RefNo)}</b>`,
        ``,
        `<b>Vehicle:</b> ${escapeHtml(`${year} ${brand} ${model}`.trim())}`,
        `<b>Parts:</b> ${escapeHtml(partList)}`,
        condition ? `<b>Condition:</b> ${escapeHtml(condition)}` : null,
        timing ? `<b>Timing:</b> ${escapeHtml(timing)}` : null,
        name ? `<b>Name:</b> ${escapeHtml(name)}` : null,
        `<b>Contact:</b> ${escapeHtml(contact)}`,
        address ? `<b>Location:</b> ${escapeHtml(address)}` : null,
        page ? `<b>Page:</b> ${escapeHtml(page)}` : null,
        ``,
        `💬 <a href="${wapShort}">WhatsApp (Quick Ref)</a>`,
        `💬 <a href="${wapFull}">WhatsApp (Full Inquiry Reply)</a>`,
      ]
        .filter(Boolean)
        .join('\n');

      await fetch(
        `https://api.telegram.org/bot${process.env.TELEGRAM_BOT}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: process.env.CHAT_ID,
            text: telegramHtml,
            parse_mode: 'HTML',
            disable_web_page_preview: true,
          }),
        }
      );
    }

    // 2. Admin Email
    const transporter = nodemailer.createTransport({
      service: 'Gmail',
      auth: {
        user: 'emiratesautomobileparts@gmail.com',
        pass: process.env.PASSKEY,
      },
    });

    const mailOptions = {
      from: 'emiratesautomobileparts@gmail.com',
      to: 'haksinterlance@gmail.com',
      subject: `${year} ${brand} ${model} ${address} Order Received`,
      text: `${Timestamp}\nRefNo: ${RefNo}\n${description}\nContact: ${contact}\nReply on WhatsApp: ${wapShort}`,
    };
    await transporter.sendMail(mailOptions);

    // 3. Append to Google Sheets
    const response = await sheets.spreadsheets.values.append({
      spreadsheetId: process.env.EMIRATES_CAR_DATABASE_ID,
      range: 'emirates-car-sheet',
      valueInputOption: 'USER_ENTERED',
      auth: jwt,
      requestBody: {
        values: [
          [
            Timestamp,
            RefNo,
            email,
            brand,
            contact,
            description,
            partList,
            year,
            model,
            address,
            condition,
            timing,
            page,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
          ],
        ],
      },
    });

    // 5. Broadcast RFQ to Verified Suppliers (Pilot-controlled, non-blocking)
    let dispatchedCount = 0;
    try {
      const pilotEnv = (process.env.PILOT_BRANDS || '').trim();
      const allowedBrands = pilotEnv
        ? pilotEnv.split(',').map((b) => b.trim().toLowerCase())
        : [];

      const isBrandEnabled =
        allowedBrands.length === 0 ||
        allowedBrands.includes(String(brand).trim().toLowerCase());

      if (isBrandEnabled) {
        const matchingSuppliers = await getMatchingSuppliers(jwt, brand);

        if (matchingSuppliers.length > 0) {
          const dispatches = await createDispatchesBatch(
            jwt,
            RefNo,
            matchingSuppliers
          );

          await Promise.allSettled(
            dispatches.map((disp) =>
              sendSupplierRfqEmail(transporter, {
                supplier: {
                  businessName: disp.businessName,
                  email: disp.supplierEmail,
                },
                inquiry: {
                  refNo: RefNo,
                  brand,
                  partList,
                  year,
                  model,
                  condition,
                },
                token: disp.token,
              })
            )
          );

          dispatchedCount = dispatches.length;
        }
      }
    } catch (rfqError) {
      console.error('Supplier RFQ broadcast failed (lead still saved):', rfqError);
    }

    // 4. Customer Confirmation Email
    if (email) {
      const mailOptionsCus = {
        from: 'emiratesautomobileparts@gmail.com',
        to: email,
        subject: `EMIRATESCAR ${year} ${brand} ${model} ${address}`,
        text: `We have received the following inquiry:

${Timestamp}
${RefNo}
${description}

We will get back to you through WhatsApp based on stock availability.

Regards,
EMIRATESCAR
https://www.emirates-car.com`,
      };
      await transporterCusSafeSend(transporter, mailOptionsCus);
    }

    res.setHeader('X-Robots-Tag', 'noindex');
    return res.status(201).json(JSON.stringify(response));
  } catch (error) {
    console.error('Inquiry handler error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }


}

async function transporterCusSafeSend(transporter, mailOptions) {
  try {
    await transporter.sendMail(mailOptions);
  } catch (err) {
    console.error('Customer email failed:', err);
  }
}

export default handler;