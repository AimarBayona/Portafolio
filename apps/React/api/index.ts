// Función 1 de 2 del proyecto: toda la API de ATLAS (/api/atlas/*, reescrita aquí por vercel.json).
import { handle } from "../server/atlas/router.js";

export default { fetch: handle };
