/** O Supabase exige um e-mail; cada nome de usuário corresponde a um endereço interno. */
export function loginEmail(username: string) {
  return `${username.trim().toLowerCase()}@usuarios.ordem-vtt.invalid`;
}
