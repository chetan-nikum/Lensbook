// Secure admin provisioning. There is no admin sign-up page and the database
// refuses role changes from normal users, so admins are created only here.
//
//   node --env-file=.env.local scripts/create-admin.mjs admin@example.com "A-strong-password-123"
//
// If the email already has an account, it is promoted to admin (password unchanged).
import { adminClient, ensureUser } from "./_admin-client.mjs";

const [email, password, ...nameParts] = process.argv.slice(2);
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Usage: node --env-file=.env.local scripts/create-admin.mjs <email> "<password>" [full name]');
  process.exit(1);
}

const supabase = adminClient();
const { user, created } = await ensureUser(supabase, {
  email,
  password: password || undefined,
  fullName: nameParts.join(" ") || "Lensbook Admin",
});
if (created && (!password || password.length < 12)) {
  console.error("Use a password of at least 12 characters for admin accounts.");
  await supabase.auth.admin.deleteUser(user.id);
  process.exit(1);
}

const { error } = await supabase.from("profiles").update({ role: "admin", status: "active" }).eq("id", user.id);
if (error) {
  console.error("Could not promote the account:", error.message);
  process.exit(1);
}
await supabase.from("audit_log").insert({ actor_id: null, action: "account.admin_provisioned", entity: "profile", entity_id: user.id, details: { email, via: "scripts/create-admin.mjs" } });
console.log(`${created ? "Created" : "Promoted"} admin: ${email}`);
