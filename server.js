

const express = require("express");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "2mb" }));

// =====================================
// CONFIG
// =====================================

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "openai/gpt-oss-120b";

const SUPABASE_URL = (
  process.env.SUPABASE_URL ||
  "https://rdoshwriaogrobqyrpgx.supabase.co"
).replace(/\/$/, "");

const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "";

const ALLOWED_TABLES = [
  "conversations",
  "products",
  "drafts",
  "leads",
  "campaigns"
];

// =====================================
// DASHBOARD SECURITY
// =====================================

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

  const a = Buffer.from(auth);
  const b = Buffer.from(expected);

  if (
    a.length === b.length &&
    crypto.timingSafeEqual(a, b)
  ) {
    return next();
  }

  res.setHeader(
    "WWW-Authenticate",
    'Basic realm="Marketing Bot"'
  );

  return res.status(401).send(
    "Can mat khau quan tri"
  );
});

// =====================================
// SUPABASE DATABASE
// =====================================

async function db(
  table,
  method = "GET",
  body = null,
  query = ""
) {
  if (!SUPABASE_KEY) {
    throw new Error("Thieu Supabase API key tren Render");
  }

  if (!ALLOWED_TABLES.includes(table)) {
    throw new Error("Bang Supabase khong hop le");
  }

  if (/^sb_publishable_/i.test(SUPABASE_KEY)) {
    throw new Error(
      "Sai loai key. Backend can sb_secret_ hoac service_role"
    );
  }

  const endpoint = new URL(
    `/rest/v1/${table}${query}`,
    SUPABASE_URL
  );

  const headers = {
    apikey: SUPABASE_KEY,
    "Content-Type": "application/json",
    Prefer: "return=representation"
  };

  // Key moi sb_secret_ khong phai JWT.
  // Chi key JWT cu moi dung Authorization Bearer.
  if (/^eyJ/.test(SUPABASE_KEY)) {
    headers.Authorization = `Bearer ${SUPABASE_KEY}`;
  }

  const response = await fetch(endpoint, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const result = await response.text();

  if (!response.ok) {
    throw new Error(
      `Supabase ${response.status}: ${result}`
    );
  }

  return result ? JSON.parse(result) : [];
}

// =====================================
// GROQ AI
// =====================================

async function askAI(prompt) {
  const key = process.env.GROQ_API_KEY;

  if (!key) {
    throw new Error("Thieu GROQ_API_KEY tren Render");
  }

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        {
          role: "system",
          content:
            "Ban la Universal AI Marketing Bot. " +
            "Hay ho tro kinh doanh, marketing, ban hang. " +
            "Tra loi bang tieng Viet, ro rang, thuc te. " +
            "Khong bia du lieu."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 1800
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error?.message || "Groq API request failed"
    );
  }

  const reply = data.choices?.[0]?.message?.content;

  if (!reply) {
    throw new Error("Groq khong tra ve noi dung");
  }

  return reply;
}

// =====================================
// SAVE WITHOUT BLOCKING AI
// =====================================

async function saveOptional(table, body) {
  try {
    await db(table, "POST", body);
    return true;
  } catch (error) {
    console.error(
      `Khong luu duoc ${table}:`,
      error.message
    );
    return false;
  }
}

// =====================================
// HEALTH CHECK
// =====================================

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
    databaseUrl: SUPABASE_URL,
    databaseKeyType: SUPABASE_KEY.startsWith("sb_secret_")
      ? "secret"
      : SUPABASE_KEY.startsWith("eyJ")
      ? "legacy_jwt"
      : "unknown"
  });
});

// =====================================
// HOME
// =====================================

app.get("/", (req, res) => {
  res.redirect("/dashboard");
});

// =====================================
// DASHBOARD
// =====================================

app.get("/dashboard", (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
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
<p class="small">AI dieu hanh noi dung va du lieu kinh doanh</p>
</header>
<main>

<section>
<h2>1. Chat voi AI</h2>
<textarea id="chat" placeholder="Nhap yeu cau cho AI..."></textarea>
<button onclick="sendChat(this)">Gui cho AI</button>
<div id="chatResult" class="result">Cuoc tro chuyen se hien o day.</div>
</section>

<section>
<h2>2. Phan tich san pham</h2>
<input id="pname" placeholder="Ten san pham">
<input id="industry" placeholder="Nganh hang">
<input id="price" placeholder="Gia ban VNĐ">
<textarea id="pdesc" placeholder="Mo ta san pham, uu diem, khach hang muc tieu..."></textarea>
<button onclick="analyze(this)">Phan tich san pham</button>
<div id="analysisResult" class="result"></div>
</section>

<section>
<h2>3. Tao bai viet marketing</h2>
<input id="contentProduct" placeholder="Ten san pham">
<select id="platform">
<option>Facebook</option>
<option>TikTok</option>
<option>Website</option>
</select>
<select id="tone">
<option>Thuyet phuc va chuyen nghiep</option>
<option>Gan gui, tu nhien</option>
<option>Ngan gon, thu hut</option>
<option>Ke chuyen</option>
</select>
<textarea id="contentInfo" placeholder="Thong tin san pham va khach hang muc tieu..."></textarea>
<button onclick="generateContent(this)">Tao bai viet</button>
<div id="contentResult" class="result"></div>
</section>

<section>
<h2>4. Bai viet cho duyet</h2>
<button onclick="loadDrafts(this)">Tai danh sach bai viet</button>
<div id="draftList"></div>
</section>

<section>
<h2>5. Luu khach hang tiem nang</h2>
<input id="leadName" placeholder="Ten hoac ten hien thi">
<input id="leadIndustry" placeholder="Nganh hang">
<input id="leadUrl" placeholder="Link bai dang cong khai">
<textarea id="leadText" placeholder="Noi dung bai dang hoac nhu cau khach hang..."></textarea>
<button onclick="saveLead(this)">Luu khach hang tiem nang</button>
<div id="leadResult" class="result"></div>
</section>

<section>
<h2>6. Danh sach khach hang</h2>
<button onclick="loadLeads(this)">Tai danh sach khach hang</button>
<div id="leadList"></div>
</section>

<p class="small">
Bai viet duoc luu o trang thai cho duyet.
Ket noi dang bai Facebook/TikTok chua duoc kich hoat.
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

async function sendChat(btn) {
  const input = document.getElementById("chat");
  const output = document.getElementById("chatResult");

  if (!input.value.trim()) return;

  btn.disabled = true;
  output.textContent = "AI dang xu ly...";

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
  const output = document.getElementById("analysisResult");
  output.textContent = "Dang phan tich...";

  try {
    const data = await postJSON("/api/analyze", {
      name: document.getElementById("pname").value,
      industry: document.getElementById("industry").value,
      price: document.getElementById("price").value,
      description: document.getElementById("pdesc").value
    });
    output.textContent = data.analysis;
  } catch(e) {
    showError("analysisResult", e);
  }

  btn.disabled = false;
}

async function generateContent(btn) {
  btn.disabled = true;
  const output = document.getElementById("contentResult");
  output.textContent = "AI dang viet bai...";

  try {
    const data = await postJSON("/api/content", {
      product: document.getElementById("contentProduct").value,
      platform: document.getElementById("platform").value,
      tone: document.getElementById("tone").value,
      info: document.getElementById("contentInfo").value
    });
    output.textContent = data.content;
  } catch(e) {
    showError("contentResult", e);
  }

  btn.disabled = false;
}

async function loadDrafts(btn) {
  btn.disabled = true;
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
        (item.title || item.industry || "Bai viet") +
        " | " + item.platform +
        " | " + item.status +
        "\\n\\n" + item.content;
      list.appendChild(div);
    });
  } catch(e) {
    list.textContent = "Loi: " + e.message;
  }

  btn.disabled = false;
}

async function saveLead(btn) {
  btn.disabled = true;

  try {
    await postJSON("/api/leads", {
      name: document.getElementById("leadName").value,
      industry: document.getElementById("leadIndustry").value,
      source_url: document.getElementById("leadUrl").value,
      source_text: document.getElementById("leadText").value
    });

    document.getElementById("leadResult").textContent =
      "Da luu khach hang tiem nang.";
  } catch(e) {
    showError("leadResult", e);
  }

  btn.disabled = false;
}

async function loadLeads(btn) {
  btn.disabled = true;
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
  } catch(e) {
    list.textContent = "Loi: " + e.message;
  }

  btn.disabled = false;
}
</script>
</body>
</html>`);
});

// =====================================
// CHAT AI
// =====================================

app.post("/api/chat", async (req, res) => {
  try {
    const message = String(req.body.message || "").trim();

    if (!message) {
      return res.status(400).json({
        error: "Ban chua nhap noi dung"
      });
    }

    // AI tra loi truoc, khong doi Supabase
    const reply = await askAI(message);

    // Luu lich su neu database hoat dong
    const saved = await saveOptional("conversations", {
      channel: "dashboard",
      message,
      reply
    });

    return res.json({
      reply,
      saved
    });

  } catch(error) {
    console.error("Chat error:", error.message);
    return res.status(500).json({
      error: error.message
    });
  }
});

// =====================================
// ANALYZE PRODUCT
// =====================================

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

    const prompt = `Phan tich san pham:
Ten: ${name}
Nganh: ${industry || "Chua xac dinh"}
Gia: ${price || "Chua co"}
Mo ta: ${description}

Hay phan tich khach hang muc tieu, loi the, diem yeu,
dinh vi, noi dung va chien luoc marketing.
Khong tu bia thong tin.`;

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

    return res.json({ analysis });

  } catch(error) {
    console.error("Analyze error:", error.message);
    return res.status(500).json({
      error: error.message
    });
  }
});

// =====================================
// GENERATE MARKETING CONTENT
// =====================================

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

    const prompt = `Viet bai marketing cho san pham: ${product}.
Nen tang: ${platform || "Facebook"}.
Phong cach: ${tone || "Chuyen nghiep"}.
Thong tin: ${info}.

Viet tieu de thu hut, noi dung ro rang,
loi keu goi hanh dong phu hop.
Khong bia cong dung, gia hoac cam ket.`;

    const content = await askAI(prompt);

    await saveOptional("drafts", {
      industry: "Chua phan loai",
      platform: platform || "Facebook",
      title: product,
      content,
      status: "pending"
    });

    return res.json({
      content,
      status: "pending"
    });

  } catch(error) {
    console.error("Content error:", error.message);
    return res.status(500).json({
      error: error.message
    });
  }
});

// =====================================
// GET DRAFTS
// =====================================

app.get("/api/drafts", async (req, res) => {
  try {
    const data = await db(
      "drafts",
      "GET",
      null,
      "?select=*&order=created_at.desc&limit=50"
    );

    res.json(data);

  } catch(error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// =====================================
// SAVE LEAD
// =====================================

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
        error: "Can nhap noi dung bai dang hoac nhu cau"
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
      lead: data[0] || null
    });

  } catch(error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// =====================================
// GET LEADS
// =====================================

app.get("/api/leads", async (req, res) => {
  try {
    const data = await db(
      "leads",
      "GET",
      null,
      "?select=*&order=created_at.desc&limit=100"
    );

    res.json(data);

  } catch(error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// =====================================
// START SERVER
// =====================================

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    "Universal AI Marketing Bot running on port " + PORT
  );
});
