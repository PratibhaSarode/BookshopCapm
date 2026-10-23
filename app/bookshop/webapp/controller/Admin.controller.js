sap.ui.define(["sap/ui/core/mvc/Controller", "sap/ui/model/json/JSONModel", "sap/m/MessageBox", "sap/m/MessageToast"], function (Controller, JSONModel, MessageBox, MessageToast) {
  "use strict";
  const API = "/book"; const fmt = v => v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—"; const days = (a,b) => Math.max(1, Math.ceil((new Date(b || Date.now()) - new Date(a)) / 86400000));
  return Controller.extend("capm.bookshop.controller.Admin", {
    onInit: function () { this.loadReports(); },
    _get: async function (path, options) { const r = await fetch(API + path, { headers: { Accept: "application/json", ...(options?.body ? { "Content-Type": "application/json" } : {}) }, ...(options || {}) }); const d = r.status === 204 ? null : await r.json().catch(() => null); if (!r.ok) throw new Error(d?.error?.message || d?.message || `Request failed (${r.status})`); return d; },
    loadReports: async function () {
      try {
        const [p, pi, r, ri] = await Promise.all([this._get("/Purchases?$select=ID,purchasedAt,total&$expand=user($select=name,email)"), this._get("/PurchaseItems?$select=ID,quantity,unitPrice,lineTotal&$expand=book($select=title,isbn),purchase($select=ID,purchasedAt,total;$expand=user($select=name,email))"), this._get("/Rentals?$select=ID,rentedAt,status&$expand=user($select=name,email)"), this._get("/RentalItems?$select=ID,quantity,dailyRate,returnedAt&$expand=book($select=title,isbn),rental($select=ID,rentedAt,status;$expand=user($select=name,email))")]);
        const purchases=p.value||[], purchaseItems=pi.value||[], rentals=r.value||[], rentalItems=ri.value||[];
        const rentalRows=rentalItems.map(x=>({ID:x.ID,rentalIDShort:x.rental?.ID?.slice(0,8)||"",rentalItemID:x.ID,bookTitle:x.book?.title||"",isbn:x.book?.isbn||"",customerName:x.rental?.user?.name||"",customerEmail:x.rental?.user?.email||"",rentedOn:fmt(x.rental?.rentedAt),quantity:x.quantity,dailyRate:Number(x.dailyRate||0),returnedOn:fmt(x.returnedAt),status:x.returnedAt?"Returned":"Active",rentAccrued:(Number(x.dailyRate||0)*Number(x.quantity||0)*days(x.rental?.rentedAt,x.returnedAt)).toFixed(2)}));
        const purchaseRows=purchaseItems.map(x=>({purchaseIDShort:x.purchase?.ID?.slice(0,8)||"",bookTitle:x.book?.title||"",isbn:x.book?.isbn||"",customerName:x.purchase?.user?.name||"",customerEmail:x.purchase?.user?.email||"",purchasedOn:fmt(x.purchase?.purchasedAt),quantity:x.quantity,unitPrice:Number(x.unitPrice||0).toFixed(2),lineTotal:Number(x.lineTotal||0).toFixed(2),orderTotal:Number(x.purchase?.total||0).toFixed(2)}));
        this.getView().setModel(new JSONModel({purchaseRevenue:purchases.reduce((s,x)=>s+Number(x.total||0),0).toFixed(2),rentalRevenue:rentalRows.reduce((s,x)=>s+Number(x.rentAccrued),0).toFixed(2),activeRentals:rentalRows.filter(x=>x.status==="Active").length,rentalRows,purchaseRows}),"vm");
      } catch(e) { MessageBox.error("Could not load administration reports.\n\n"+e.message); }
    },
    onRefresh: function () { this.loadReports(); },
    onReturnRental: async function(e) { const row=e.getSource().getBindingContext("vm").getObject(); try { await this._get("/returnRentalItem",{method:"POST",body:JSON.stringify({rentalItemID:row.rentalItemID})}); MessageToast.show("Rental returned and stock restored"); this.loadReports(); } catch(err) { MessageBox.error(err.message); } },
    onBack: function () { this.getOwnerComponent().getRouter().navTo("books"); }
  });
});
