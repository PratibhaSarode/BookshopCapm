# CAPM Bookshop — SAPUI5 Fiori app + CAP OData V4

This project contains a CAP Node.js backend and a SAPUI5 freestyle Fiori frontend built with XML views and JavaScript controllers. The frontend is not implemented as a standalone HTML/JavaScript page; `webapp/index.html` is only the standard UI5 bootstrap entry point.

## Prerequisites
- Node.js 22 or later (the project was adapted for the local Node 25 setup; an LTS release is recommended for general development)
- npm
- Internet connection to load SAPUI5 from the official SAPUI5 CDN

## Option A — Run the complete app on port 4004
From the project root in PowerShell:

```powershell
npm install
npm run watch
```

Open **http://localhost:4004/**.

## Option B — Run through UI5 tooling / Fiori development workflow
Terminal 1, from the project root:

```powershell
npm run watch
```

Terminal 2:

```powershell
cd app/bookshop
npm install
npm start
```

Open **http://localhost:8080/**. UI5 tooling proxies `/book` calls to the CAP server on port 4004.

## Features
- Book catalogue with search, genre filter, and sorting by title, price, or stock
- Book details including author, genre, language, ISBN, price, stock, and estimated daily rental rate
- Buy and rent flows with customer selection and quantity validation
- Administration dashboard with purchase totals, accrued rental estimates, active rentals, and detailed rental/purchase reports
- Return rented books; the backend marks the item as returned and restores the book stock

## Backend
- CAP OData V4 service: `http://localhost:4004/book/`
- Books: `http://localhost:4004/book/Books`
- Customers: `http://localhost:4004/book/Users`
- Actions: `buyBook`, `rentBook`, `returnRentalItem`
- Local database: SQLite (`db.sqlite`), seeded from `db/data/`

Rental charges shown in the admin dashboard are estimates: daily rate × quantity × billable days, with a minimum of one day. The backend does not record actual payments. Returning a rental item returns its full quantity; partial returns are not supported by the current data model.

SQLite is for local development, not production persistence on SAP BTP. Choose a supported managed database for deployment.


## SAPUI5 views and controllers
The generated-style UI5 structure includes `controller/App.controller.js`, `Books.controller.js`, `BookDetails.controller.js`, and `Admin.controller.js`, plus matching XML views in `webapp/view/`. The original integrated dashboard remains the default home page; the routed catalogue and administration pages are available at `/#/books` and `/#/admin`, with book details opened from the catalogue.
