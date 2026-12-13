# C.A.W.L.L.

Public website of the Committee Against Wheel Lobbies in Locomotion.

Website: https://cawll.github.io/

## Publishing

GitHub Pages publishes the root of the `main` branch. The site uses static HTML, CSS, JavaScript and local images, with no build step. `.nojekyll` disables Jekyll processing.

Edit the relevant HTML page, `style.css`, `app.js`, or files in `assets/`, then commit changes to `main` to publish an update.

## Local preview

Run `python3 -m http.server 8000` from this directory and open http://localhost:8000/.

## Content

The site contains the original 11 pages and the existing supporter photo mosaic. The supporter images retain the obscured faces used in the migrated version.

## T-shirt reservations

`support.html` collects non-binding requests for the next T-shirt batch. The previous batch price is EUR 18 per shirt, subject to future supplier prices. There is no checkout or payment collection.

The form uses standard multipart submission through FormSubmit to `cawll.info@gmail.com`. Each request includes the selected variants, contact email, a reference, a CSV attachment, and the CSV text in the email body as a backup. FormSubmit requires one-time activation from the recipient mailbox. Delivery must be verified before relying on the form. The page has a direct email alternative. JavaScript creates the CSV and serializes all selected variants into the native form submission. FormSubmit handles the spam check and redirects back to the confirmation page.

The mailbox is the reservation record; this site does not maintain a shared spreadsheet or database. Save the CSV attachments from the mailbox to open them in Excel. Never commit contact records or FormSubmit archive API credentials to this public repository. FormSubmit's own submission archive is limited to 30 days; email copies and saved CSV attachments are separate from that archive.

For visitors without JavaScript, the native HTML form sends one colour/size/quantity combination through FormSubmit; no CSV attachment is generated in that fallback.
