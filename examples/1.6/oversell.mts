// file: examples/1.6/oversell.mts
let stock = 1; // one mug left

async function reserveRemote(): Promise<void> {
  await null; // stands in for the warehouse API call
}

async function buy(buyer: string): Promise<void> {
  if (stock >= 1) {
    // check
    await reserveRemote(); // the other buyer passes the same check here
    stock -= 1; // act
    console.log(`${buyer} bought, stock ${stock}`);
  } else {
    console.log(`${buyer}: sold out`);
  }
}

async function buyFixed(buyer: string): Promise<void> {
  if (stock < 1) {
    console.log(`${buyer}: sold out`);
    return;
  }
  stock -= 1; // check and act in one stretch: nothing can run between them
  console.log(`${buyer} bought, stock ${stock}`);
  await reserveRemote().catch((reason: unknown) => {
    stock += 1; // the warehouse refused: give the mug back
    throw reason; // and still report the failure to the caller
  });
}

async function main(): Promise<void> {
  await Promise.all([buy("Ana"), buy("Ben")]);
  stock = 1;
  console.log("fixed:");
  await Promise.all([buyFixed("Ana"), buyFixed("Ben")]);
}

main();
