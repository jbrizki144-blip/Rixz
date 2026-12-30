const supabase = require('./supabase');

async function notifyAdmins(type, title, message, ref_id = null) {
  const { error } = await supabase.from('admin_notifications').insert({
    type, title, message, ref_id, is_read: false
  });
  if (error) console.error('notifyAdmins error:', error.message);
}

async function notifyAllUsers(type, title, message) {
  const { data: users } = await supabase.from('profiles').select('id').eq('role', 'user');
  if (!users || users.length === 0) return 0;
  const rows = users.map(u => ({ user_id: u.id, type, title, message, is_read: false }));
  const { error } = await supabase.from('user_notifications').insert(rows);
  if (error) console.error('notifyAllUsers error:', error.message);
  return users.length;
}

module.exports = { notifyAdmins, notifyAllUsers };