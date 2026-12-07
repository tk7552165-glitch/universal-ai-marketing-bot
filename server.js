


const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "2mb" }));

// ========================================
// 1. CONFIGURATION
// ========================================

const GROQ_URL =
  "https://api.groq.com/openai/v1/chat/completions";

const GROQ_MODEL = "openai/gpt-oss-120b";

const SUPABASE_URL = (
  process.env.SUPABASE_URL ||
  "https://rdoshwriaogrobqyrpgx.supabase.co"
).replace(/\/$/, "");

const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "";

// ========================================
// 2. DASHBOARD AUTHENTICATION
// ========================================

app.use((req, res, next) => {
  if (req.path === "/health") return next();

  const password = process.env.DASHBOARD_PASSWORD;

  if (!password) {
    return res.status(503).send(
      "Thieu DASHBOARD_PASSWORD tren Render"
    );
  }

  const auth = req.headers.authorization || "";
  const expected =
    "Basic " +
    Buffer.from("admin:" + password).toString("base64");

  if (auth !== expected) {
    res.setHeader(
      "WWW-Authenticate",
      'Basic realm="Universal AI Marketing Bot"'
    );

    return res.status(401).send("Can dang nhap");
  }

  next();
});

// ========================================
// 3. GROQ AI ENGINE
// ========================================

async function askAI(prompt) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("Thieu GROQ_API_KEY tren Render");
  }

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Authorization": "Bearer " + apiKey,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        {
          role: "system",
          content:
            "Ban la Universal AI Marketing Bot, tro ly AI " +
            "chuyen nghiep ve kinh doanh, marketing, ban hang, " +
            "phan tich san pham va cham soc khach hang. " +
            "Tra loi bang tieng Viet, ro rang, thuc te. " +
            "Khong tu bia thong tin."
        },
        {
          role: "user",
          content: String(prompt)
        }
      ],
      temperature: 0.7,
      max_tokens: 2000
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error?.message || "Groq API request failed"
    );
  }

  const answer = data.choices?.[0]?.message?.content;

  if (!answer) {
    throw new Error("AI khong tra ve noi dung");
  }

  return answer;
}

// ========================================
// 4. SUPABASE DATABASE
// ========================================

async function db(table, method = "GET", body = null, query = "") {
  if (!SUPABASE_KEY) {
    throw new Error("Chua cau hinh Supabase API key");
  }

  const allowedTables = [
    "products",
    "drafts",
    "leads"
  ];

  if (!allowedTables.includes(table)) {
    throw new Error("Bang du lieu khong hop le");
  }

  if (/^sb_publishable_/i.test(SUPABASE_KEY)) {
    throw new Error(
      "Backend can sb_secret_ hoac service_role key"
    );
  }

  const endpoint = new URL(
    "/rest/v1/" + table + query,
    SUPABASE_URL
  );

  const headers = {
    "apikey": SUPABASE_KEY,
    "Content-Type": "application/json",
    "Prefer": "return=representation"
  };

  // Khoa JWT cu moi dung Authorization Bearer.
  // Khoa sb_secret_ moi chi gui qua apikey.
  if (/^eyJ/.test(SUPABASE_KEY)) {
    headers.Authorization = "Bearer " + SUPABASE_KEY;
  }

  const response = await fetch(endpoint, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const result = await response.text();

  if (!response.ok) {
    throw new Error(
      "Supabase " + response.status + ": " + result
    );
  }

  return result ? JSON.parse(result) : [];
}

// ========================================
// 5. SAVE OPTIONAL DATA
// ========================================

async function saveOptional(table, data) {
  try {
    await db(table, "POST", data);
    return true;
  } catch (error) {
    console.error(
      "SUPABASE SAVE ERROR:",
      error.message
    );
    return false;
  }
}

// ========================================
// 6. HEALTH CHECK
// ========================================

app.get("/health", (req, res) => {
  res.json({
    status: "online",
    system: "Universal AI Marketing Bot",
    ai: process.env.GROQ_API_KEY
      ? "configured"
      : "missing",
    database: SUPABASE_KEY
      ? "key_configured"
      : "missing",
    chatDatabaseDependency: false
  });
});

// ========================================
// 7. HOME
// ========================================

app.get("/", (req, res) => {
  res.redirect("/dashboard");
});

// ========================================
// 8. DASHBOARD
// ========================================

app.get("/dashboard", (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Universal AI Marketing Bot</title>

<style>
*{box-sizing:border-box}
body{
  margin:0;
  background:#101522;
  color:#f5f6fa;
  font-family:Arial,sans-serif
}
header{
  padding:20px;
  background:#192337;
  border-bottom:1px solid #34435d
}
h1{font-size:21px;margin:0}
main{max-width:900px;margin:auto;padding:16px}
section{
  background:#192337;
  padding:16px;
  border-radius:13px;
  margin:15px 0
}
h2{font-size:18px;margin-top:0}
input,textarea,select{
  width:100%;
  padding:12px;
  margin:7px 0 12px;
  border:1px solid #46536a;
  border-radius:8px;
  background:#101522;
  color:white;
  font-size:15px
}
textarea{min-height:95px;resize:vertical}
button{
  background:#3478f6;
  color:white;
  border:0;
  padding:12px 17px;
  border-radius:8px;
  font-weight:bold;
  font-size:15px
}
button:disabled{opacity:.5}
.result{
  white-space:pre-wrap;
  background:#101522;
  padding:13px;
  border-radius:8px;
  margin-top:12px;
  overflow-wrap:anywhere;
  line-height:1.5
}
.item{
  border-top:1px solid #46536a;
  padding:12px 0;
  white-space:pre-wrap;
  overflow-wrap:anywhere
}
.small{color:#aebbd0;font-size:13px}
</style>
</head>

<body>

<header>
<h1>UNIVERSAL AI MARKETING BOT</h1>
<p class="small">
Tro ly AI marketing da nganh hang
</p>
</header>

<main>

<section>
<h2>1. Chat voi AI</h2>
<div id="chatHistory" class="result">
Xin chao! Toi la tro ly AI marketing cua ban.
</div>
<textarea id="chat" placeholder="Nhap tin nhan cho AI..."></textarea>
<button onclick="sendChat(this)">Gui tin nhan</button>
</section>

<section>
<h2>2. Phan tich san pham</h2>
<input id="pname" placeholder="Ten san pham">
<input id="industry" placeholder="Nganh hang">
<input id="price" placeholder="Gia ban">
<textarea id="pdesc" placeholder="Mo ta san pham, uu diem, khach hang..."></textarea>
<button onclick="analyze(this)">Phan tich san pham</button>
<div id="analysisResult" class="result"></div>
</section>

<section>
<h2>3. Tao noi dung marketing</h2>
<input id="contentProduct" placeholder="Ten san pham">

<select id="platform">
<option value="Facebook">Facebook</option>
<option value="TikTok">TikTok</option>
<option value="Website">Website</option>
</select>

<select id="tone">
<option value="Thuyet phuc va chuyen nghiep">Chuyen nghiep</option>
<option value="Gan gui va tu nhien">Gan gui</option>
<option value="Ngan gon va thu hut">Ngan gon</option>
<option value="Ke chuyen">Ke chuyen</option>
</select>

<textarea id="contentInfo" placeholder="Thong tin san pham va khach hang muc tieu..."></textarea>
<button onclick="generateContent(this)">Tao noi dung</button>
<div id="contentResult" class="result"></div>
</section>

<section>
<h2>4. Bai viet cho duyet</h2>
<button onclick="loadDrafts(this)">Tai danh sach bai viet</button>
<div id="draftList"></div>
</section>

<section>
<h2>5. Luu khach hang tiem nang</h2>
<input id="leadName" placeholder="Ten khach hang">
<input id="leadIndustry" placeholder="Nganh hang">
<input id="leadUrl" placeholder="Link bai dang cong khai">
<textarea id="leadText" placeholder="Noi dung bai dang hoac nhu cau khach hang..."></textarea>
<button onclick="saveLead(this)">Luu khach hang</button>
<div id="leadResult" class="result"></div>
</section>

<section>
<h2>6. Danh sach khach hang</h2>
<button onclick="loadLeads(this)">Tai danh sach</button>
<div id="leadList"></div>
</section>

<p class="small">
Chat AI hoat dong doc lap voi Supabase.
Dang bai Facebook/TikTok chua duoc ket noi.
</p>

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
    throw new Error(result.error || "Co loi xay ra");
  }

  return result;
}

function showError(id, error) {
  document.getElementById(id).textContent =
    "Loi: " + error.message;
}

async function sendChat(button) {
  const input = document.getElementById("chat");
  const history = document.getElementById("chatHistory");
  const message = input.value.trim();

  if (!message) return;

  button.disabled = true;
  history.textContent = "AI dang xu ly...";

  try {
    const data = await postJSON("/api/chat", {
      message: message
    });

    history.textContent =
      "BAN: " + message +
      "\\n\\nAI: " + data.reply;

    input.value = "";
  } catch(error) {
    showError("chatHistory", error);
  }

  button.disabled = false;
}

async function analyze(button) {
  button.disabled = true;

  const output = document.getElementById("analysisResult");
  output.textContent = "AI dang phan tich...";

  try {
    const data = await postJSON("/api/analyze", {
      name: document.getElementById("pname").value,
      industry: document.getElementById("industry").value,
      price: document.getElementById("price").value,
      description: document.getElementById("pdesc").value
    });

    output.textContent = data.analysis;
  } catch(error) {
    showError("analysisResult", error);
  }

  button.disabled = false;
}

async function generateContent(button) {
  button.disabled = true;

  const output = document.getElementById("contentResult");
  output.textContent = "AI dang viet noi dung...";

  try {
    const data = await postJSON("/api/content", {
      product: document.getElementById("contentProduct").value,
      platform: document.getElementById("platform").value,
      tone: document.getElementById("tone").value,
      info: document.getElementById("contentInfo").value
    });

    output.textContent = data.content;
  } catch(error) {
    showError("contentResult", error);
  }

  button.disabled = false;
}

async function loadDrafts(button) {
  button.disabled = true;

  const list = document.getElementById("draftList");
  list.textContent = "Dang tai...";

  try {
    const response = await fetch("/api/drafts");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Khong tai duoc");
    }

    list.innerHTML = "";

    if (!data.length) {
      list.textContent = "Chua co bai viet.";
    }

    data.forEach(item => {
      const div = document.createElement("div");
      div.className = "item";

      div.textContent =
        (item.title || "Bai viet") +
        " | " + (item.platform || "") +
        " | " + (item.status || "") +
        "\\n\\n" + (item.content || "");

      list.appendChild(div);
    });
  } catch(error) {
    list.textContent = "Loi: " + error.message;
  }

  button.disabled = false;
}

async function saveLead(button) {
  button.disabled = true;

  try {
    await postJSON("/api/leads", {
      name: document.getElementById("leadName").value,
      industry: document.getElementById("leadIndustry").value,
      source_url: document.getElementById("leadUrl").value,
      source_text: document.getElementById("leadText").value
    });

    document.getElementById("leadResult").textContent =
      "Da luu khach hang.";
  } catch(error) {
    showError("leadResult", error);
  }

  button.disabled = false;
}

async function loadLeads(button) {
  button.disabled = true;

  const list = document.getElementById("leadList");
  list.textContent = "Dang tai...";

  try {
    const response = await fetch("/api/leads");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Khong tai duoc");
    }

    list.innerHTML = "";

    if (!data.length) {
      list.textContent = "Chua co khach hang.";
    }

    data.forEach(item => {
      const div = document.createElement("div");
      div.className = "item";

      div.textContent =
        (item.name || "Chua co ten") +
        " | " + (item.industry || "") +
        "\\n" + (item.source_text || "") +
        "\\n" + (item.source_url || "");

      list.appendChild(div);
    });
  } catch(error) {
    list.textContent = "Loi: " + error.message;
  }

  button.disabled = false;
}
</script>

</body>
</html>`);
});

// ========================================
// 9. CHAT AI - NO SUPABASE
// ========================================

app.post("/api/chat", async (req, res) => {
  try {
    const message = String(
      req.body.message || ""
    ).trim();

    if (!message) {
      return res.status(400).json({
        success: false,
        error: "Ban chua nhap tin nhan"
      });
    }

    // Chi goi Groq.
    // Khong goi Supabase.
    const reply = await askAI(message);

    return res.json({
      success: true,
      reply: reply
    });

  } catch(error) {
    console.error("GROQ CHAT ERROR:", error.message);

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ========================================
// 10. PRODUCT ANALYSIS
// ========================================

app.post("/api/analyze", async (req, res) => {
  try {
    const {
      name,
      industry,
      price,
      description
    } = req.body;

    if (!name || !description) {
      return res.status(400).json({
        error: "Can nhap ten va mo ta san pham"
      });
    }

    const prompt =
      "Phan tich san pham sau:\n" +
      "Ten: " + name + "\n" +
      "Nganh: " + (industry || "Chua xac dinh") + "\n" +
      "Gia: " + (price || "Chua co") + "\n" +
      "Mo ta: " + description + "\n\n" +
      "Hay phan tich khach hang muc tieu, loi the, " +
      "diem yeu, dinh vi, y tuong marketing va cach ban hang. " +
      "Khong tu bia thong tin.";

    const analysis = await askAI(prompt);

    await saveOptional("products", {
      name,
      industry: industry || "Khac",
      description,
      price: price
        ? Number(String(price).replace(/[^0-9.]/g, "")) || null
        : null,
      details: { analysis }
    });

    return res.json({
      success: true,
      analysis
    });

  } catch(error) {
    console.error("ANALYZE ERROR:", error.message);

    return res.status(500).json({
      error: error.message
    });
  }
});

// ========================================
// 11. CONTENT GENERATION
// ========================================

app.post("/api/content", async (req, res) => {
  try {
    const {
      product,
      platform,
      tone,
      info
    } = req.body;

    if (!product || !info) {
      return res.status(400).json({
        error: "Can nhap san pham va thong tin"
      });
    }

    const prompt =
      "Viet noi dung marketing cho san pham: " +
      product + "\n" +
      "Nen tang: " + (platform || "Facebook") + "\n" +
      "Phong cach: " + (tone || "Chuyen nghiep") + "\n" +
      "Thong tin: " + info + "\n\n" +
      "Tao tieu de thu hut, noi dung thuyet phuc, " +
      "loi keu goi hanh dong. Khong bia cong dung, " +
      "gia ban hoac cam ket.";

    const content = await askAI(prompt);

    await saveOptional("drafts", {
      title: product,
      platform: platform || "Facebook",
      content,
      status: "pending"
    });

    return res.json({
      success: true,
      content,
      status: "pending"
    });

  } catch(error) {
    console.error("CONTENT ERROR:", error.message);

    return res.status(500).json({
      error: error.message
    });
  }
});

// ========================================
// 12. GET DRAFTS
// ========================================

app.get("/api/drafts", async (req, res) => {
  try {
    const data = await db(
      "drafts",
      "GET",
      null,
      "?select=*&order=created_at.desc&limit=50"
    );

    return res.json(data);

  } catch(error) {
    return res.status(500).json({
      error: error.message
    });
  }
});

// ========================================
// 13. SAVE LEAD
// ========================================

app.post("/api/leads", async (req, res) => {
  try {
    const {
      name,
      industry,
      source_url,
      source_text
    } = req.body;

    if (!source_text) {
      return res.status(400).json({
        error: "Can nhap noi dung khach hang"
      });
    }

    const data = await db("leads", "POST", {
      name: name || null,
      industry: industry || null,
      source_url: source_url || null,
      source_text,
      status: "new"
    });

    return res.json({
      success: true,
      lead: data[0] || null
    });

  } catch(error) {
    return res.status(500).json({
      error: error.message
    });
  }
});

// ========================================
// 14. GET LEADS
// ========================================

app.get("/api/leads", async (req, res) => {
  try {
    const data = await db(
      "leads",
      "GET",
      null,
      "?select=*&order=created_at.desc&limit=100"
    );

    return res.json(data);

  } catch(error) {
    return res.status(500).json({
      error: error.message
    });
  }
});

// ========================================
// 15. START SERVER
// ========================================

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    "Universal AI Marketing Bot running on port " + PORT
  );
});
