// Creates the staff account, or resets its password and role if it already exists.
import { createClient } from '@supabase/supabase-js';

const { SUPABASE_URL, SUPABASE_SECRET_KEY, STAFF_EMAIL, STAFF_PASSWORD } = process.env;
const missing = Object.entries({ SUPABASE_URL, SUPABASE_SECRET_KEY, STAFF_EMAIL, STAFF_PASSWORD })
  .filter(([, value]) => !value)
  .map(([name]) => name);
if (missing.length) {
  console.error(`Missing: ${missing.join(', ')}. See "Set up Supabase" in the README.`);
  process.exit(1);
}

const { auth } = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const account = {
  email: STAFF_EMAIL,
  password: STAFF_PASSWORD,
  email_confirm: true,
  app_metadata: { role: 'staff' },
};

async function findUser(email) {
  for (let page = 1; ; page += 1) {
    const { data, error } = await auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const user = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (user || data.users.length < 1000) return user;
  }
}

const existing = await findUser(STAFF_EMAIL);
const { error } = existing
  ? await auth.admin.updateUserById(existing.id, account)
  : await auth.admin.createUser(account);
if (error) throw error;
console.log(`${existing ? 'Updated' : 'Created'} staff account ${STAFF_EMAIL}`);
