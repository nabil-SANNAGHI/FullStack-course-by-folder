// file: examples/1.5/no-consumer.mts
interface Order {
  readonly id: string;
  readonly overdue: boolean;
}

const orders = new Map<string, Order>([
  ["A-1", { id: "A-1", overdue: true }],
  ["A-2", { id: "A-2", overdue: false }],
  ["A-3", { id: "A-3", overdue: true }],
]);

let sent = 0;
const sendReminder = (order: Order): string => {
  sent += 1; // stands in for sending an email
  return order.id;
};
const isOverdue = (order: Order): boolean => order.overdue;

const reminders = orders.values().filter(isOverdue).map(sendReminder); // never consumed
console.log("sent:", sent, reminders);

orders.values().filter(isOverdue).forEach(sendReminder); // terminal: pulls every item
console.log("sent:", sent);
