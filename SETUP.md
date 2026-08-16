# Konfiguracja Firebase — krok po kroku

Aplikacja jest gotowa. Brakuje tylko podłączenia Twojego projektu Firebase.

## 1. Klucze konfiguracyjne

1. Wejdź do [konsoli Firebase](https://console.firebase.google.com/) → Twój projekt.
2. **Ustawienia projektu** (koło zębate) → sekcja **Twoje aplikacje** → wybierz aplikację **Web** (`</>`). Jeśli jej nie masz — dodaj nową aplikację web.
3. Skopiuj wartości z obiektu `firebaseConfig`.
4. W katalogu projektu skopiuj `.env.local.example` do `.env.local` i wklej wartości:

```bash
cp .env.local.example .env.local
```

```
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=twoj-projekt.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=twoj-projekt
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=twoj-projekt.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abcdef...
```

> `.env.local` jest w `.gitignore` — nie trafi do repozytorium.

## 2. Włącz usługi w konsoli

- **Authentication** → *Get started* → zakładka *Sign-in method* → włącz **Email/Password**.
- **Firestore Database** → *Create database* → tryb produkcyjny → wybierz region (np. `europe-central2`).
- **Storage** → *Get started* → tryb produkcyjny.

## 3. Wgraj reguły bezpieczeństwa

W repozytorium są gotowe pliki `firestore.rules` oraz `storage.rules`.
Wklej ich zawartość w konsoli:

- **Firestore Database → Rules** → wklej treść `firestore.rules` → *Publish*.
- **Storage → Rules** → wklej treść `storage.rules` → *Publish*.

(Opcjonalnie, przez Firebase CLI: `firebase deploy --only firestore:rules,storage`.)

## 4. Indeks Firestore (jeśli zażąda)

Zapytanie o matche używa `array-contains`. Gdyby konsola poprosiła o indeks
złożony, kliknij link z błędu w konsoli przeglądarki — Firebase utworzy go
automatycznie.

## 5. Uruchom

```bash
npm run dev
```

Otwórz http://localhost:3000, załóż konto, uzupełnij profil.
Żeby przetestować matche i czat — załóż **dwa konta** (np. w dwóch oknach
incognito), polubcie się nawzajem i napiszcie wiadomość.

## Uwaga

To aplikacja demonstracyjna. Zanim udostępnisz ją publicznie, zadbaj o:
zgodność z RODO (dane osobowe, zdjęcia), regulamin i politykę prywatności,
weryfikację wieku 18+, moderację treści oraz zgody na wykorzystanie zdjęć.
