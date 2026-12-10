import { Application, Router } from "express";
import { checkId } from "../utils/http";
import { checkJwt } from "./jwtMiddleware";
import userController from "../controllers/user.controllers";

export default (app: Application): void => {
  const router = Router();

  // Vérifie le paramètre :id avant chaque route qui l'utilise (utils/http.ts)
  router.param("id", checkId);

  // Routes publiques : on ne peut pas avoir de jeton avant de s'être connecté ou inscrit
  // Route POST /api/users/login : renvoie le jeton dans l'en-tête Authorization
  router.post("/login", userController.login);

  // Route POST /api/users (inscription)
  router.post("/", userController.create);

  // Routes protégées : il faut un jeton valide (checkJwt), sinon 401
  // Route GET /api/users
  router.get("/", checkJwt, userController.getAll);

  // Route GET /api/users/:id
  router.get("/:id", checkJwt, userController.getById);

  // Route DELETE /api/users/:id
  router.delete("/:id", checkJwt, userController.remove);

  // Exposition sous /api/users et /api/utilisateur (nom utilisé par l'exercice 06 et le cours)
  app.use("/api/users", router);
  app.use("/api/utilisateur", router);
};
