// Katalog zainteresowań (jak w makiecie)
export const INTERESTS = [
  "kino", "książki", "psychologia", "gotowanie", "planszówki", "koty",
  "bieganie", "ceramika", "muzyka", "spacery", "kawa", "gry",
  "fotografia", "joga", "anime", "podcasty", "rower", "wspinaczka",
  "prawo", "programowanie", "teatr", "pieczenie",
];

// Lista miast do wyboru (polskie ośrodki akademickie)
export const CITIES = [
  "Warszawa", "Kraków", "Łódź", "Wrocław", "Poznań", "Gdańsk", "Gdynia",
  "Szczecin", "Bydgoszcz", "Toruń", "Lublin", "Białystok", "Katowice",
  "Gliwice", "Częstochowa", "Rzeszów", "Kielce", "Olsztyn", "Opole",
  "Zielona Góra", "Gorzów Wielkopolski",
];

// Prompty pisarskie na profil (odpowiedzi zamiast długiego opisu).
// Wszystkie są opcjonalne — użytkownik wypełnia dowolne.
export const QUESTIONS = [
  "Idealna sobota to…",
  "Wolę wyjść, kiedy…",
  "Zapytaj mnie o…",
  "Miejsce, w którym czuję spokój…",
  "Ostatnia rzecz, która mnie zachwyciła…",
  "Mógłbym/mogłabym godzinami pisać o…",
  "Nietypowa rzecz, którą lubię…",
  "Najlepsza rada, jaką dostałem/am…",
];

export const MAX_INTERESTS = 5;
export const HOURLY_LIMIT = 8;

// Etykieta energii społecznej 0–100
export function energyLabel(energy: number): string {
  if (energy < 34) return "Kawa we dwie";
  if (energy < 67) return "Kameralnie";
  return "Lubię imprezy";
}
