// Supabase Auth requires an email, so each username maps to an internal one.
export function usernameToEmail(username: string) {
  return `${username.toLowerCase()}@fotoguess.app`;
}

export function isValidUsername(username: string) {
  return /^[a-zA-Z0-9_]{3,20}$/.test(username);
}