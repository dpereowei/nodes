type Entry = {
  status: number;
  body: any;
};

const store = new Map<string, Entry>();

export const idempotencyStore = {
  get(key: string) {
    return store.get(key);
  },
  set(key: string, entry: Entry) {
    store.set(key, entry);
  }
};