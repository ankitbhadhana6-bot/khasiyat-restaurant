const express = require("express");
const session = require("express-session");
const fs = require("fs");
const path = require("path");
const QRCode = require("qrcode");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "ChangeThisAdminPassword";
const KITCHEN_PASSWORD = process.env.KITCHEN_PASSWORD || "ChangeThisKitchenPassword";
const SESSION_SECRET = process.env.SESSION_SECRET || "local-demo-secret-change-before-deploy";
const DATA_DIR = path.join(__dirname, "database");
const DATA_FILE = path.join(DATA_DIR, "orders.json");

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify({ orders: [], menu: null }, null, 2));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: false, maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, "public")));

function readDB() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); }
  catch { return { orders: [], menu: null }; }
}
function writeDB(db) { fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2)); }
function auth(role) {
  return (req, res, next) => req.session.role === role ? next() : res.status(401).json({ error: "Please sign in first." });
}
function safeMenu(db) { return db.menu || defaultMenu; }

const defaultMenu = [
  ["paneer-butter-masala","Paneer Butter Masala","Main Course",249,"Creamy tomato gravy with soft paneer cubes.","https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=900"],
  ["shahi-paneer","Shahi Paneer","Main Course",259,"Rich, mildly spiced royal paneer curry.","https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=900"],
  ["kadai-paneer","Kadai Paneer","Main Course",249,"Paneer tossed with peppers and kadai masala.","https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=900"],
  ["dal-makhani","Dal Makhani","Main Course",199,"Slow-cooked black lentils finished with cream.","https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900"],
  ["mix-veg","Mix Veg","Main Course",189,"Seasonal vegetables in a fragrant Indian gravy.","https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900"],
  ["veg-biryani","Veg Biryani","Rice",199,"Aromatic basmati rice with vegetables and spices.","https://images.unsplash.com/photo-1563379091339-03246963d96c?w=900"],
  ["jeera-rice","Jeera Rice","Rice",129,"Fluffy basmati rice tempered with cumin.","https://images.unsplash.com/photo-1516684732162-798a0062be99?w=900"],
  ["butter-naan","Butter Naan","Indian Breads",49,"Soft tandoor-baked naan brushed with butter.","https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900"],
  ["tandoori-roti","Tandoori Roti","Indian Breads",25,"Traditional whole-wheat tandoori roti.","https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900"],
  ["garlic-naan","Garlic Naan","Indian Breads",59,"Naan topped with garlic and fresh herbs.","https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900"],
  ["veg-manchurian","Veg Manchurian","Chinese",179,"Crispy vegetable dumplings in tangy sauce.","https://images.unsplash.com/photo-1563245372-f21724e3856d?w=900"],
  ["hakka-noodles","Hakka Noodles","Chinese",169,"Wok-tossed noodles with crunchy vegetables.","https://images.unsplash.com/photo-1585032226651-759b368d7246?w=900"],
  ["french-fries","French Fries","Starters",99,"Golden, crisp potato fries with seasoning.","https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=900"],
  ["cold-coffee","Cold Coffee","Beverages",119,"Chilled creamy coffee topped with froth.","https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=900"],
  ["gulab-jamun","Gulab Jamun","Desserts",79,"Warm milk-solid dumplings in fragrant syrup.","https://images.unsplash.com/photo-1666190092159-4d4c6a2f6f87?w=900"]
].map(x => ({ id:x[0], name:x[1], category:x[2], price:x[3], description:x[4], image:x[5], available:true }));

app.get("/api/menu", (req,res) => res.json(safeMenu(readDB())));
app.get("/api/orders", auth("admin"), (req,res) => res.json(readDB().orders));
app.get("/api/kitchen/orders", auth("kitchen"), (req,res) => res.json(readDB().orders.filter(o => o.paymentStatus === "PAID_DEMO")));
app.post("/api/login", (req,res) => {
  const { role, password } = req.body || {};
  if (role === "admin" && password === ADMIN_PASSWORD) { req.session.role = "admin"; return res.json({ ok:true }); }
  if (role === "kitchen" && password === KITCHEN_PASSWORD) { req.session.role = "kitchen"; return res.json({ ok:true }); }
  res.status(401).json({ error:"Incorrect password." });
});
app.post("/api/logout", (req,res) => req.session.destroy(() => res.json({ok:true})));

app.post("/api/demo-pay", (req,res) => {
  const { items, table, method, simulate } = req.body || {};
  const tableNo = Number(table);
  if (!Number.isInteger(tableNo) || tableNo < 1 || tableNo > 10) return res.status(400).json({error:"Valid table number (1–10) required."});
  if (!Array.isArray(items) || !items.length) return res.status(400).json({error:"Cart is empty."});
  if (!["UPI","QR Code","Debit/Credit Card"].includes(method)) return res.status(400).json({error:"Choose a payment method."});
  if (simulate !== "success") return res.status(402).json({error:"Demo payment was cancelled or failed. No order was created."});

  const menu = safeMenu(readDB());
  const normalized = [];
  for (const line of items) {
    const product = menu.find(p => p.id === line.id && p.available !== false);
    const qty = Math.max(0, Math.min(30, Number(line.qty) || 0));
    if (product && qty) normalized.push({ id:product.id, name:product.name, price:Number(product.price), qty });
  }
  if (!normalized.length) return res.status(400).json({error:"No valid menu items."});
  const total = normalized.reduce((sum,i) => sum + i.price*i.qty, 0);
  const db = readDB();
  const order = {
    id:"KH" + Date.now().toString().slice(-8),
    table:tableNo, items:normalized, total,
    paymentMethod:method, paymentStatus:"PAID_DEMO",
    status:"New", createdAt:new Date().toISOString()
  };
  db.orders.unshift(order);
  writeDB(db);
  res.json({ ok:true, order });
});

app.patch("/api/orders/:id/status", auth("kitchen"), (req,res) => {
  const allowed = ["New","Preparing","Ready","Completed"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({error:"Invalid status."});
  const db = readDB(); const order = db.orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({error:"Order not found."});
  order.status = req.body.status; writeDB(db); res.json({ok:true,order});
});
app.put("/api/menu/:id", auth("admin"), (req,res) => {
  const db = readDB(); const menu = safeMenu(db);
  const item = menu.find(p => p.id === req.params.id);
  if (!item) return res.status(404).json({error:"Menu item not found."});
  const price = Number(req.body.price);
  if (!req.body.name || !Number.isFinite(price) || price < 0) return res.status(400).json({error:"Valid name and price required."});
  item.name = String(req.body.name).slice(0,80); item.price = price;
  db.menu = menu; writeDB(db); res.json({ok:true,item});
});
app.post("/api/menu", auth("admin"), (req,res) => {
  const db = readDB(); const menu = safeMenu(db);
  const {name,category,price,description} = req.body || {};
  if (!name || !Number.isFinite(Number(price)) || Number(price)<0) return res.status(400).json({error:"Name and valid price required."});
  const item = {id:"custom-"+Date.now(),name:String(name).slice(0,80),category:category||"Main Course",price:Number(price),description:description||"",image:"https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900",available:true};
  menu.push(item); db.menu=menu; writeDB(db); res.json({ok:true,item});
});
app.delete("/api/menu/:id", auth("admin"), (req,res) => {
  const db=readDB(); db.menu=safeMenu(db).filter(p=>p.id!==req.params.id); writeDB(db); res.json({ok:true});
});
app.get("/api/menu-qr", async (req,res) => {
  const base = `${req.protocol}://${req.get("host")}`;
  const url = `${base}/menu`;
  try { res.type("png").send(await QRCode.toBuffer(url,{width:700,margin:2,color:{dark:"#173b2b",light:"#ffffff"}})); }
  catch { res.status(500).send("QR generation failed"); }
});

app.get("/", (req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.get("/menu", (req,res)=>res.sendFile(path.join(__dirname,"public","menu.html")));
app.get("/checkout", (req,res)=>res.sendFile(path.join(__dirname,"public","checkout.html")));
app.get("/confirmation", (req,res)=>res.sendFile(path.join(__dirname,"public","confirmation.html")));
app.get("/kitchen", (req,res)=>res.sendFile(path.join(__dirname,"public","kitchen.html")));
app.get("/admin", (req,res)=>res.sendFile(path.join(__dirname,"public","admin.html")));
app.get("/table-qr", (req,res)=>res.sendFile(path.join(__dirname,"public","table-qr.html")));

app.listen(PORT,()=>console.log(`KHASIYAT RESTAURANT running at http://localhost:${PORT}`));
