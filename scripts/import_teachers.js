/**
 * Imports faculty users from the faculty Excel sheet into Supabase Auth & profiles.
 * Reads the initial password from `process.env.TEACHER_DEFAULT_PASSWORD` (never hardcoded).
 *
 * Usage (PowerShell):
 *   $env:TEACHER_DEFAULT_PASSWORD="..."; node scripts/import_teachers.js
 */
require('dotenv').config({ path: '.env.local' });
const xlsx = require('xlsx');
const { createClient } = require('@supabase/supabase-js');

const DEFAULT_XLSX_PATH =
  'C:/Users/pooki/.gemini/antigravity/brain/29a2494f-414d-40fe-a57e-f08b5f4c5553/.user_uploaded/media_1798565265282_fdadf3e6.xlsx';

function parseAssignedDivisions(raw) {
  const text = String(raw || '').toUpperCase();
  const letters = new Set();
  for (const token of text.split(/[,\s]+/)) {
    const clean = token.trim();
    if (/^[A-G]$/.test(clean)) {
      letters.add(`Division ${clean}`);
    }
  }
  return Array.from(letters);
}

async function main() {
  const password = process.env.TEACHER_DEFAULT_PASSWORD;
  if (!password || password.length < 6) {
    console.error('TEACHER_DEFAULT_PASSWORD environment variable is required (min 6 chars).');
    process.exit(1);
  }

  const filePath = process.argv[2] || DEFAULT_XLSX_PATH;
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  const wb = xlsx.readFile(filePath);
  const rows = xlsx.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });

  const teachers = [];
  const missingEmail = [];

  for (const row of rows) {
    const sr = String(row[0] ?? '').trim();
    const fullName = String(row[1] ?? '').trim();
    const facultyCode = String(row[2] ?? '').trim().toUpperCase();
    const divRaw = String(row[3] ?? '').trim();
    const email = String(row[4] ?? '').trim().toLowerCase();

    if (!sr || !fullName) continue;

    const assignedDivisions = parseAssignedDivisions(divRaw);
    const entry = {
      sr,
      full_name: fullName,
      faculty_code: facultyCode || null,
      assigned_divisions: assignedDivisions,
      division_notes: divRaw || null,
      email,
    };

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      missingEmail.push(entry);
    } else {
      teachers.push(entry);
    }
  }

  // Fetch existing auth users once
  const { data: userList, error: listErr } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (listErr) throw listErr;
  const existingByEmail = new Map(
    (userList?.users || []).map((u) => [(u.email || '').toLowerCase(), u])
  );

  const created = [];
  const updated = [];

  for (const t of teachers) {
    const metadata = {
      faculty_code: t.faculty_code,
      assigned_divisions: t.assigned_divisions,
      division_notes: t.division_notes,
    };

    const existing = existingByEmail.get(t.email);
    let userId;

    if (existing) {
      const { data: updData, error: updErr } = await supabase.auth.admin.updateUserById(existing.id, {
        password,
        email_confirm: true,
        user_metadata: { ...(existing.user_metadata || {}), ...metadata },
      });
      if (updErr) throw new Error(`Failed updating auth user ${t.email}: ${updErr.message}`);
      userId = updData.user.id;
      updated.push(t);
    } else {
      const { data: crtData, error: crtErr } = await supabase.auth.admin.createUser({
        email: t.email,
        password,
        email_confirm: true,
        user_metadata: metadata,
      });
      if (crtErr || !crtData.user) {
        throw new Error(`Failed creating auth user ${t.email}: ${crtErr?.message}`);
      }
      userId = crtData.user.id;
      created.push(t);
    }

    const { error: profErr } = await supabase.from('profiles').upsert(
      {
        id: userId,
        full_name: t.full_name,
        email: t.email,
        role: 'faculty',
      },
      { onConflict: 'id' }
    );
    if (profErr) throw new Error(`Failed upserting profile for ${t.email}: ${profErr.message}`);
  }

  console.log(`Created: ${created.length}, Updated: ${updated.length}`);
  if (missingEmail.length > 0) {
    console.log('Skipped (missing email):');
    for (const m of missingEmail) {
      console.log(`  - ${m.full_name} (${m.faculty_code || 'N/A'}) | Divisions: ${m.division_notes || 'N/A'}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
