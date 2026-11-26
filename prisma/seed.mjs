import "dotenv/config";
import pg from "pg";
import { day, studentCode } from "../src/lib/registry/rules.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");

const db = new pg.Client({ connectionString });
await db.connect();

const now = new Date();
const dateOffset = (days) => new Date(+now + days * 86400000);
const academicYear = String(now.getUTCFullYear());

try {
  await db.query("BEGIN");
  await db.query("SELECT pg_advisory_xact_lock(751298)");
  const programmes = await db.query(
    `INSERT INTO "Programme" (name, "feeAmount")
     VALUES ('Computer Science', 48000), ('Business Administration', 42000)
     ON CONFLICT (name) DO NOTHING`,
  );
  const programmeRows = await db.query(
    `SELECT id, name, "feeAmount" FROM "Programme"
     WHERE name IN ('Computer Science', 'Business Administration')`,
  );
  const programmeByName = new Map(
    programmeRows.rows.map((row) => [row.name, row]),
  );

  const sample = [
    ["Amira Rahman", "Computer Science", "ENROLLED", -8, 18000, true],
    [
      "Daniel Chowdhury",
      "Business Administration",
      "ENROLLED",
      12,
      42000,
      false,
    ],
    ["Farah Islam", "Computer Science", "DEFERRED", 18, 0, false],
    ["Imran Karim", "Business Administration", "WITHDRAWN", null, 0, false],
    ["Nadia Sultana", "Computer Science", "COMPLETED", -20, 48000, true],
  ];

  const assessmentSeeds = [
    ["Data Modelling Portfolio", "Database Systems", 8, false],
    ["Research Methods Report", "Research Methods", -2, false],
    ["Academic Writing Review", "Academic Skills", -12, true],
  ];
  const assessments = [];
  for (const [title, moduleName, offset, closed] of assessmentSeeds) {
    const existing = await db.query(
      'SELECT id FROM "Assessment" WHERE title = $1 AND module = $2 ORDER BY id LIMIT 1',
      [title, moduleName],
    );
    const result = existing.rowCount
      ? existing
      : await db.query(
          'INSERT INTO "Assessment" (title, module, deadline, "closedAt") VALUES ($1, $2, $3, $4) RETURNING id',
          [title, moduleName, dateOffset(offset), closed ? now : null],
        );
    assessments.push(result.rows[0].id);
  }

  let studentsCreated = 0;
  for (const [
    index,
    [name, programmeName, status, dueOffset, payment, published],
  ] of sample.entries()) {
    const email = name.toLowerCase().replaceAll(" ", ".") + "@example.test";
    const existing = await db.query(
      'SELECT id FROM "Student" WHERE email = $1',
      [email],
    );
    if (existing.rowCount) continue;

    const programme = programmeByName.get(programmeName);
    const {
      rows: [{ id }],
    } = await db.query(`SELECT nextval('"Student_id_seq"')::int AS id`);
    await db.query(
      `INSERT INTO "Student"
       (id, code, "fullName", email, "birthDate", "programmeId", "academicYear", status, "publishedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        id,
        studentCode(academicYear, id),
        name,
        email,
        "2003-04-" + String(index + 11),
        programme.id,
        academicYear,
        status,
        published ? now : null,
      ],
    );
    if (dueOffset !== null) {
      await db.query(
        'INSERT INTO "Fee" ("studentId", amount, "dueDate") VALUES ($1, $2, $3)',
        [id, programme.feeAmount, day(dateOffset(dueOffset))],
      );
      if (payment) {
        await db.query(
          'INSERT INTO "Payment" ("studentId", amount, "paidOn", reference) VALUES ($1, $2, $3, $4)',
          [id, payment, day(dateOffset(-3)), "DEMO-" + id],
        );
      }
    }
    if (index !== 3) {
      await db.query(
        'INSERT INTO "Grade" ("studentId", "assessmentId", score) VALUES ($1, $2, $3)',
        [id, assessments[2], [74, 64, 40, 0, 86][index]],
      );
    }
    studentsCreated++;
  }

  await db.query("COMMIT");
  console.log(
    `Demo seed ready. Created ${programmes.rowCount} programmes and ${studentsCreated} students.`,
  );
} catch (error) {
  await db.query("ROLLBACK");
  throw error;
} finally {
  await db.end();
}
