import { app } from "./app.js";
import { env } from "./config/env.js";
import { httpServerHandler } from "cloudflare:node";

const PORT = Number(env.PORT);


app.listen(PORT, () => {
  console.info(`Erratum API listening on port ${env.PORT}`);
});

export default httpServerHandler({ port: PORT });