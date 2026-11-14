// Dev tool: sample students, lessons, payments and materials for the throwaway test tutor
// (DEV_TEST_EMAIL in .env.local). Dates are relative to now, so the sample never goes stale.
//   node scripts/seed-demo.mjs add      replace the test tutor's data with the sample
//   node scripts/seed-demo.mjs remove   delete the test tutor's students (and everything under them)
//   node scripts/seed-demo.mjs purge    delete the test tutor's account entirely
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
const email = process.env.DEV_TEST_EMAIL;
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const must = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};
const token = () => crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "").slice(0, 8);

if (!email) throw new Error("Set DEV_TEST_EMAIL in .env.local");
const tutor = must(await admin.from("tutors").select("user_id").eq("email", email).maybeSingle());
const command = process.argv[2];

if (command === "purge") {
  const users = must(await admin.auth.admin.listUsers({ perPage: 1000 })).users.filter((u) => u.email === email);
  for (const user of users) {
    const files = must(await admin.from("materials").select("storage_key").eq("tutor_id", user.id).not("storage_key", "is", null));
    if (files.length) await admin.storage.from("materials").remove(files.map((f) => f.storage_key));
    must(await admin.auth.admin.deleteUser(user.id));
  }
  console.log(`purged ${users.length} account(s) for ${email}`);
  process.exit(0);
}

if (!tutor) throw new Error(`No tutor profile for ${email}. Sign up in the app first.`);
const tutorId = tutor.user_id;

const files = must(await admin.from("materials").select("storage_key").eq("tutor_id", tutorId).not("storage_key", "is", null));
if (files.length) await admin.storage.from("materials").remove(files.map((f) => f.storage_key));
must(await admin.from("students").delete().eq("tutor_id", tutorId).select("id"));
if (command === "remove") {
  console.log("removed the sample data");
  process.exit(0);
}

// A lesson `days` from today at `hour`:00 UTC. Negative days are in the past.
const at = (days, hour, minute = 0) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour, minute, 0, 0);
  return d;
};
// A lesson that starts `hours` from now, on the hour, so it is always still ahead.
const soon = (hours) => {
  const d = new Date(Date.now() + hours * 3_600_000);
  d.setUTCMinutes(0, 0, 0);
  return d;
};
const day = (days) => at(days, 12).toISOString().slice(0, 10);

const students = must(
  await admin
    .from("students")
    .insert(
      [
        { name: "Alex Jansen", subject: "Maths, Year 10", hue: 0, parent_name: "Sofie Jansen", parent_email: "sofie.jansen@example.com", parent_phone: "+31 6 1234 5678" },
        { name: "Mila Costa", subject: "English, IGCSE", hue: 3, rate_cents: 5000, parent_name: "Rui Costa", parent_email: "rui.costa@example.com", parent_phone: "+351 912 345 678", notes: "Exam in May. Struggles with timed essays; strong on reading." },
        { name: "Noah Fischer", subject: "Physics, A-level", hue: 2, parent_name: "Anna Fischer", parent_email: "anna.fischer@example.com", parent_phone: "+49 151 2345 6789" },
        { name: "Léa Dubois-Martin", subject: "French conversation", hue: 4, lesson_minutes: 45, parent_name: "Camille Dubois", parent_email: "camille.dubois@example.com" },
        { name: "Tomás Silva", subject: "Maths, Year 8", hue: 1, rate_cents: 4000, parent_name: "Inês Silva", parent_phone: "+351 913 222 111" },
      ].map((s) => ({ ...s, tutor_id: tutorId, portal_token: token() })),
    )
    .select("id, name"),
);
const id = Object.fromEntries(students.map((s) => [s.name.split(" ")[0], s.id]));

const lesson = (student, startsAt, minutes, status, price, extra = {}) => ({
  tutor_id: tutorId,
  student_id: id[student],
  starts_at: startsAt.toISOString(),
  ends_at: new Date(startsAt.getTime() + minutes * 60_000).toISOString(),
  minutes,
  status,
  price_cents: price,
  charged: status === "completed" || status === "missed",
  ...extra,
});

must(
  await admin
    .from("lessons")
    .insert([
      lesson("Alex", at(-12, 17), 60, "completed", 4500, { topic: "Factorising quadratics", summary: "Factorising quadratics with a leading coefficient of 1. Alex was quick once he started listing factor pairs.", homework: "Worksheet 3, questions 1 to 12." }),
      lesson("Alex", at(-5, 17), 60, "completed", 4500, { topic: "Completing the square", summary: "Completing the square, and using it to find the turning point of a parabola.", homework: "Finish the turning-point sheet and try the two stretch questions.", private_notes: "Needs more practice with negative coefficients." }),
      lesson("Alex", at(-2, 17), 60, "completed", 4500, { topic: "Past paper practice", summary: "Past paper 2, questions 1 to 8 under timed conditions. 31 out of 40.", homework: "Correct questions 4 and 7, and bring the paper next time." }),
      lesson("Alex", at(2, 17), 60, "scheduled", 4500, { topic: "Quadratics: the discriminant" }),
      lesson("Alex", at(9, 17), 60, "scheduled", 4500),
      lesson("Alex", at(16, 17), 60, "scheduled", 4500),
      lesson("Mila", at(-11, 16), 60, "completed", 5000, { topic: "Essay structure", summary: "Planning a five-paragraph argument and writing strong topic sentences.", homework: "Plan (do not write) the essay on page 42." }),
      lesson("Mila", at(-4, 16), 60, "completed", 5000, { topic: "Timed essay", summary: "One timed essay in 40 minutes, then we marked it together against the scheme." }),
      lesson("Mila", at(-1, 18), 60, "scheduled", 5000, { topic: "Unseen poetry" }),
      lesson("Mila", at(3, 16), 60, "scheduled", 5000, { topic: "Unseen poetry, part 2" }),
      lesson("Noah", at(-10, 19), 60, "completed", 4500, { topic: "Circular motion", summary: "Centripetal force, with three worked exam questions.", homework: "Questions 5 to 9 from the mechanics booklet." }),
      lesson("Noah", at(-3, 19), 60, "missed", 4500, { topic: "Gravitational fields", summary: "Noah did not join. We will cover gravitational fields next week." }),
      lesson("Noah", at(4, 19), 60, "scheduled", 4500, { topic: "Gravitational fields" }),
      lesson("Léa", at(-9, 15), 45, "completed", 3375, { topic: "Passé composé", summary: "Talking about last weekend using the passé composé. Good progress with être verbs.", homework: "Record a one-minute voice note about your week." }),
      lesson("Léa", at(-2, 15), 45, "cancelled", 3375, { summary: "Cancelled: school trip." }),
      lesson("Léa", soon(3), 45, "scheduled", 3375, { topic: "Describing people" }),
      lesson("Léa", at(5, 15), 45, "scheduled", 3375),
      lesson("Tomás", at(-1, 15), 60, "scheduled", 4000, { topic: "Fractions and ratios" }),
      lesson("Tomás", soon(5), 60, "scheduled", 4000, { topic: "Ratios in recipes" }),
      lesson("Tomás", at(2, 15, 30), 60, "scheduled", 4000),
      lesson("Tomás", at(6, 15), 60, "scheduled", 4000),
    ])
    .select("id"),
);

must(
  await admin
    .from("transactions")
    .insert(
      [
        { student_id: id.Alex, kind: "payment", amount_cents: 4500, occurred_on: day(-11), method: "Bank transfer" },
        { student_id: id.Mila, kind: "payment", amount_cents: 10000, occurred_on: day(-4), method: "Bank transfer", note: "First two lessons" },
        { student_id: id["Léa"], kind: "payment", amount_cents: 6000, occurred_on: day(-9), method: "Cash" },
        { student_id: id.Noah, kind: "charge", amount_cents: 1850, occurred_on: day(-10), note: "A-level mechanics workbook" },
      ].map((t) => ({ ...t, tutor_id: tutorId })),
    )
    .select("id"),
);

must(
  await admin
    .from("materials")
    .insert(
      [
        { student_id: id.Alex, kind: "link", title: "Khan Academy: quadratics practice", url: "https://www.khanacademy.org/math/algebra/x2f8bb11595b61c86:quadratic-functions-equations" },
        { student_id: id.Alex, kind: "note", title: "Formula sheet: quadratics", body: "Quadratic formula: x = (-b ± √(b² - 4ac)) / 2a\nDiscriminant: b² - 4ac. Positive: two roots. Zero: one. Negative: none.\nTurning point of (x + p)² + q is (-p, q)." },
      ].map((m) => ({ ...m, tutor_id: tutorId })),
    )
    .select("id"),
);

console.log(`seeded ${students.length} sample students for ${email}`);
