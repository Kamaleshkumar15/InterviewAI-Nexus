import { apiRequest, clearToken, getToken, setToken } from './api';

const AVATAR_PREFIX = 'interviewai:avatar:';
const DEMO_EMAIL = 'demo@interviewai.dev';
const DEMO_PASSWORD = 'demo1234';

function readLocalAvatar(userId) {
  if (!userId) return null;
  try {
    return window.localStorage.getItem(AVATAR_PREFIX + userId) || null;
  } catch {
    return null;
  }
}

function writeLocalAvatar(userId, dataUrl) {
  if (!userId) return;
  try {
    if (dataUrl) {
      window.localStorage.setItem(AVATAR_PREFIX + userId, dataUrl);
    } else {
      window.localStorage.removeItem(AVATAR_PREFIX + userId);
    }
  } catch {
    // ignore quota errors
  }
}

export function mapProfileToUser(profile, fallbackUser = null) {
  const u = profile?.user || fallbackUser;
  if (!u) return null;
  const localAvatar = readLocalAvatar(u.id);
  return {
    id: u.id,
    name: u.full_name || u.name || 'User',
    email: u.email,
    phone: profile?.phone || '',
    education: profile?.education || '',
    currentRole: profile?.current_role || 'Frontend Developer',
    experienceLevel: profile?.experience_level || 'Fresher',
    yearsExperience: profile?.years_experience ?? null,
    bio: profile?.bio || '',
    skills: Array.isArray(profile?.skills) ? profile.skills : [],
    avatar: localAvatar || profile?.avatar_url || null,
    createdAt: u.created_at,
  };
}

export async function getSessionUser() {
  if (!getToken()) return null;
  try {
    const profile = await apiRequest('/profile');
    return mapProfileToUser(profile);
  } catch {
    clearToken();
    return null;
  }
}

export async function login({ email, password, remember = true }) {
  const normalizedEmail = email.trim().toLowerCase();
  try {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      auth: false,
      body: { email: normalizedEmail, password },
    });
    setToken(data.access_token, remember);
    const profile = await apiRequest('/profile');
    return { user: mapProfileToUser(profile, data.user) };
  } catch (error) {
    // Auto-provision the built-in demo credentials on a fresh backend database
    if (normalizedEmail === DEMO_EMAIL && password === DEMO_PASSWORD && error.status === 401) {
      try {
        const reg = await apiRequest('/auth/register', {
          method: 'POST',
          auth: false,
          body: { full_name: 'Jordan Ellis', email: DEMO_EMAIL, password: DEMO_PASSWORD },
        });
        setToken(reg.access_token, remember);
        const profile = await apiRequest('/profile', {
          method: 'PUT',
          body: {
            full_name: 'Jordan Ellis',
            phone: '+91 98765 43210',
            education: 'B.E. Computer Science, Anna University',
            current_role: 'Frontend Developer',
            experience_level: '1–2 Years',
            years_experience: 2,
            skills: ['React', 'JavaScript', 'Node.js', 'SQL', 'Communication'],
          },
        });
        return { user: mapProfileToUser(profile, reg.user) };
      } catch (seedError) {
        return { error: seedError.message || 'Could not sign in with demo account.' };
      }
    }
    return { error: error.message || 'Incorrect email or password.' };
  }
}

export async function register({ name, email, password }) {
  try {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      auth: false,
      body: {
        full_name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      },
    });
    setToken(data.access_token, true);
    const profile = await apiRequest('/profile');
    return { user: mapProfileToUser(profile, data.user) };
  } catch (error) {
    return { error: error.message || 'Could not create account.' };
  }
}

export function logout() {
  clearToken();
}

export async function updateProfile(userId, patch) {
  const payload = {};
  if (patch.name !== undefined) payload.full_name = patch.name;
  if (patch.phone !== undefined) payload.phone = patch.phone;
  if (patch.education !== undefined) payload.education = patch.education;
  if (patch.currentRole !== undefined) payload.current_role = patch.currentRole;
  if (patch.experienceLevel !== undefined) payload.experience_level = patch.experienceLevel;
  if (patch.yearsExperience !== undefined) payload.years_experience = patch.yearsExperience;
  if (patch.bio !== undefined) payload.bio = patch.bio;
  if (patch.skills !== undefined) payload.skills = patch.skills;

  if (patch.avatar !== undefined) {
    if (!patch.avatar) {
      writeLocalAvatar(userId, null);
      payload.avatar_url = null;
    } else if (patch.avatar.length > 500) {
      // Backend avatar_url column is capped at 500 chars; keep data-URL previews locally.
      writeLocalAvatar(userId, patch.avatar);
      payload.avatar_url = null;
    } else {
      writeLocalAvatar(userId, null);
      payload.avatar_url = patch.avatar;
    }
  }

  try {
    const profile = await apiRequest('/profile', {
      method: 'PUT',
      body: payload,
    });
    return { user: mapProfileToUser(profile) };
  } catch (error) {
    return { error: error.message || 'Could not update profile.' };
  }
}

export async function changePassword(currentPassword, nextPassword) {
  try {
    await apiRequest('/auth/change-password', {
      method: 'POST',
      body: {
        current_password: currentPassword,
        new_password: nextPassword,
      },
    });
    return { success: true };
  } catch (error) {
    return { error: error.message || 'Could not update password.' };
  }
}
