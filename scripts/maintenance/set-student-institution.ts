/**
 * Script to add or update Institution ID for a student/learner in PostgreSQL.
 * 
 * Usage:
 *   bun run scripts/maintenance/set-student-institution.ts --email student@example.com
 *   bun run scripts/maintenance/set-student-institution.ts --email student@example.com --institution "Punjab Technical University"
 *   bun run scripts/maintenance/set-student-institution.ts --list
 */

import { SQL } from "bun";

const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) {
  console.error("❌ DATABASE_URL environment variable is required.");
  process.exit(1);
}
const sql = new SQL(DB_URL);

// Parse CLI args
const args = process.argv.slice(2);
const getArg = (flag: string): string | undefined => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : undefined;
};

const isListOnly = args.includes("--list");
const targetEmail = getArg("--email");
const targetInstName = getArg("--institution") || "Punjab Technical University";

if (!isListOnly && !targetEmail) {
  console.error("❌ An email address must be provided via --email <email>");
  process.exit(1);
}

async function main() {
  try {
    console.log("🔗 Connecting to SkillOS PostgreSQL database...");

    if (isListOnly) {
      const learners = await sql`
        SELECT 
          l.id as learner_id,
          u.email,
          l.full_name,
          l.education_stage,
          l.institution_id,
          i.name as institution_name
        FROM tbl_learners l
        JOIN tbl_users u ON l.user_id = u.id
        LEFT JOIN tbl_institutions i ON l.institution_id = i.id
        ORDER BY l.created_at DESC;
      `;
      console.log(`\n📋 Current Learners in Database (${learners.length} total):`);
      console.table(learners);
      return;
    }

    // 1. Find the target institution
    const institutions = await sql`
      SELECT id, name, short_name, code, state 
      FROM tbl_institutions 
      WHERE name ILIKE ${`%${targetInstName}%`} OR short_name ILIKE ${`%${targetInstName}%`}
      ORDER BY id ASC
      LIMIT 1;
    `;

    if (institutions.length === 0) {
      console.error(`❌ Institution matching "${targetInstName}" not found in tbl_institutions.`);
      process.exit(1);
    }

    const institution = institutions[0];
    console.log(`\n🏫 Target Institution: "${institution.name}" (ID: ${institution.id})`);

    // 2. Find the target user and learner
    const users = await sql`
      SELECT u.id as user_id, u.email, u.user_name, l.id as learner_id, l.full_name, l.institution_id
      FROM tbl_users u
      LEFT JOIN tbl_learners l ON l.user_id = u.id
      WHERE u.email = ${targetEmail} OR u.user_name = ${targetEmail}
      LIMIT 1;
    `;

    if (users.length === 0) {
      console.error(`❌ User with email "${targetEmail}" not found in tbl_users.`);
      process.exit(1);
    }

    const user = users[0];
    if (!user.learner_id) {
      console.error(`❌ User "${user.email}" found, but has no corresponding record in tbl_learners.`);
      process.exit(1);
    }

    console.log(`👤 Found Student: "${user.full_name}" (${user.email})`);
    console.log(`   Current institution_id: ${user.institution_id ?? "null (None)"}`);

    // 3. Update the learner record with the institution ID
    const updated = await sql`
      UPDATE tbl_learners
      SET 
        institution_id = ${institution.id},
        custom_institution = null,
        updated_at = NOW()
      WHERE id = ${user.learner_id}
      RETURNING id, user_id, full_name, institution_id, updated_at;
    `;

    console.log("\n✅ Successfully updated student's institution in database!");
    console.log("--------------------------------------------------");
    console.log(`Student Email:    ${user.email}`);
    console.log(`Student Name:     ${user.full_name}`);
    console.log(`Learner ID:       ${updated[0].id}`);
    console.log(`Institution ID:   ${updated[0].institution_id}`);
    console.log(`Institution Name: ${institution.name}`);
    console.log(`Updated At:       ${updated[0].updated_at}`);
    console.log("--------------------------------------------------");

    // 4. Verification read
    const verify = await sql`
      SELECT 
        l.id as learner_id,
        u.email,
        l.full_name,
        l.education_stage,
        l.institution_id,
        i.name as institution_name
      FROM tbl_learners l
      JOIN tbl_users u ON l.user_id = u.id
      LEFT JOIN tbl_institutions i ON l.institution_id = i.id
      WHERE l.id = ${user.learner_id};
    `;
    console.log("\n🔍 Verification Query Result:");
    console.table(verify);

  } catch (err) {
    console.error("❌ Error executing script:", err);
    process.exit(1);
  } finally {
    await sql.close();
  }
}

main();

