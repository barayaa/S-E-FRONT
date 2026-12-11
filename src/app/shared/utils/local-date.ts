/**
 * Date du jour au format ISO (AAAA-MM-JJ), selon l'horloge locale de l'utilisateur.
 *
 * `new Date().toISOString().slice(0, 10)` donne la date UTC : à Niamey (UTC+1), entre minuit
 * et 1 h, elle renvoie la veille. Une date de paiement, d'écriture ou de saisie doit être
 * celle du calendrier de l'utilisateur.
 */
export function localToday(): string {
  return localIsoDate(new Date());
}

/** Une date JavaScript au format ISO, dans le calendrier local. */
export function localIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
