import { mkdirSync, writeFileSync } from 'node:fs';

const TZ = 'Asia/Kolkata';
const day = offset => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('en-CA', { timeZone: TZ });
};

// Repeatable random numbers (same sequence on every run)
let seed = 42;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // 0 ... 1
const between = (min, max) => min + Math.floor(rand() * (max - min + 1)); // whole number
const pick = list => list[Math.floor(rand() * list.length)];

// 20 customers with names and languages
const names = [
  'Acme Logistics', 'Nordhafen GmbH', 'Deccan Traders', 'Blue Coast Shipping', 'Harbor Freight Co',
  'Rhein Cargo AG', 'Ganga Exports', 'Pacific Lines', 'Atlas Forwarding', 'Mumbai Port Supplies',
  'Elbe Shipping', 'Sahyadri Agro', 'Iberia Maritime', 'Northstar Retail', 'Bengal Textiles',
  'Alpine Machines', 'Coromandel Foods', 'Andes Trading', 'Kaveri Pharma', 'Baltic Containers'
];
const languages = ['EN', 'DE', 'HI', 'ES'];
const noEmail = ['C107', 'C113', 'C118'];            // contacts without email, to test the 422 rule

const contacts = ['Customer,CustomerName,ContactName,Email,Language'];
names.forEach((name, i) => {
  const c = `C${100 + i}`;                           // C100 ... C119
  const email = noEmail.includes(c) ? '' : `mckr.1987+${c.toLowerCase()}@gmail.com`;
  contacts.push(`${c},${name},Contact ${c},${email},${languages[i % languages.length]}`);
});

// About 150 open invoices, spread over all due buckets
const items = ['InvoiceNo,CompanyCode,Customer,ContractNo,Amount,Currency,NetDueDate,IsCleared'];
let no = 90000001;
names.forEach((_, i) => {
  const c = `C${100 + i}`;
  const count = between(5, 10);                      // each customer gets 5 to 10 invoices
  for (let k = 0; k < count; k++) {
    const offset = between(-60, 15);                 // 60 days overdue ... 15 days ahead
    const amount = (between(500, 25000) + rand()).toFixed(2);
    const currency = pick(['INR', 'INR', 'INR', 'EUR', 'USD']);   // mostly INR
    items.push(`${no++},1000,${c},CT-${c}-${k + 1},${amount},${currency},${day(offset)},false`);
  }
});

// A few cleared invoices, which must never appear in the apps
for (let k = 0; k < 5; k++) {
  items.push(`${90000901 + k},1000,${pick(['C100', 'C101', 'C102'])},CT-CLEARED-${k + 1},${between(1000, 9000)}.00,INR,${day(between(-20, -1))},true`);
}

mkdirSync('db/data', { recursive: true });
writeFileSync('db/data/s4-OpenItems.csv', items.join('\n'));
writeFileSync('db/data/s4-CustomerContacts.csv', contacts.join('\n'));
console.log(`Generated ${items.length - 1} open items and ${contacts.length - 1} contacts`);