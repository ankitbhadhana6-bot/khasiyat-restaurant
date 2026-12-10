KHASIYAT RESTAURANT — LOCAL DEMO

1) Install Node.js (LTS) on your computer.
2) Open this folder in VS Code.
3) Open Terminal > New Terminal.
4) Run: npm install
5) Run: npm start
6) Open http://localhost:3000

CUSTOMER:
- Homepage: http://localhost:3000/
- Menu: http://localhost:3000/menu
- One common menu QR: open http://localhost:3000/table-qr and print the single QR code.
- Customers scan the same QR at any table, add items, then MUST select Table 1–10 at checkout before proceeding.

DASHBOARDS:
- Admin: http://localhost:3000/admin
- Kitchen: http://localhost:3000/kitchen
- Demo admin password: ChangeThisAdminPassword
- Demo kitchen password: ChangeThisKitchenPassword

IMPORTANT:
- This project uses a clearly labelled SIMULATED demo payment only.
- No real money is collected. Do not present the demo payment as a real payment.
- Orders are created only after the demo payment confirmation endpoint succeeds.
- Data is stored in database/orders.json for this local demo.
- For a real public restaurant system, add a production database, HTTPS, secure secret/password
  management, rate limiting, backups, and Razorpay/another legitimate gateway with server-side
  signature/webhook verification before accepting paid orders.
- QR codes use your current public website URL when generated. localhost QR codes only work
  on the same computer; for customer phones, deploy the app and print QR codes from the live URL.
