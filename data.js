// Everything here is made up for the demo. Days count back from today.
export const OFF = 10; // percent off the next visit, for filling in the form
export const OFFER_COST = 1; // rupees per offer message, about, with GST

// price and cost in rupees, sold = last month
export const MENU = [
  { name: 'Cappuccino', price: 200, cost: 40, sold: 412 },
  { name: 'Cold coffee', price: 220, cost: 60, sold: 386 },
  { name: 'Pour over', price: 240, cost: 55, sold: 73 },
  { name: 'Masala chai', price: 90, cost: 20, sold: 455 },
  { name: 'Veg sandwich', price: 210, cost: 95, sold: 198 },
  { name: 'Paneer wrap', price: 260, cost: 105, sold: 142 },
  { name: 'Avocado toast', price: 340, cost: 170, sold: 61 },
  { name: 'Penne pasta', price: 320, cost: 165, sold: 58 },
  { name: 'French fries', price: 150, cost: 55, sold: 264 },
  { name: 'Brownie', price: 160, cost: 50, sold: 205 },
  { name: 'Cheesecake', price: 280, cost: 110, sold: 84 },
  { name: 'Blueberry muffin', price: 140, cost: 75, sold: 52 },
];
export const PAIR = { a: 'brownie', b: 'cold coffee', together: 96, of: 205, apart: 380, combo: 340 };

// average bills on a weekday, by the hour they start
export const BILLS = [[9, 6], [10, 9], [11, 14], [12, 17], [13, 19], [14, 13], [15, 5], [16, 6], [17, 15], [18, 22], [19, 26], [20, 24], [21, 17]];

const c = (name, joined, last, visits, spend, fav, bday, ok = true) => ({ name, joined, last, visits, spend, fav, bday, ok, off: visits > 1 ? 'Used' : 'Ready to use' });
export const CUSTOMERS = [
  c('Aarav Mehta', 160, 1, 22, 7900, 'Cappuccino', '14 Mar'),
  c('Diya Shah', 121, 2, 17, 6400, 'Cold coffee', '2 Aug'),
  c('Kabir Anand', 98, 3, 12, 5300, 'Pour over', '29 Nov'),
  c('Meera Iyer', 140, 4, 14, 8200, 'Cheesecake', '9 Jan'),
  c('Rohan Das', 77, 5, 8, 2150, 'Masala chai', '21 Jun', false),
  c('Sana Khan', 64, 6, 7, 2600, 'Brownie', '5 May'),
  c('Tara Nair', 58, 9, 6, 1900, 'Veg sandwich', '17 Oct'),
  c('Vihaan Rao', 85, 13, 9, 3100, 'Cold coffee', ''),
  c('Isha Kapoor', 6, 1, 2, 640, 'Cold coffee', '30 Jul'),
  c('Neel Joshi', 5, 5, 1, 260, 'Paneer wrap', '11 Feb'),
  c('Pooja Verma', 3, 3, 1, 400, 'Cappuccino', '', false),
  c('Yash Patel', 2, 0, 2, 520, 'Masala chai', '8 Sep'),
  c('Anika Bose', 34, 18, 3, 980, 'Avocado toast', '26 Apr'),
  c('Dev Malhotra', 41, 22, 2, 700, 'French fries', ''),
  c('Farah Ali', 150, 33, 11, 5600, 'Cheesecake', '19 Dec'),
  c('Gaurav Sen', 132, 38, 6, 2300, 'Cappuccino', '3 Mar'),
  c('Kiara Dutta', 119, 41, 4, 1450, 'Brownie', '12 Aug'),
  c('Manav Gill', 110, 47, 5, 1700, 'Penne pasta', '', false),
  c('Riya Pillai', 95, 52, 3, 860, 'Masala chai', '24 Jan'),
  c('Zoya Mirza', 104, 63, 2, 560, 'Cold coffee', '7 Jul'),
];

export const GROUPS = {
  all: { label: 'Everyone', test: () => true, offer: 'Hi {name}! This week, buy any coffee and get a brownie at half price.' },
  new: { label: 'New', test: (p) => p.joined <= 7, offer: 'Thanks for joining, {name}! Your 10% off is waiting. Come back this week to use it.' },
  regular: { label: 'Regulars', test: (p) => p.visits >= 5 && p.last < 30, offer: 'Hi {name}! Come in between 3 and 5 pm this week and get 10% off.' },
  big: { label: 'Big spenders', test: (p) => p.spend >= 5000, offer: 'Hi {name}! Try our pour over this week. The first one is on us.' },
  away: { label: 'Not seen for 30 days', test: (p) => p.last >= 30, offer: 'We miss you, {name}! Here is 20% off your next visit, until Sunday.' },
};
