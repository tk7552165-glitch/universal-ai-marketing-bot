
const express = require("express");

const app = express();
app.use(express.json());

app.get("/", (req, res) => {
  res.send(`
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Universal AI Marketing Bot</title>
      </head>
      <body style="font-family:Arial;padding:30px;background:#101827;color:white">
        <h1>UNIVERSAL AI MARKETING BOT</h1>
        <p>Marketing automation system is running.</p>
        <p>Status: ONLINE</p>
        <a href="/health" style="color:#55d6be">Check system API</a>
      </body>
    </html>
  `);
});

app.get("/health", (req, res) => {
  res.json({
    status: "online",
    system: "Universal AI Marketing Bot",
    version: "1.0.0"
  });
});

app.post("/api/analyze", (req, res) => {
  const { product, industry, audience } = req.body;

  if (!product) {
    return res.status(400).json({
      error: "Product is required"
    });
  }

  res.json({
    success: true,
    product,
    industry: industry || "AI will classify",
    audience: audience || "AI will analyze",
    message: "Analysis request received"
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("Marketing Bot running on port " + PORT);
});
