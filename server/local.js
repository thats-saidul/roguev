// server/local.js
// Starts the server on your own computer. Vercel does not use this file.
import app from "./src/index.js";

const port = Number(process.env.PORT || 4000);

app.listen(port, () => {
  console.log(`RogueV API running at http://localhost:${port}`);
});
