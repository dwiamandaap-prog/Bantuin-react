export function normalizeUser(user) {
  if (!user) return null

  return {
    ...user,
    fullName: user.name ?? '',
    major: user.prodi ?? '',
    faculty: user.fakultas ?? '',
    avatarUrl: user.avatar_url ?? '',
  }
}

export function buildProfile(user) {
  return {
    fullName: user?.name ?? '',
    nim: user?.nim ?? '',
    major: user?.prodi ?? '',
    faculty: user?.fakultas ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    avatarUrl: user?.avatar_url ?? '',
  }
}

// Syarat sebelum user boleh memakai fitur utama (FR-04).
export function isProfileComplete(profile) {
  return Boolean(
    profile?.fullName?.trim() &&
      profile?.nim?.trim() &&
      profile?.major?.trim() &&
      profile?.faculty?.trim() &&
      profile?.phone?.trim() &&
      profile?.email?.trim(),
  )
}