const money = n => "₹" + Number(n).toFixed(0);
const qs = s => document.querySelector(s);
const getCart = () => JSON.parse(localStorage.getItem("khCart") || "[]");
const setCart = c => localStorage.setItem("khCart", JSON.stringify(c));
const tableNo = () => {
  const raw = new URLSearchParams(location.search).get("table") || localStorage.getItem("khTable");
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 10 ? n : null;
};
async function api(url, options={}) {
  const res=await fetch(url,{headers:{"Content-Type":"application/json"},...options});
  const data=await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}
function cartCount(){return getCart().reduce((s,x)=>s+x.qty,0)}
function addItem(id){const c=getCart(), found=c.find(x=>x.id===id);if(found)found.qty++;else c.push({id,qty:1});setCart(c);updateCartBadge()}
function changeQty(id,delta){let c=getCart().map(x=>x.id===id?{...x,qty:x.qty+delta}:x).filter(x=>x.qty>0);setCart(c);updateCartBadge()}
function updateCartBadge(){document.querySelectorAll("[data-cart-count]").forEach(e=>e.textContent=cartCount())}
function nav(){return `<nav class="nav container"><a class="brand" href="/">KHASIYAT<small>PURE VEGETARIAN</small></a><div class="navlinks"><a href="/">Home</a><a href="/menu">Menu</a><a href="/menu">Order</a><a href="/checkout">Cart (<span data-cart-count>${cartCount()}</span>)</a></div></nav>`}
function footer(){return `<footer class="footer"><div class="container footer-grid"><div><div class="brand" style="color:white">KHASIYAT RESTAURANT</div><p>Pure vegetarian. Made with care.</p></div><div><b>Sikar, Rajasthan</b><p>Call: +91 8440895870</p></div><div><p>© ${new Date().getFullYear()} Khasiyat Restaurant</p></div></div></footer>`}
document.addEventListener("DOMContentLoaded",()=>{document.querySelectorAll("[data-nav]").forEach(e=>e.innerHTML=nav());document.querySelectorAll("[data-footer]").forEach(e=>e.innerHTML=footer());updateCartBadge()});
