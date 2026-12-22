// User yang sedang login (dari localStorage), atau null
export function readUser() {
  try {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    if (!token || !user) return null;
    return {
      name: (user.user_name || '').split(' ')[0],
      role: user.role,
      avatar: user.avatar_url || null,
    };
  } catch {
    return null;
  }
}
