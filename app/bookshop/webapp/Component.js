sap.ui.define(["sap/ui/core/UIComponent", "sap/ui/model/json/JSONModel"], function (UIComponent, JSONModel) {
  "use strict";
  return UIComponent.extend("capm.bookshop.Component", {
    metadata: { manifest: "json" },
    init: function () {
      UIComponent.prototype.init.apply(this, arguments);
      this.setModel(new JSONModel({ books: [], filteredBooks: [], users: [], rentals: [], purchases: [], rentalRows: [], purchaseRows: [], search: "", genre: "", sort: "title", totalStock: 0, totalGenres: 0, purchaseRevenue: 0, rentalRevenue: 0, activeRentals: 0, busy: false }), "vm");
      this.getRouter().initialize();
    }
  });
});
