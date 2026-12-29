/**
 * Imports FE student lists (Div A - Div G) from a multi-sheet Excel workbook into Supabase.
 * Replaces existing sample students and sample attendance records cleanly.
 *
 * Prerequisite: Run `supabase/migrations/allow_nullable_student_details.sql` in Supabase SQL Editor first.
 * Usage: node scripts/import_fe_students.js [path-to-xlsx]
 */
require('dotenv').config({ path: '.env.local' });
const xlsx = require('xlsx');
const { createClient } = require('@supabase/supabase-js');

const DEFAULT_XLSX_PATH =
  'C:/Users/pooki/.gemini/antigravity/brain/29a2494f-414d-40fe-a57e-f08b5f4c5553/.user_uploaded/media_1798563834449_8600c68e.xlsx';

const SHEET_TO_DIVISION = {
  'div a': 'Division A',
  'div b': 'Division B',
  'div c': 'Division C',
  'div d': 'Division D',
  'div e': 'Division E',
  'div f': 'Division F',
  'div g': 'Division G',
};

async function main() {
  const filePath = process.argv[2] || DEFAULT_XLSX_PATH;
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  // 1. Load active divisions from DB
  const { data: divisions, error: divErr } = await supabase
    .from('divisions')
    .select('id, name');
  if (divErr) throw divErr;

  const divByName = new Map(divisions.map((d) => [d.name.trim().toLowerCase(), d.id]));

  // 2. Parse Excel sheets
  const wb = xlsx.readFile(filePath);
  const studentsToInsert = [];

  for (const sheetName of wb.SheetNames) {
    const divName = SHEET_TO_DIVISION[sheetName.trim().toLowerCase()];
    if (!divName) {
      console.warn(`Skipping unknown sheet: ${sheetName}`);
      continue;
    }
    const divisionId = divByName.get(divName.toLowerCase());
    if (!divisionId) {
      throw new Error(`Division "${divName}" not found in database`);
    }

    const rows = xlsx.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '' });
    for (const row of rows) {
      const prnRaw = String(row[1] ?? '').trim();
      const fullName = String(row[2] ?? '').trim();
      const match = prnRaw.match(/^[A-G]\s*(\d+)$/i);
      if (!match || !fullName) continue;

      const rollNumber = parseInt(match[1], 10);
      studentsToInsert.push({
        full_name: fullName,
        prn_number: prnRaw.replace(/\s+/g, ' ').toUpperCase(),
        division_id: divisionId,
        roll_number: rollNumber,
        gender: null,
        category: null,
        branch: null,
        student_mobile: null,
        father_mobile: null,
        mother_mobile: null,
        status: 'Active',
      });
    }
  }

  console.log(`Parsed ${studentsToInsert.length} students across ${wb.SheetNames.length} divisions.`);

  // 3. Test whether nullable student details migration has been applied
  const probe = await supabase
    .from('students')
    .insert({
      full_name: '__SCHEMA_PROBE__',
      prn_number: '__SCHEMA_PROBE__',
      division_id: studentsToInsert[0].division_id,
      roll_number: 999999,
      gender: null,
      category: null,
      branch: null,
      student_mobile: null,
      father_mobile: null,
      mother_mobile: null,
      status: 'Active',
    })
    .select('id');

  if (probe.error) {
    console.error('\nSCHEMA CHECK FAILED:', probe.error.message);
    console.error('Please run supabase/migrations/allow_nullable_student_details.sql in Supabase SQL Editor first.');
    process.exit(1);
  }
  await supabase.from('students').delete().eq('id', probe.data[0].id);

  // 4. Clear sample attendance & sample students before inserting real roster
  const clearTables = [
    ['attendance_records', 'id'],
    ['attendance_sessions', 'id'],
    ['attendance_skips', 'id'],
    ['student_fees', 'id'],
    ['entrance_scores', 'id'],
    ['students', 'id'],
  ];

  for (const [table, pk] of clearTables) {
    const { error } = await supabase.from(table).delete().not(pk, 'is', null);
    if (error) throw new Error(`Failed clearing ${table}: ${error.message}`);
  }

  // 5. Insert in batches of 100
  for (let i = 0; i < studentsToInsert.length; i += 100) {
    const batch = studentsToInsert.slice(i, i + 100);
    const { error } = await supabase.from('students').insert(batch);
    if (error) throw new Error(`Batch insert failed at ${i}: ${error.message}`);
  }

  console.log(`Successfully imported ${studentsToInsert.length} students into Supabase!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
