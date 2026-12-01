import type { Express } from "express";
import { createPublicRouter } from "./public-routes";
import { createAdminRouter } from "./admin-routes";
import { createMemberRouter } from "./member-routes";
import { createRecruiterRouter } from "./recruiter-routes";
import { createChristmasPublicRouter, createChristmasAdminRouter } from "./christmas-routes";

export function registerGetMchongoRoutes(app: Express) {
  app.use("/api/gm", createPublicRouter());
  app.use("/api/gm/member", createMemberRouter());
  app.use("/api/gm/recruiter", createRecruiterRouter());
  app.use("/api/gm/challenge", createChristmasPublicRouter());
  app.use("/api/gm/challenge/admin", createChristmasAdminRouter());
  app.use("/api/gm/admin", createAdminRouter());
}
