// Inicjalizacja Firebase Admin po stronie SERWERA (API route).
// Lokalnie używa klucza service account z katalogu projektu lub
// GOOGLE_APPLICATION_CREDENTIALS; na Firebase App Hosting — poświadczeń
// domyślnych środowiska (ADC), bo plik klucza nie jest wdrażany.
import { readFileSync, readdirSync } from "node:fs";
import {
  getApps,
  initializeApp,
  cert,
  applicationDefault,
  type Credential,
} from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";

function resolveCredential(): Credential {
  const envPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (envPath) {
    try {
      return cert(JSON.parse(readFileSync(envPath, "utf8")));
    } catch {
      /* próbuj dalej */
    }
  }
  try {
    const keyFile = readdirSync(process.cwd()).find((f) =>
      /-firebase-adminsdk-.*\.json$/.test(f)
    );
    if (keyFile) {
      return cert(JSON.parse(readFileSync(keyFile, "utf8")));
    }
  } catch {
    /* brak pliku — użyj ADC */
  }
  return applicationDefault();
}

const app = getApps().length
  ? getApps()[0]
  : initializeApp({ credential: resolveCredential() });

export const adminDb = getFirestore(app);
export const adminAuth = getAuth(app);
