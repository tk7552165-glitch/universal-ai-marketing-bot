
const express = require("express");

const app = express();
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Universal AI Marketing Bot</title>
    </head>
    <body style="font-family:Arial;background:#101827;color:white;padding:30px">
      <h1>UNIVERSAL AI MARKETING BOT</h1>
      <p>AI Marketing Engine</p>
      <p>Server: ONLINE</p>
      <p>AI: ${process.env.OPENAI_API_KEY ? "CONFIGURED" : "NOT CONFIGURED"}</p>
      <p><a style="color:#55d6be" href="/health">System Health</a></p>
    </body>
    </html>
  `);
});

app.get("/health", (req, res) => {
  res.json({
    status: "online",
    system: "Universal AI Marketing Bot",
    ai: process.env.OPENAI_API_KEY ? "configured" : "missing"
  });
});

app.post("/api/analyze", async (req, res) => {
  try {
    const { product, industry, market, price } = req.body;

    if (!product || typeof product !== "string") {
      return res.status(400).json({
        success: false,
        error: "Please enter a product or service"
      });
    }

    if (product.length > 2000) {
      return res.status(400).json({
        success: false,
        error: "Product description is too long"
      });
    }

    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: "OpenAI API key is not configured"
      });
    }

    const prompt = `
Bạn là chuyên gia nghiên cứu thị trường và marketing đa ngành.

Hãy phân tích sản phẩm sau:

Sản phẩm: ${product}
Ngành hàng: ${industry || "Tự xác định"}
Thị trường: ${market || "Việt Nam"}
Giá bán: ${price || "Chưa cung cấp"}

Trả kết quả bằng tiếng Việt, theo cấu trúc JSON:

{
  "industry": "Ngành hàng",
  "product_analysis": "Phân tích sản phẩm",
  "target_customers": [
    "Nhóm khách hàng 1",
    "Nhóm khách hàng 2"
  ],
  "customer_needs": [
    "Nhu cầu 1",
    "Nhu cầu 2"
  ],
  "marketing_channels": [
    "Kênh tiếp thị phù hợp"
  ],
  "content_ideas": [
    "Ý tưởng bài đăng 1",
    "Ý tưởng bài đăng 2",
    "Ý tưởng bài đăng 3"
  ],
  "facebook_post": "Bài đăng Facebook hoàn chỉnh",
  "tiktok_script": "Kịch bản video TikTok",
  "lead_strategy": "Chiến lược tìm kiếm khách hàng tiềm năng",
  "recommendations": [
    "Đề xuất 1",
    "Đề xuất 2"
  ]
}

Không được bịa số liệu thị trường hoặc khẳng định đã tìm thấy khách hàng thật.
Chỉ đưa ra phân tích và chiến lược có căn cứ từ dữ liệu đầu vào.
`;

    const response = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: "Bạn là chuyên gia AI Marketing đa ngành."
            },
            {
              role: "user",
              content: prompt
            }
          ],
          response_format: {
            type: "json_object"
          },
          temperature: 0.7
        }),
        signal: AbortSignal.timeout(60000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI error:", data);
      return res.status(502).json({
        success: false,
        error: "AI service request failed"
      });
    }

    const result = JSON.parse(
      data.choices[0].message.content
    );

    res.json({
      success: true,
      system: "Universal AI Marketing Bot",
      analysis: result
    });

  } catch (error) {
    console.error("Analysis error:", error.message);

    res.status(500).json({
      success: false,
      error: "Unable to analyze product"
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("Universal AI Marketing Bot running on " + PORT);
});

app.get("/test", (req, res) => {
  res.send(`
    <html>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <body style="font-family:Arial;padding:20px;background:#101827;color:white">
      <h2>UNIVERSAL AI MARKETING BOT</h2>
      <h3>AI PRODUCT ANALYZER</h3>

      <input id="product" placeholder="Nhập tên sản phẩm"
        style="width:95%;padding:12px">

      <br><br>

      <button onclick="analyze()"
        style="padding:14px;background:#16a085;color:white">
        PHÂN TÍCH SẢN PHẨM
      </button>

      <pre id="result" style="white-space:pre-wrap"></pre>

      <script>
      async function analyze() {
        const product = document.getElementById("product").value;
        const result = document.getElementById("result");

        if (!product.trim()) {
          result.textContent = "Vui lòng nhập sản phẩm";
          return;
        }

        result.textContent = "AI đang phân tích...";

        try {
          const r = await fetch("/api/analyze", {
            method: "POST",
            headers: {"Content-Type":"application/json"},
            body: JSON.stringify({product})
          });

          const data = await r.json();
          result.textContent = JSON.stringify(data, null, 2);

        } catch(e) {
          result.textContent = "Lỗi kết nối: " + e.message;
        }
      }
      </script>
    </body>
    </html>
  `);
});
