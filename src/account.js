// Owner accounts. Loaded only when needed: visitors who just browse never download it.
import { sb } from './sb.js';
const KNOWN = ['bad_name', 'bad_phone', 'bad_data', 'too_many', 'forbidden', 'no_account'];
const code = ({ message: m }) => (KNOWN.includes(m) ? m : /Invalid login/i.test(m) ? 'login' : /already registered/i.test(m) ? 'exists' : /not confirmed/i.test(m) ? 'confirm' : /rate limit|security purposes/i.test(m) ? 'too_many' : /password/i.test(m) ? 'weak' : /email/i.test(m) ? 'bad_email' : 'net');
const ok = ({ data, error }) => { if (error) throw new Error(code(error)); return data; };
export async function me() {
  const u = (await sb.auth.getSession()).data.session?.user; if (!u) return null;
  const [p, admin] = await Promise.all([sb.from('profiles').select('name,phone').eq('user_id', u.id).maybeSingle(), sb.rpc('is_admin')]);
  return { email: u.email, name: p.data?.name || u.user_metadata?.name || '', phone: p.data?.phone || u.user_metadata?.phone || '', admin: admin.data === true };
}
export const signIn = async (email, password) => { ok(await sb.auth.signInWithPassword({ email, password })); return me(); };
export async function signUp({ email, password, name, phone }) {
  const d = ok(await sb.auth.signUp({ email, password, options: { data: { name, phone }, emailRedirectTo: location.origin + '/#compte' } }));
  if (!d.session) throw new Error(d.user?.identities?.length === 0 ? 'exists' : 'confirm'); // "Confirm email" is on in Supabase
  ok(await sb.rpc('save_profile', { p_name: name, p_phone: phone })); return me();
}
export const signOut = () => sb.auth.signOut({ scope: 'local' });
export const forgot = async (email) => ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/' }));
export const newPassword = async (password) => ok(await sb.auth.updateUser({ password }));
export const onRecovery = (f) => sb.auth.onAuthStateChange((e) => { if (e === 'PASSWORD_RECOVERY') setTimeout(f); });
export const submitListing = async (p) => ok(await sb.rpc('submit_listing', { p }));
export async function dropPhoto(token, i, blob) {
  const { error } = await sb.storage.from('drops').upload(`${token}/${i}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`, blob, { contentType: blob.type });
  if (error && !/already exists|Duplicate/i.test(error.message)) throw new Error('net'); // a retry after a lost answer finds its own photo
}
export const mine = async () => ok(await sb.rpc('my_listings'));
export const setStatus = async (id, status) => ok(await sb.rpc('owner_status', { p_listing: id, p_status: status }));
export const busyOf = async (id) => ok(await sb.from('busy').select('*').eq('listing_id', id).order('starts'));
export const block = async (id, from, to) => ok(await sb.rpc('owner_busy', { p_listing: id, p_from: from, p_to: to }));
export const unblock = async (id) => ok(await sb.rpc('owner_free', { p_id: id }));
