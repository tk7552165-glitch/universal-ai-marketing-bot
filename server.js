
const express = require("express");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "2mb" }));

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "openai/gpt-oss-120b";

// SUPABASE CONFIG
const SUPABASE_URL = "https://rdoshwriaogrobqyrpgx.supabase.co";

const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  "";

function requireConfig() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("Chưa cấu hình GROQ_API_KEY trên Render");
  }

  if (!SUPABASE_KEY) {
    throw new Error("Thiếu SUPABASE_SERVICE_ROLE_KEY hoặc SUPABASE_SECRET_KEY trên Render");
  }

  if (/^sb_publishable_/i.test(SUPABASE_KEY)) {
    throw new Error("Sai loại Supabase key. Cần sb_secret_ hoặc service_role key.");
  }
}

// BẢO VỆ DASHBOARD BẰNG MẬT KHẨU
app.use((req, res, next) => {
  if (req.path === "/health") return next();

  const password = process.env.DASHBOARD_PASSWORD;

  if (!password) {
    return res.status(503).send(
      "Thiếu DASHBOARD_PASSWORD. Hãy thêm biến này trong Render."
    );
  }

  const auth = req.headers.authorization || "";
  const expected =
    "Basic " + Buffer.from("admin:" + password).toString("base64");

  const a = Buffer.from(auth);
  const b = Buffer.from(expected);

  if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
    return next();
  }

  res.setHeader("WWW-Authenticate", 'Basic realm="Marketing Bot"');
  return res.status(401).send("Cần mật khẩu quản trị để truy cập.");
});

// KẾT NỐI SUPABASE REST API
async function db(table, method = "GET", body = null, query = "") {
  requireConfig();

  const allowedTables = [
    "conversations",
    "products",
    "drafts",
    "leads",
    "campaigns"
  ];

  if (!allowedTables.includes(table)) {
    throw new Error("Tên bảng Supabase không hợp lệ");
  }

  const endpoint = new URL(
    `/rest/v1/${table}${query}`,
    SUPABASE_URL
  );

  const response = await fetch(endpoint, {
    method,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation"
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const text = await response.text();

  if (!response.ok) {
    throw new Error(`Supabase ${response.status}: ${text}`);
  }

  return text ? JSON.parse(text) : [];
}

// GỌI AI GROQ
async function askAI(prompt) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("Thiếu GROQ_API_KEY");
  }

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        {
          role: "system",
          content:
            "Bạn là Universal AI Marketing Bot. Hãy phân tích kinh doanh, marketing và bán hàng thực tế. Trả lời bằng tiếng Việt, rõ ràng, có cấu trúc và không bịa dữ liệu."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 1800
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "Groq API request failed");
  }

  return data.choices?.[0]?.message?.content || "AI chưa tạo được nội dung.";
}

// KIỂM TRA HỆ THỐNG
app.get("/health", (req, res) => {
  res.json({
    status: "online",
    system: "Universal AI Marketing Bot",
    ai: process.env.GROQ_API_KEY ? "configured" : "missing",
    database:
      SUPABASE_URL && SUPABASE_KEY && !/^sb_publishable_/i.test(SUPABASE_KEY)
        ? "configured"
        : "missing",
    databaseUrl: SUPABASE_URL
  });
});

// TRANG CHỦ
app.get("/", (req, res) => {
  res.redirect("/dashboard");
});

// GIAO DIỆN DASHBOARD
app.get("/dashboard", (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Universal AI Marketing Bot</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#101522;color:#f5f6fa;font-family:Arial,sans-serif}
header{padding:20px;background:#192337;border-bottom:1px solid #34435d}
h1{font-size:21px;margin:0}
main{max-width:900px;margin:auto;padding:16px}
section{background:#192337;padding:16px;border-radius:13px;margin:15px 0}
h2{font-size:18px;margin-top:0}
input,textarea,select{width:100%;padding:12px;margin:7px 0 12px;border:1px solid #46536a;border-radius:8px;background:#101522;color:white;font-size:15px}
textarea{min-height:95px;resize:vertical}
button{background:#3478f6;color:white;border:0;padding:12px 17px;border-radius:8px;font-weight:bold;font-size:15px}
button:disabled{opacity:.5}
.result{white-space:pre-wrap;background:#101522;padding:13px;border-radius:8px;margin-top:12px;overflow-wrap:anywhere}
.small{color:#aebbd0;font-size:13px}
.item{border-top:1px solid #46536a;padding:12px 0;white-space:pre-wrap;overflow-wrap:anywhere}
</style>
</head>
<body>
<header>
<h1>UNIVERSAL AI MARKETING BOT</h1>
<p class="small">AI điều hành nội dung và dữ liệu kinh doanh</p>
</header>
<main>

<section>
<h2>1. Chat với AI</h2>
<textarea id="chat" placeholder="Nhập yêu cầu cho AI..."></textarea>
<button onclick="sendChat(this)">Gửi cho AI</button>
<div id="chatResult" class="result">Cuộc trò chuyện sẽ hiện ở đây.</div>
</section>

<section>
<h2>2. Phân tích sản phẩm</h2>
<input id="pname" placeholder="Tên sản phẩm">
<input id="industry" placeholder="Ngành hàng">
<input id="price" placeholder="Giá bán (VNĐ)">
<textarea id="pdesc" placeholder="Mô tả sản phẩm, ưu điểm, khách hàng mục tiêu..."></textarea>
<button onclick="analyze(this)">Phân tích sản phẩm</button>
<div id="analysisResult" class="result"></div>
</section>

<section>
<h2>3. Tạo bài viết marketing</h2>
<input id="contentProduct" placeholder="Tên sản phẩm">
<select id="platform">
<option>Facebook</option>
<option>TikTok</option>
<option>Website</option>
</select>
<select id="tone">
<option>Thuyết phục và chuyên nghiệp</option>
<option>Gần gũi, tự nhiên</option>
<option>Ngắn gọn, thu hút</option>
<option>Kể chuyện</option>
</select>
<textarea id="contentInfo" placeholder="Thông tin sản phẩm và khách hàng mục tiêu..."></textarea>
<button onclick="generateContent(this)">Tạo bài viết</button>
<div id="contentResult" class="result"></div>
</section>

<section>
<h2>4. Bài viết chờ duyệt</h2>
<button onclick="loadDrafts(this)">Tải danh sách bài viết</button>
<div id="draftList"></div>
</section>

<section>
<h2>5. Lưu khách hàng tiềm năng</h2>
<input id="leadName" placeholder="Tên hoặc tên hiển thị">
<input id="leadIndustry" placeholder="Ngành hàng">
<input id="leadUrl" placeholder="Link bài đăng công khai (nếu có)">
<textarea id="leadText" placeholder="Nội dung bài đăng hoặc nhu cầu khách hàng công khai..."></textarea>
<button onclick="saveLead(this)">Lưu khách hàng tiềm năng</button>
<div id="leadResult" class="result"></div>
</section>

<section>
<h2>6. Danh sách khách hàng</h2>
<button onclick="loadLeads(this)">Tải danh sách khách hàng</button>
<div id="leadList"></div>
</section>

<p class="small">Lưu ý: Bài viết được lưu ở trạng thái chờ duyệt. Việc đăng lên Facebook/TikTok và kết nối Meta chính thức sẽ được tích hợp ở giai đoạn tiếp theo.</p>
</main>

<script>
async function postJSON(url, data) {
  const response = await fetch(url, {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify(data)
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Có lỗi xảy ra");
  }

  return result;
}

function showError(id, error) {
  document.getElementById(id).textContent = "Lỗi: " + error.message;
}

async function sendChat(btn) {
  const input = document.getElementById("chat");
  const output = document.getElementById("chatResult");

  if (!input.value.trim()) return;

  btn.disabled = true;
  output.textContent = "AI đang xử lý...";

  try {
    const data = await postJSON("/api/chat", {
      message: input.value
    });

    output.textContent = data.reply;
  } catch(e) {
    showError("chatResult", e);
  }

  btn.disabled = false;
}

async function analyze(btn) {
  btn.disabled = true;
  document.getElementById("analysisResult").textContent = "Đang phân tích...";

  try {
    const data = await postJSON("/api/analyze", {
      name: document.getElementById("pname").value,
      industry: document.getElementById("industry").value,
      price: document.getElementById("price").value,
      description: document.getElementById("pdesc").value
    });

    document.getElementById("analysisResult").textContent = data.analysis;
  } catch(e) {
    showError("analysisResult", e);
  }

  btn.disabled = false;
}

async function generateContent(btn) {
  btn.disabled = true;
  document.getElementById("contentResult").textContent = "AI đang viết bài...";

  try {
    const data = await postJSON("/api/content", {
      product: document.getElementById("contentProduct").value,
      platform: document.getElementById("platform").value,
      tone: document.getElementById("tone").value,
      info: document.getElementById("contentInfo").value
    });

    document.getElementById("contentResult").textContent = data.content;
  } catch(e) {
    showError("contentResult", e);
  }

  btn.disabled = false;
}

async function loadDrafts(btn) {
  btn.disabled = true;

  const list = document.getElementById("draftList");
  list.textContent = "Đang tải...";

  try {
    const response = await fetch("/api/drafts");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Không tải được");
    }

    list.innerHTML = "";

    if (!data.length) {
      list.textContent = "Chưa có bài viết.";
    }

    data.forEach(item => {
      const div = document.createElement("div");
      div.className = "item";

      div.textContent =
        (item.title || item.industry || "Bài viết") +
        " | " + item.platform +
        " | " + item.status +
        "\\n\\n" + item.content;

      list.appendChild(div);
    });
  } catch(e) {
    list.textContent = "Lỗi: " + e.message;
  }

  btn.disabled = false;
}

async function saveLead(btn) {
  btn.disabled = true;

  const output = document.getElementById("leadResult");

  try {
    await postJSON("/api/leads", {
      name: document.getElementById("leadName").value,
      industry: document.getElementById("leadIndustry").value,
      source_url: document.getElementById("leadUrl").value,
      source_text: document.getElementById("leadText").value
    });

    output.textContent = "Đã lưu khách hàng tiềm năng.";
  } catch(e) {
    showError("leadResult", e);
  }

  btn.disabled = false;
}

async function loadLeads(btn) {
  btn.disabled = true;

  const list = document.getElementById("leadList");
  list.textContent = "Đang tải...";

  try {
    const response = await fetch("/api/leads");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Không tải được");
    }

    list.innerHTML = "";

    if (!data.length) {
      list.textContent = "Chưa có khách hàng.";
    }

    data.forEach(item => {
      const div = document.createElement("div");
      div.className = "item";

      div.textContent =
        (item.name || "Chưa có tên") +
        " | " + (item.industry || "") +
        "\\n" + (item.source_text || "") +
        "\\n" + (item.source_url || "");

      list.appendChild(div);
    });
  } catch(e) {
    list.textContent = "Lỗi: " + e.message;
  }

  btn.disabled = false;
}
</script>
</body>
</html>`);
});

// CHAT AI VÀ LƯU HỘI THOẠI
app.post("/api/chat", async (req, res) => {
  try {
    const message = String(req.body.message || "").trim();

    if (!message) {
      return res.status(400).json({
        error: "Bạn chưa nhập nội dung"
      });
    }

    const reply = await askAI(message);

    await db("conversations", "POST", {
      channel: "dashboard",
      message,
      reply
    });

    res.json({reply});
  } catch(e) {
    res.status(500).json({error:e.message});
  }
});

// PHÂN TÍCH VÀ LƯU SẢN PHẨM
app.post("/api/analyze", async (req, res) => {
  try {
    const {name, industry, price, description} = req.body;

    if (!name || !description) {
      return res.status(400).json({
        error: "Cần nhập tên và mô tả sản phẩm"
      });
    }

    const prompt = `Phân tích sản phẩm sau:
Tên: ${name}
Ngành hàng: ${industry || "Chưa xác định"}
Giá: ${price || "Chưa có"}
Mô tả: ${description}

Hãy phân tích khách hàng mục tiêu, lợi thế, điểm yếu, định vị, đề xuất nội dung và chiến lược marketing. Không tự bịa thông tin.`;

    const analysis = await askAI(prompt);

    await db("products", "POST", {
      name,
      industry: industry || "Khác",
      description,
      price: price
        ? Number(String(price).replace(/[^0-9.]/g, "")) || null
        : null,
      details: {analysis}
    });

    res.json({analysis});
  } catch(e) {
    res.status(500).json({error:e.message});
  }
});

// TẠO BÀI VIẾT VÀ LƯU TRẠNG THÁI CHỜ DUYỆT
app.post("/api/content", async (req, res) => {
  try {
    const {product, platform, tone, info} = req.body;

    if (!product || !info) {
      return res.status(400).json({
        error: "Cần nhập sản phẩm và thông tin"
      });
    }

    const prompt = `Viết bài marketing cho sản phẩm: ${product}.
Nền tảng: ${platform || "Facebook"}.
Phong cách: ${tone || "Chuyên nghiệp"}.
Thông tin: ${info}.
Viết tiêu đề thu hút, nội dung rõ ràng, lời kêu gọi hành động phù hợp. Không bịa công dụng, giá hoặc cam kết.`;

    const content = await askAI(prompt);

    await db("drafts", "POST", {
      industry: "Chưa phân loại",
      platform: platform || "Facebook",
      title: product,
      content,
      status: "pending"
    });

    res.json({
      content,
      status: "pending"
    });
  } catch(e) {
    res.status(500).json({error:e.message});
  }
});

// DANH SÁCH BÀI VIẾT
app.get("/api/drafts", async (req, res) => {
  try {
    const data = await db(
      "drafts",
      "GET",
      null,
      "?select=*&order=created_at.desc&limit=50"
    );

    res.json(data);
  } catch(e) {
    res.status(500).json({error:e.message});
  }
});

// LƯU KHÁCH HÀNG TIỀM NĂNG TỪ NGUỒN CÔNG KHAI
app.post("/api/leads", async (req, res) => {
  try {
    const {name, industry, source_url, source_text} = req.body;

    if (!source_text) {
      return res.status(400).json({
        error: "Cần nhập nội dung bài đăng hoặc nhu cầu"
      });
    }

    const data = await db("leads", "POST", {
      name: name || null,
      industry: industry || null,
      source_url: source_url || null,
      source_text,
      source_type: "manual_public_source",
      status: "new"
    });

    res.json({
      success: true,
      lead: data[0]
    });
  } catch(e) {
    res.status(500).json({error:e.message});
  }
});

// DANH SÁCH KHÁCH HÀNG
app.get("/api/leads", async (req, res) => {
  try {
    const data = await db(
      "leads",
      "GET",
      null,
      "?select=*&order=created_at.desc&limit=100"
    );

    res.json(data);
  } catch(e) {
    res.status(500).json({error:e.message});
  }
});

// KHỞI ĐỘNG SERVER
app.listen(PORT, "0.0.0.0", () => {
  console.log(
    "Universal AI Marketing Bot is running on port " + PORT
  );
});
