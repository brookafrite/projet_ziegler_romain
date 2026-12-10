import { Application, Router } from "express";
import { checkId } from "../utils/http";
import { checkJwt } from "./jwtMiddleware";
import pollutionController from "../controllers/pollution.controllers";

export default (app: Application): void => {
  const router = Router();

  // Vérifie le paramètre :id avant chaque route qui l'utilise (utils/http.ts)
  router.param("id", checkId);

  // Route GET /api/pollutions
  router.get("/", pollutionController.getAll);

  // Route GET /api/pollutions/:id
  router.get("/:id", pollutionController.getById);

  // Route POST /api/pollutions
  router.post("/", pollutionController.create);

  // Route PUT /api/pollutions/:id
  router.put("/:id", pollutionController.update);

  // Route PATCH /api/pollutions/:id/statut (avancement du traitement)
  router.patch("/:id/statut", pollutionController.updateStatut);

  // Route DELETE /api/pollutions/:id
  router.delete("/:id", pollutionController.remove);

  // Exposition sous /api/pollutions et /api/pollution (singulier et pluriel).
  // checkJwt passe avant le routeur : TOUTES ces routes demandent un jeton valide, sinon 401.
  app.use("/api/pollutions", checkJwt, router);
  app.use("/api/pollution", checkJwt, router);
};
