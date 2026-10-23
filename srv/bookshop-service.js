const cds = require('@sap/cds');

module.exports = class BookshopService extends cds.ApplicationService {
  async init() {
    const { Books, Users, Purchases, PurchaseItems, Rentals, RentalItems } = cds.entities('bookshop.db');

    this.on('buyBook', async (req) => {
      const { userID, bookID, quantity } = req.data;
      const qty = Number(quantity);
      if (!userID || !bookID || !Number.isInteger(qty) || qty < 1) return req.error(400, 'Provide userID, bookID and a positive integer quantity.');

      const tx = cds.tx(req);
      const user = await tx.run(SELECT.one.from(Users).where({ ID: userID }));
      const book = await tx.run(SELECT.one.from(Books).where({ ID: bookID }));
      if (!user) return req.error(404, 'User not found.');
      if (!book) return req.error(404, 'Book not found.');
      if (book.stock < qty) return req.error(409, 'Insufficient stock.');

      const total = Number((Number(book.price) * qty).toFixed(2));
      const purchaseID = cds.utils.uuid();
      await tx.run(INSERT.into(Purchases).entries({ ID: purchaseID, user_ID: userID, total, purchasedAt: new Date().toISOString() }));
      await tx.run(INSERT.into(PurchaseItems).entries({ ID: cds.utils.uuid(), purchase_ID: purchaseID, book_ID: bookID, quantity: qty, unitPrice: book.price, lineTotal: total }));
      await tx.run(UPDATE(Books).set({ stock: book.stock - qty }).where({ ID: bookID }));
      return tx.run(SELECT.one.from(Purchases).where({ ID: purchaseID }));
    });

    this.on('rentBook', async (req) => {
      const { userID, bookID, quantity } = req.data;
      const qty = Number(quantity);
      if (!userID || !bookID || !Number.isInteger(qty) || qty < 1) return req.error(400, 'Provide userID, bookID and a positive integer quantity.');

      const tx = cds.tx(req);
      const user = await tx.run(SELECT.one.from(Users).where({ ID: userID }));
      const book = await tx.run(SELECT.one.from(Books).where({ ID: bookID }));
      if (!user) return req.error(404, 'User not found.');
      if (!book) return req.error(404, 'Book not found.');
      if (book.stock < qty) return req.error(409, 'Insufficient stock.');

      const rentalID = cds.utils.uuid();
      const dailyRate = Number((Number(book.price) * 0.05).toFixed(2));
      await tx.run(INSERT.into(Rentals).entries({ ID: rentalID, user_ID: userID, status: 'Active', rentedAt: new Date().toISOString() }));
      await tx.run(INSERT.into(RentalItems).entries({ ID: cds.utils.uuid(), rental_ID: rentalID, book_ID: bookID, quantity: qty, dailyRate }));
      await tx.run(UPDATE(Books).set({ stock: book.stock - qty }).where({ ID: bookID }));
      return tx.run(SELECT.one.from(Rentals).where({ ID: rentalID }));
    });

    this.on('returnRentalItem', async (req) => {
      const { rentalItemID } = req.data;
      if (!rentalItemID) return req.error(400, 'Provide rentalItemID.');
      const tx = cds.tx(req);
      const item = await tx.run(SELECT.one.from(RentalItems).where({ ID: rentalItemID }));
      if (!item) return req.error(404, 'Rental item not found.');
      if (item.returnedAt) return req.error(409, 'This rental item has already been returned.');
      await tx.run(UPDATE(RentalItems).set({ returnedAt: new Date().toISOString() }).where({ ID: rentalItemID }));
      const book = await tx.run(SELECT.one.from(Books).where({ ID: item.book_ID }));
      if (book) await tx.run(UPDATE(Books).set({ stock: book.stock + item.quantity }).where({ ID: item.book_ID }));
      return tx.run(SELECT.one.from(RentalItems).where({ ID: rentalItemID }));
    });

    return super.init();
  }
};
