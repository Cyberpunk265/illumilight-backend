import { Client, Databases, Query } from 'node-appwrite';

export default async ({ req, res, log }) => {
  log("FIXED VERSION RUNNING - WITH DELETE");
  try {
    const key = process.env.MY_API_KEY;
    if (!key) return res.json({ success: false, error: "MY_API_KEY missing" });
    const client = new Client().setEndpoint('https://fra.cloud.appwrite.io/v1').setProject('6ae27aad00007b481204').setKey(key);
    const db = new Databases(client);
    const body = req.bodyJson || {};
    const action = body.action || 'get_applications';
    log("Action: " + action + " body: " + JSON.stringify(body));

    if (action === 'get_applications') {
      const result = await db.listDocuments('illumilight-db','membership_applications',[Query.orderDesc('$createdAt'), Query.limit(100)]);
      return res.json({ success: true, documents: result.documents, total: result.total });
    }

    if (action === 'deleteApplication' || action === 'deleteMany') {
      const ids = body.ids || (body.id ? [body.id] : []);
      log("Deleting ids: " + JSON.stringify(ids));
      for (let id of ids) {
        await db.deleteDocument('illumilight-db','membership_applications', id);
      }
      return res.json({ success: true, deleted: ids.length });
    }

    if (action === 'sendEmail' || body.type || body.emailType || body.template) {
      const BREVO_KEY = process.env.BREVO_KEY;
      if (!BREVO_KEY) return res.json({ success: false, error: "BREVO_KEY missing" });

      const toEmail = body.toEmail || body.email;
      const toName = body.toName || body.name || "Member";
      const membershipCode = body.membershipCode || body.code || "ILL-2026-XXXX";
      const emailType = (body.type || body.emailType || body.template || "").toLowerCase();
      let subject = body.subject || "";
      let htmlContent = body.htmlContent || body.html || "";

      if (!subject) {
        if (emailType.includes("approv") || body.isApproved || membershipCode !== "ILL-2026-XXXX") {
          subject = `Welcome to Illuminati ⛧ Your Code is Here`;
          htmlContent = `<html><body><div style="background:#050000;color:#fff;font-family:Arial;padding:0;margin:0;"><div style="max-width:600px;margin:0 auto;background:#050000;"><div style="background:#0d0000;border-bottom:2px solid #ff1a1a;padding:30px;text-align:center;"><div style="font-size:32px;color:#ff1a1a;">⛧</div><div style="font-size:24px;letter-spacing:4px;font-weight:bold;">ILLUM<span style="color:#ff1a1a;">INATI</span></div><div style="font-size:10px;letter-spacing:4px;color:#8a5555;">OUT OF THE DARK, INTO THE LIGHT</div></div><div style="padding:32px 24px;text-align:center;"><div style="font-size:12px;letter-spacing:3px;color:#ff1a1a;">WELCOME TO THE CIRCLE ⛧</div><h1 style="font-size:26px;">Welcome, ${toName}</h1><p style="color:#aaa;font-size:14px;">Your membership has been sealed.</p><div style="background:#140000;border:1px solid #ff1a1a;border-radius:16px;padding:22px;margin:20px 0;"><div style="font-size:10px;letter-spacing:3px;color:#9a6a6a;">YOUR CODE</div><div style="font-size:28px;font-weight:900;font-family:monospace;">${membershipCode}</div></div><a href="https://illumilight.co.za/dodis/dodis.html" style="display:inline-block;background:#ff1a1a;color:#fff;padding:14px 30px;border-radius:99px;text-decoration:none;font-weight:bold;">SHOP @ DODIS ⛧</a><p style="color:#555;font-size:11px;margin-top:20px;">AVE SATANAS • 666 • Johannesburg</p></div></div></div></body></html>`;
        } else if (emailType.includes("reject")) {
          subject = `Illumilight - Application Update`;
          htmlContent = `<div style="background:#0a0a09;font-family:Arial;padding:30px;"><div style="max-width:600px;margin:0 auto;background:#13120f;border:1px solid #D6B36A;padding:35px;text-align:center;"><h1 style="color:#D6B36A;">ILLUMILIGHT</h1><h2 style="color:#fff;">Hi ${toName},</h2><p style="color:#ccc;">Unfortunately your application was not approved at this time.</p></div></div>`;
        } else {
          subject = `Illumilight - Application Received, ${toName}`;
          htmlContent = `<div style="background:#0a0a09;font-family:Arial;padding:30px;"><div style="max-width:600px;margin:0 auto;background:#13120f;border:1px solid #D6B36A;padding:35px;text-align:center;"><h1 style="color:#D6B36A;font-family:Georgia,serif;letter-spacing:3px;">ILLUMILIGHT</h1><h2 style="color:#fff;">Hi ${toName},</h2><p style="color:#ccc;">We received your application. Status: <b style="color:#facc15;">PENDING APPROVAL</b></p></div></div>`;
        }
      }
      if (!htmlContent) htmlContent = `<p>${subject}</p>`;

      const brevoRes = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "accept": "application/json", "api-key": BREVO_KEY, "content-type": "application/json" },
        body: JSON.stringify({ sender: { name: "Illuminati ⛧", email: "illumiafrica975@gmail.com" }, to: [{ email: toEmail, name: toName }], subject, htmlContent })
      });
      const data = await brevoRes.json();
      log("brevo sent " + JSON.stringify(data));
      return res.json({ success: true, data });
    }

    return res.json({ success: false, error: "Unknown action: " + action });
  } catch (e) {
    log("ERROR: " + e.message);
    return res.json({ success: false, error: e.message });
  }
};