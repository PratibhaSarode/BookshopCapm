using { bookshop.db as db } from '../db/schema';

service BookshopService @(path: '/book') {
  entity Countries      as projection on db.Countries;
  entity States         as projection on db.States;
  entity Cities         as projection on db.Cities;
  entity Users          as projection on db.Users;
  entity Authors        as projection on db.Authors;
  entity Genres         as projection on db.Genres;
  entity Languages      as projection on db.Languages;
  entity Books          as projection on db.Books;
  entity Purchases      as projection on db.Purchases;
  entity PurchaseItems  as projection on db.PurchaseItems;
  entity Rentals        as projection on db.Rentals;
  entity RentalItems    as projection on db.RentalItems;

  action buyBook(userID: UUID, bookID: UUID, quantity: Integer) returns Purchases;
  action rentBook(userID: UUID, bookID: UUID, quantity: Integer) returns Rentals;
  action returnRentalItem(rentalItemID: UUID) returns RentalItems;
}
