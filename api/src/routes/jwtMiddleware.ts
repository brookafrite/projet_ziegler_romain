import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import { ACCESS_TOKEN_SECRET } from "../config";

// Ajoute la propriété « token » aux requêtes Express : le contenu du jeton vérifié,
// que les contrôleurs pourront lire (req.token.id, req.token.role…).
declare global {
  namespace Express {
    interface Request {
      token?: JwtPayload;
    }
  }
}

/**
 * Middleware checkJwt : placé devant un routeur, il laisse passer la requête seulement si elle
 * porte un jeton valide, dans l'en-tête « Authorization: Bearer <jeton> ». Sinon : 401.
 * Il vérifie, dans l'ordre :
 * 1. que l'en-tête existe (cas 3 de l'exercice) ;
 * 2. qu'il suit le schéma « Bearer <jeton> » (cas 4) ;
 * 3. la signature HS256 avec la clé secrète : un jeton modifié est refusé (cas 4) ;
 * 4. la date d'expiration « exp » : un jeton périmé est refusé (cas 5).
 */
export const checkJwt = (req: Request, res: Response, next: NextFunction): void => {
  const header = req.headers.authorization;
  if (!header) {
    res.status(401).json({ message: "Jeton manquant : connectez-vous." });
    return;
  }

  const [scheme, token, ...rest] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token || rest.length > 0) {
    res.status(401).json({ message: "En-tête Authorization invalide : attendu « Bearer <jeton> »." });
    return;
  }

  try {
    // verify() recalcule la signature et contrôle « exp » ; il lève une erreur au moindre problème.
    // On impose HS256 : un jeton qui annoncerait un autre algorithme (ou « none ») est refusé.
    const payload = jwt.verify(token, ACCESS_TOKEN_SECRET, { algorithms: ["HS256"] });
    if (typeof payload === "string") throw new Error("Contenu de jeton inattendu");
    req.token = payload;
    next();
  } catch (err: unknown) {
    const message = err instanceof jwt.TokenExpiredError
      ? "Jeton expiré : reconnectez-vous."
      : "Jeton invalide.";
    res.status(401).json({ message });
  }
};

export default { checkJwt };
