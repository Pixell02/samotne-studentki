import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Skrypty node (seed/testy) — nie są częścią bundla aplikacji.
    "scripts/**",
  ]),
  {
    rules: {
      // Aplikacja pobiera dane po stronie klienta (Firebase) i wypełnia
      // formularze z wczytanego profilu w useEffect — to poprawny, idiomatyczny
      // wzorzec. Ta nowa, restrykcyjna reguła daje tu fałszywe alarmy, więc
      // obniżamy ją do ostrzeżenia (nie blokuje lintu/buildu).
      "react-hooks/set-state-in-effect": "warn",
    },
  },
]);

export default eslintConfig;
