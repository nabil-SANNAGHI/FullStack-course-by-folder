// file: examples/1.10/broken/function-param.mts
type Order = { id: string; totalMinor: number };
type PlacedOrder = Order & { placedAt: string };

const handlePlaced = (order: PlacedOrder): string => order.placedAt;
const handleAny: (order: Order) => string = handlePlaced;

console.log(handleAny({ id: "o-1", totalMinor: 5 }));
