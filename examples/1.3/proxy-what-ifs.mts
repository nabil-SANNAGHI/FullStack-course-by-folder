// file: examples/1.3/proxy-what-ifs.mts
const order = { status: "draft" };

// 1. a set trap that reports failure instead of writing
const silent = new Proxy(order, {
  set(): boolean {
    return false;
  },
});
try {
  silent.status = "placed";
} catch (error) {
  console.log(String(error));
}
console.log(Reflect.set(silent, "status", "placed"), order.status);

// 2. forwarding with and without the receiver
const price = {
  base: 2,
  get double(): number {
    return this.base * 2;
  },
};
const withReceiver = new Proxy(price, {
  get(target, key, receiver) {
    return key === "base" ? 10 : Reflect.get(target, key, receiver);
  },
});
const withoutReceiver = new Proxy(price, {
  get(target, key) {
    return key === "base" ? 10 : Reflect.get(target, key);
  },
});
console.log(withReceiver.double, withoutReceiver.double);

// 3. a proxy that can be switched off
const access = Proxy.revocable(order, {});
console.log(access.proxy.status);
access.revoke();
try {
  console.log(access.proxy.status);
} catch (error) {
  console.log(String(error));
}
