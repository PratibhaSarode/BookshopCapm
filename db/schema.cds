namespace bookshop.db;

using { cuid, managed } from '@sap/cds/common';

entity Countries : cuid, managed {
  code        : String(3) not null;
  name        : String(100) not null;
  states      : Composition of many States on states.country = $self;
}

entity States : cuid, managed {
  code        : String(10);
  name        : String(100) not null;
  country     : Association to Countries not null;
  cities      : Composition of many Cities on cities.state = $self;
}

entity Cities : cuid, managed {
  name        : String(100) not null;
  state       : Association to States not null;
  users       : Association to many Users on users.city = $self;
}

entity Users : cuid, managed {
  name        : String(120) not null;
  age         : Integer;
  email       : String(255) not null;
  nationality : String(80);
  city        : Association to Cities;
  purchases   : Association to many Purchases on purchases.user = $self;
  rentals     : Association to many Rentals on rentals.user = $self;
}

entity Authors : cuid, managed {
  name        : String(120) not null;
  biography   : LargeString;
  books       : Association to many Books on books.author = $self;
}

entity Genres : cuid, managed {
  name        : String(80) not null;
  books       : Association to many Books on books.genre = $self;
}

entity Languages : cuid, managed {
  name        : String(80) not null;
  books       : Association to many Books on books.language = $self;
}

entity Books : cuid, managed {
  title       : String(200) not null;
  isbn        : String(20);
  description : LargeString;
  publishedOn : Date;
  price       : Decimal(10,2) not null default 0;
  stock       : Integer not null default 0;
  author      : Association to Authors;
  genre       : Association to Genres;
  language    : Association to Languages;
  purchaseItems : Association to many PurchaseItems on purchaseItems.book = $self;
  rentalItems   : Association to many RentalItems on rentalItems.book = $self;
}

entity Purchases : cuid, managed {
  purchasedAt : Timestamp not null default $now;
  user        : Association to Users not null;
  total       : Decimal(12,2) not null default 0;
  items       : Composition of many PurchaseItems on items.purchase = $self;
}

entity PurchaseItems : cuid {
  purchase    : Association to Purchases not null;
  book        : Association to Books not null;
  quantity    : Integer not null default 1;
  unitPrice   : Decimal(10,2) not null;
  lineTotal   : Decimal(12,2) not null;
}

entity Rentals : cuid, managed {
  rentedAt    : Timestamp not null default $now;
  user        : Association to Users not null;
  status      : String(20) not null default 'Active';
  items       : Composition of many RentalItems on items.rental = $self;
}

entity RentalItems : cuid {
  rental      : Association to Rentals not null;
  book        : Association to Books not null;
  quantity    : Integer not null default 1;
  dailyRate   : Decimal(10,2) not null;
  returnedAt  : Timestamp;
}
