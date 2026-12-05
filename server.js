

const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));

// TRANG CHỦ
app.get("/", (req, res) => {
  res.send("UNIVERSAL AI MARKETING BOT is running!");
});

// KIỂM TRA MÁY CHỦ
app.get("/health", (req, res) => {
  res.json({
    status: "online",
    system: "Universal AI Marketing Bot",
    ai: process.env.GROQ_API_KEY ? "configured" : "missing"
  });
});

// GIAO DIỆN TEST
app.get("/test", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Universal AI Marketing Bot</title>
    </head>
    <body style="font-family:Arial;padding:20px;background:#101827;color:white">
      <h2>UNIVERSAL AI MARKETING BOT</h2>
      <h3>AI PRODUCT ANALYZER</h3>

      <input id="product"
        placeholder="Nhập tên sản phẩm"
        style="width:95%;padding:12px">

      <br><br>

      <button onclick="analyze()"
        style="padding:14px;background:#16a085;color:white;border:0">
        PHÂN TÍCH SẢN PHẨM
      </button>

      <pre id="result"
        style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>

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
            const response = await fetch("/api/analyze", {
              method: "POST",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({ product })
            });

            const data = await response.json();
            result.textContent = JSON.stringify(data, null, 2);

          } catch (error) {
            result.textContent = "Lỗi kết nối: " + error.message;
          }
        }
      </script>
    </body>
    </html>
  `);
});

// PHÂN TÍCH SẢN PHẨM BẰNG GROQ AI

app.get("/dashboard", (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Universal AI Marketing</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#101827;color:white;font-family:Arial}
header{padding:22px;background:#172338}
header h2{margin:0;color:#42d6b0}
header p{color:#aab8ca;font-size:13px}
main{padding:18px;max-width:850px;margin:auto}
.card{background:#1b2940;padding:18px;border-radius:14px;margin-bottom:16px}
input,textarea{width:100%;padding:14px;border-radius:8px;border:0;margin:12px 0;font-size:15px}
button{background:#16a085;color:white;border:0;padding:14px;border-radius:9px;font-weight:bold;width:100%;cursor:pointer}
.result{white-space:pre-wrap;overflow-wrap:anywhere;color:#b9f5df}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.item{background:#243650;padding:15px;border-radius:10px}
</style>
</head>
<body>
<header>
<h2>UNIVERSAL AI</h2>
<p>MARKETING AUTOMATION DASHBOARD</p>
</header>
<main>
<div class="card">
<h3>Xin chào! 👋</h3>
<p>Trung tâm điều khiển AI Marketing của bạn.</p>
<div class="grid">
<div class="item">🧠<br><b>AI Analyzer</b></div>
<div class="item">👥<br><b>Khách hàng</b></div>
<div class="item">✍️<br><b>AI Content</b></div>
<div class="item">📅<br><b>Chiến dịch</b></div>
</div>
</div>

<div class="card">
<h3>🧠 PHÂN TÍCH SẢN PHẨM</h3>
<input id="product" placeholder="Nhập tên sản phẩm...">
<button onclick="analyze()">PHÂN TÍCH BẰNG AI</button>
</div>

<div class="card">
<h3>📊 KẾT QUẢ PHÂN TÍCH</h3>
<pre id="result" class="result">Kết quả sẽ xuất hiện tại đây...</pre>
</div>
</main><div class="card">
<h3>✍️ AI CONTENT GENERATOR</h3>
<input id="contentProduct" placeholder="Nhập tên sản phẩm...">
<select id="contentPlatform">
<option>Facebook</option>
<option>TikTok</option>
<option>Facebook và TikTok</option>
</select>
<select id="contentTone">
<option>Thu hút, tự nhiên</option>
<option>Chuyên nghiệp</option>
<option>Hài hước</option>
</select>
<button onclick="generateContent()">TẠO NỘI DUNG AI</button>
<pre id="contentResult" class="result">Nội dung sẽ xuất hiện ở đây...</pre>
</div>

async function generateContent() {
  const product = document.getElementById("contentProduct").value;
  const platform = document.getElementById("contentPlatform").value;
  const tone = document.getElementById("contentTone").value;
  const result = document.getElementById("contentResult");

  if (!product.trim()) {
    result.textContent = "Vui lòng nhập tên sản phẩm!";
    return;
  }

  result.textContent = "AI đang tạo nội dung...";

  try {
    const response = await fetch("/api/content", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({product, platform, tone})
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Có lỗi xảy ra");
    }

    result.textContent = data.content;
  } catch (error) {
    result.textContent = "Lỗi: " + error.message;
  }
}
<script>
async function analyze(){
 const product=document.getElementById("product").value;
 const result=document.getElementById("result");
 if(!product.trim()){
   result.textContent="Vui lòng nhập sản phẩm";
   return;
 }
 result.textContent="AI đang phân tích...";
 try{
   const response=await fetch("/api/analyze",{
     method:"POST",
     headers:{"Content-Type":"application/json"},
     body:JSON.stringify({product})
   });
   const data=await response.json();
   result.textContent=JSON.stringify(data,null,2);
 }catch(error){
   result.textContent="Lỗi kết nối: "+error.message;
 }
}
</script>
</body>
</html>
  `);
});

app.post("/api/content", async (req, res) => {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: "Missing GROQ_API_KEY"
      });
    }

    const { product, platform, tone } = req.body || {};

    if (!product || typeof product !== "string") {
      return res.status(400).json({
        success: false,
        error: "Please enter a product"
      });
    }

    const prompt = `
Bạn là chuyên gia sáng tạo nội dung marketing.
Hãy tạo nội dung quảng cáo cho sản phẩm: ${product}
Nền tảng: ${platform || "Facebook và TikTok"}
Phong cách: ${tone || "Thu hút, tự nhiên"}

Trả lời bằng tiếng Việt, gồm:
1. Tiêu đề thu hút.
2. Nội dung quảng cáo.
3. Lời kêu gọi hành động.
4. Hashtag phù hợp.
5. Kịch bản video ngắn nếu là TikTok.
Không bịa đặt công dụng hoặc cam kết của sản phẩm.
`;

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-120b",
          messages: [
            {
              role: "user",
              content: prompt
            }
          ],
          max_tokens: 2000
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Groq content error:", data);
      return res.status(response.status).json({
        success: false,
        error: data.error?.message || "Content generation failed"
      });
    }

    res.json({
      success: true,
      platform: platform || "Facebook và TikTok",
      content: data.choices?.[0]?.message?.content || ""
    });

  } catch (error) {
    console.error("Content error:", error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});
app.post("/api/analyze", async (req, res) => {
  try {
  const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error: "Missing GROQ_API_KEY. Check Render Environment."
      });
    }

    const product = req.body?.product;

    if (!product || typeof product !== "string" || !product.trim()) {
      return res.status(400).json({
        success: false,
        error: "Please enter a product name."
      });
    }

    if (product.length > 2000) {
      return res.status(400).json({
        success: false,
        error: "Product description is too long."
      });
    }

    const prompt = `
Bạn là chuyên gia marketing và bán hàng đa ngành.

Hãy phân tích sản phẩm sau:
${product.trim()}

Trả lời bằng tiếng Việt, theo cấu trúc JSON hợp lệ gồm:

{
  "industry": "Ngành hàng",
  "product_analysis": "Phân tích sản phẩm",
  "target_customers": ["Nhóm khách hàng 1", "Nhóm khách hàng 2"],
  "customer_needs": ["Nhu cầu 1", "Nhu cầu 2"],
  "selling_points": ["Điểm bán hàng 1", "Điểm bán hàng 2"],
  "marketing_channels": ["Kênh marketing 1", "Kênh marketing 2"],
  "content_ideas": ["Ý tưởng nội dung 1", "Ý tưởng nội dung 2", "Ý tưởng nội dung 3"],
  "facebook_post": "Bài đăng Facebook hoàn chỉnh",
  "tiktok_script": "Kịch bản video TikTok",
  "lead_strategy": "Chiến lược tìm kiếm khách hàng tiềm năng",
  "recommendations": ["Đề xuất 1", "Đề xuất 2"]
}

Không bịa đặt thông tin về sản phẩm. Nếu thiếu dữ liệu, hãy nói rõ giả định.
`;

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-120b",
          messages: [
            {
              role: "system",
              content: "Bạn là chuyên gia marketing đa ngành."
            },
            {
              role: "user",
              content: prompt
            }
          ],
          response_format: {
            type: "json_object"
          },
          max_tokens: 2500
        }),
        signal: AbortSignal.timeout(60000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Groq API error:", data);

      return res.status(response.status).json({
        success: false,
        error: data.error?.message || "Groq API request failed",
        code: data.error?.code || null
      });
    }

    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return res.status(502).json({
        success: false,
        error: "AI returned an empty response."
      });
    }

    let analysis;

    try {
      analysis = JSON.parse(content);
    } catch {
      analysis = { raw_result: content };
    }

    return res.json({
      success: true,
      system: "Universal AI Marketing Bot",
      provider: "Groq",
      model: "openai/gpt-oss-120b",
      analysis
    });

  } catch (error) {
    console.error("Analysis error:", error);

    return res.status(500).json({
      success: false,
      error: error.name === "TimeoutError"
        ? "AI request timed out. Please try again."
        : "Unable to analyze product",
      detail: error.message
    });
  }
});

// KHỞI ĐỘNG SERVER
app.listen(PORT, "0.0.0.0", () => {
  console.log("Universal AI Marketing Bot running on port " + PORT);
});
