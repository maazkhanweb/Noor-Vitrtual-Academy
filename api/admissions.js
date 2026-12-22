import crypto from "node:crypto";
import { requireAdmin } from "./_lib/auth.js";
import {
  ADMISSIONS_KEY,
  parseBody,
  readJson,
  writeJson,
} from "./_lib/store.js";

export default async function handler(req, res) {
  if (req.method === "GET") {
    if (!requireAdmin(req, res)) return;
    const list = await readJson(ADMISSIONS_KEY, []);
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(Array.isArray(list) ? list : []);
  }

  if (req.method === "POST") {
    const body = parseBody(req);
    const studentName = String(body.studentName || "").trim();
    const guardianName = String(body.guardianName || "").trim();
    const guardianRelation = String(body.guardianRelation || "").trim();
    const email = String(body.email || "").trim();
    const whatsapp = String(body.whatsapp || "").trim();
    const applyFor = String(body.applyFor || "").trim();
    const days = Array.isArray(body.days)
      ? body.days.filter((d) => typeof d === "string" && d.trim())
      : [];

    if (
      !studentName ||
      !guardianName ||
      !guardianRelation ||
      !email ||
      !whatsapp ||
      !applyFor ||
      days.length === 0
    ) {
      return res.status(400).json({
        error: "Please complete all required fields and select at least one day.",
      });
    }

    const record = {
      id: `adm-${crypto.randomUUID()}`,
      studentName: studentName.slice(0, 100),
      guardianName: guardianName.slice(0, 100),
      guardianRelation: guardianRelation.slice(0, 60),
      email: email.slice(0, 120),
      whatsapp: whatsapp.slice(0, 30),
      applyFor: applyFor.slice(0, 60),
      days,
      createdAt: new Date().toISOString(),
    };

    try {
      const current = await readJson(ADMISSIONS_KEY, []);
      const next = [record, ...(Array.isArray(current) ? current : [])];
      await writeJson(ADMISSIONS_KEY, next);
      return res.status(201).json({ ok: true, id: record.id });
    } catch (err) {
      const status = err.status || 500;
      return res.status(status).json({
        error: err.message || "Could not submit your application right now.",
      });
    }
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ error: "Method not allowed." });
}
