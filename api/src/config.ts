export interface DatabaseConfig {
  host: string;
  port: string;
  user: string;
  password: string;
  bdname: string;
}

export interface AppConfig {
  BDD: DatabaseConfig;
}

// Les identifiants ne sont jamais écrits dans le code (il est public sur GitHub) :
// ils viennent des variables d'environnement. Les valeurs par défaut correspondent
// à la base PostgreSQL locale décrite dans api/README.md.
// Sur Render, DATABASE_URL est fournie automatiquement et prend le dessus (voir models/index.ts).
export const config: AppConfig = {
  BDD: {
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || "5432",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "postgres",
    bdname: process.env.DB_NAME || "pollution_db"
  }
};

/**
 * Clé secrète qui signe les jetons JWT (algorithme HS256) : celui qui la connaît peut fabriquer
 * un jeton valide, elle ne doit donc jamais être écrite dans le code (le dépôt est public).
 * - Sur Render : variable ACCESS_TOKEN_SECRET, générée au hasard par le Blueprint (render.yaml).
 * - En local : une clé de développement est utilisée si la variable manque.
 * En production, l'API refuse de démarrer sans clé plutôt que de signer avec une clé connue de tous.
 */
function readAccessTokenSecret(): string {
  const secret = process.env.ACCESS_TOKEN_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("La variable ACCESS_TOKEN_SECRET est obligatoire en production.");
  }
  console.warn("ACCESS_TOKEN_SECRET absente : clé de développement utilisée (à ne jamais faire en production).");
  return "dev_secret_key_change_in_production";
}

export const ACCESS_TOKEN_SECRET: string = readAccessTokenSecret();

/**
 * Durée de vie du jeton d'accès : 30 minutes, comme dans le cours.
 * Elle se change sans toucher au code, par exemple pour le cas 5 de l'exercice :
 * ACCESS_TOKEN_EXPIRES_IN=5s npm run dev
 */
export const ACCESS_TOKEN_EXPIRES_IN: string = process.env.ACCESS_TOKEN_EXPIRES_IN || "1800s";

export const { BDD } = config;
export default config;
