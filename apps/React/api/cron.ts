// Función 2 de 2 del proyecto: limpieza diaria de espacios caducados (cron de vercel.json).
// La limpieza perezosa en cada alta de espacio cubre el resto del día.
import { json } from "../server/http/problem.js";
import { validCronAuth } from "../server/http/security.js";
import { purgeExpired } from "../server/platform/index.js";

export default {
  async fetch(req: Request): Promise<Response> {
    if (!validCronAuth(req)) return json({ error: "unauthorized" }, { status: 401 });
    let purged = 0;
    for (let i = 0; i < 40; i++) {
      const n = await purgeExpired(10);
      purged += n;
      if (n < 10) break;
    }
    return json({ purged });
  },
};
