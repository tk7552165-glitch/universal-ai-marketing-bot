



const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "openai/gpt-oss-120b";

// ===============================
// KIỂM TRA HỆ THỐNG
// ===============================

app.get("/", (req, res) => {
  res.send("Universal AI Marketing Bot is running!");
});

app.get("/health", (req, res) => {
  res.json({
    status: "online",
    system: "Universal AI Marketing Bot",
    ai: process.env.GROQ_API_KEY ? "configured" : "missing"
  });
});

// ===============================
// KẾT NỐI GROQ AI
// ===============================

async function askAI(prompt) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("Chưa cấu hình GROQ_API_KEY trên Render");
  }

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + apiKey,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 2000,
      temperature: 0.7
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error?.message || "AI không phản hồi"
    );
  }

  return data.choices?.[0]?.message?.content || "AI chưa có câu trả lời.";
}

// ===============================
// DASHBOARD
// ===============================

app.get("/dashboard", (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Universal AI Marketing</title>

<style>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: #101827;
  color: white;
  font-family: Arial, sans-serif;
}

header {
  padding: 22px;
  background: #172338;
}

header h2 {
  margin: 0;
  color: #42d6b0;
}

header p {
  color: #aab8ca;
  font-size: 13px;
}

main {
  padding: 18px;
  max-width: 850px;
  margin: auto;
}

.card {
  background: #1b2940;
  padding: 18px;
  border-radius: 14px;
  margin-bottom: 16px;
}

input, textarea, select {
  width: 100%;
  padding: 14px;
  border-radius: 8px;
  border: 0;
  margin: 10px 0;
  font-size: 15px;
}

button {
  background: #16a085;
  color: white;
  border: 0;
  padding: 14px;
  border-radius: 9px;
  font-weight: bold;
  width: 100%;
  cursor: pointer;
  margin-top: 8px;
}

button:disabled {
  opacity: 0.6;
  cursor: wait;
}

.result {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: #b9f5df;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.item {
  background: #243650;
  padding: 15px;
  border-radius: 10px;
}

h3 {
  color: #42d6b0;
}

#chatMessages {
  min-height: 180px;
  max-height: 360px;
  overflow-y: auto;
  background: #101827;
  padding: 12px;
  border-radius: 10px;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

@media (max-width: 500px) {
  main {
    padding: 12px;
  }

  .card {
    padding: 14px;
  }
}
</style>
</head>

<body>

<header>
  <h2>UNIVERSAL AI</h2>
  <p>MARKETING AUTOMATION DASHBOARD</p>
</header>

<main>

<div class="card">
  <h3>🤖 UNIVERSAL AI AGENT CHAT</h3>

  <div id="chatMessages" class="result">
Bot: Xin chào! Tôi là Universal AI Agent. Bạn muốn tôi giúp gì?
  </div>

  <input
    id="chatInput"
    type="text"
    placeholder="Nhập yêu cầu của bạn..."
  >

  <button id="chatButton" type="button">
    GỬI TIN NHẮN
  </button>
</div>

<div class="card">
  <h3>TRUNG TÂM ĐIỀU KHIỂN</h3>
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

  <input
    id="product"
    placeholder="Nhập tên sản phẩm..."
  >

  <button id="analyzeButton" type="button">
    PHÂN TÍCH BẰNG AI
  </button>

  <pre id="result" class="result">Kết quả phân tích sẽ xuất hiện tại đây...</pre>
</div>

<div class="card">
  <h3>✍️ AI CONTENT GENERATOR</h3>

  <input
    id="contentProduct"
    placeholder="Nhập tên sản phẩm..."
  >

  <select id="contentPlatform">
    <option value="Facebook">Facebook</option>
    <option value="TikTok">TikTok</option>
    <option value="Facebook và TikTok">Facebook và TikTok</option>
  </select>

  <select id="contentTone">
    <option value="Thu hút, tự nhiên">Thu hút, tự nhiên</option>
    <option value="Chuyên nghiệp">Chuyên nghiệp</option>
    <option value="Hài hước">Hài hước</option>
  </select>

  <button id="contentButton" type="button">
    TẠO NỘI DUNG AI
  </button>

  <pre id="contentResult" class="result">Nội dung sẽ xuất hiện tại đây...</pre>
</div>

</main>

<script>

// ===============================
// HÀM GỬI YÊU CẦU API
// ===============================

async function postJSON(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || "Yêu cầu thất bại");
  }

  return data;
}

// ===============================
// CHAT AI AGENT
// ===============================

async function sendChat() {
  const input = document.getElementById("chatInput");
  const messages = document.getElementById("chatMessages");
  const button = document.getElementById("chatButton");

  const message = input.value.trim();

  if (!message) {
    input.focus();
    return;
  }

  const previous = messages.textContent;

  messages.textContent =
    previous + "\n\nBạn: " + message + "\nBot: Đang suy nghĩ...";

  input.value = "";
  button.disabled = true;
  button.textContent = "ĐANG XỬ LÝ...";

  try {
    const data = await postJSON("/api/chat", {
      message: message
    });

    messages.textContent =
      previous +
      "\n\nBạn: " + message +
      "\nBot: " + data.reply;

  } catch (error) {
    messages.textContent =
      previous +
      "\n\nBạn: " + message +
      "\nLỗi: " + error.message;

  } finally {
    button.disabled = false;
    button.textContent = "GỬI TIN NHẮN";
    messages.scrollTop = messages.scrollHeight;
  }
}

// Bấm nút để gửi tin
document.getElementById("chatButton")
  .addEventListener("click", sendChat);

// Nhấn Enter để gửi tin
document.getElementById("chatInput")
  .addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
      event.preventDefault();
      sendChat();
    }
  });

// ===============================
// PHÂN TÍCH SẢN PHẨM
// ===============================

async function analyze() {
  const product = document.getElementById("product").value.trim();
  const result = document.getElementById("result");
  const button = document.getElementById("analyzeButton");

  if (!product) {
    result.textContent = "Vui lòng nhập tên sản phẩm!";
    return;
  }

  button.disabled = true;
  result.textContent = "AI đang phân tích...";

  try {
    const data = await postJSON("/api/analyze", {
      product: product
    });

    result.textContent = data.analysis;

  } catch (error) {
    result.textContent = "Lỗi: " + error.message;

  } finally {
    button.disabled = false;
  }
}

document.getElementById("analyzeButton")
  .addEventListener("click", analyze);

// ===============================
// TẠO NỘI DUNG MARKETING
// ===============================

async function generateContent() {
  const product = document.getElementById("contentProduct").value.trim();
  const platform = document.getElementById("contentPlatform").value;
  const tone = document.getElementById("contentTone").value;

  const result = document.getElementById("contentResult");
  const button = document.getElementById("contentButton");

  if (!product) {
    result.textContent = "Vui lòng nhập tên sản phẩm!";
    return;
  }

  button.disabled = true;
  result.textContent = "AI đang tạo nội dung...";

  try {
    const data = await postJSON("/api/content", {
      product: product,
      platform: platform,
      tone: tone
    });

    result.textContent = data.content;

  } catch (error) {
    result.textContent = "Lỗi: " + error.message;

  } finally {
    button.disabled = false;
  }
}

document.getElementById("contentButton")
  .addEventListener("click", generateContent);

</script>

</body>
</html>
  `);
});

// ===============================
// API PHÂN TÍCH SẢN PHẨM
// ===============================

app.post("/api/analyze", async (req, res) => {
  try {
    const { product } = req.body || {};

    if (!product || typeof product !== "string" || !product.trim()) {
      return res.status(400).json({
        success: false,
        error: "Vui lòng nhập tên sản phẩm"
      });
    }

    const prompt = `
Bạn là chuyên gia AI Marketing đa ngành.

Hãy phân tích sản phẩm: ${product}

Trả lời bằng tiếng Việt, gồm:
1. Đặc điểm sản phẩm.
2. Khách hàng mục tiêu.
3. Nhu cầu khách hàng.
4. Lợi thế cạnh tranh cần kiểm chứng.
5. Ý tưởng quảng cáo.
6. Đề xuất nội dung Facebook và TikTok.

Không tự bịa công dụng, số liệu hoặc cam kết.
Nếu thiếu thông tin, hãy nói rõ cần bổ sung.
`;

    const analysis = await askAI(prompt);

    res.json({
      success: true,
      product,
      analysis
    });

  } catch (error) {
    console.error("Analyze error:", error.message);

    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ===============================
// API TẠO NỘI DUNG
// ===============================

app.post("/api/content", async (req, res) => {
  try {
    const { product, platform, tone } = req.body || {};

    if (!product || typeof product !== "string" || !product.trim()) {
      return res.status(400).json({
        success: false,
        error: "Vui lòng nhập tên sản phẩm"
      });
    }

    const prompt = `
Bạn là chuyên gia sáng tạo nội dung marketing.

Sản phẩm: ${product}
Nền tảng: ${platform || "Facebook và TikTok"}
Phong cách: ${tone || "Thu hút, tự nhiên"}

Hãy tạo nội dung bằng tiếng Việt gồm:
1. Tiêu đề thu hút.
2. Nội dung quảng cáo.
3. Lời kêu gọi hành động.
4. Hashtag phù hợp.
5. Kịch bản video ngắn nếu phù hợp với TikTok.

Không bịa đặt công dụng, giá bán, chứng nhận hoặc cam kết.
`;

    const content = await askAI(prompt);

    res.json({
      success: true,
      product,
      platform: platform || "Facebook và TikTok",
      content
    });

  } catch (error) {
    console.error("Content error:", error.message);

    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ===============================
// API CHAT UNIVERSAL AI AGENT
// ===============================

app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body || {};

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        error: "Vui lòng nhập tin nhắn"
      });
    }

    const prompt = `
Bạn là UNIVERSAL AI AGENT, trợ lý điều hành đa nhiệm.

NHIỆM VỤ:
- Trò chuyện tự nhiên bằng tiếng Việt.
- Phân tích yêu cầu của chủ hệ thống.
- Lập kế hoạch và chia nhỏ công việc.
- Hỗ trợ Marketing.
- Hỗ trợ Sales.
- Hỗ trợ Content.
- Hỗ trợ Research.
- Hỗ trợ Operations.
- Hỗ trợ Analytics.
- Đề xuất hành động tiếp theo.

NGUYÊN TẮC:
- Không tự nhận đã hoàn thành hành động khi chưa thực hiện.
- Không bịa dữ liệu.
- Không yêu cầu mật khẩu hoặc cookie tài khoản.
- Xin xác nhận trước hành động nhạy cảm.
- Nói rõ khi cần tích hợp công cụ hoặc cấp quyền truy cập.
- Trả lời rõ ràng, thực tế và bằng tiếng Việt.

YÊU CẦU CỦA CHỦ HỆ THỐNG:
${message}
`;

    const reply = await askAI(prompt);

    res.json({
      success: true,
      reply: reply
    });

  } catch (error) {
    console.error("Agent chat error:", error.message);

    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ===============================
// KHỞI ĐỘNG MÁY CHỦ
// ===============================

app.listen(PORT, "0.0.0.0", () => {
  console.log("Universal AI Marketing Bot running on port " + PORT);
});
