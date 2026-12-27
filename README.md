# Cafe rewards demo

Shows a cafe owner a customer scanning a table code and filling in a form for 10% off, and what the owner sees. Customers, sales and prices are made up, no real messages are sent, and nothing typed leaves the device.

- `?name=Blue+Kettle` shows a cafe's name
- `card.html` makes a printable A6 table card with a QR code for that cafe
- `data.js` holds the menu, customers, offers and sales
- `qr.js` makes the QR codes

Live: https://janakrathi.com/cafe-demo/

After a change, raise the `?v=` number in `index.html` and at the top of `app.js`, so phones fetch the new files.
