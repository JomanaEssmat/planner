/** The tests run in Node, so give them the few browser things the app's data code touches. */
class MemoryStorage {
  private map = new Map<string, string>()
  get length() {
    return this.map.size
  }
  key = (i: number) => [...this.map.keys()][i] ?? null
  getItem = (k: string) => this.map.get(k) ?? null
  setItem = (k: string, v: string) => void this.map.set(k, String(v))
  removeItem = (k: string) => void this.map.delete(k)
  clear = () => this.map.clear()
}

const define = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
define('localStorage', new MemoryStorage())
define('window', globalThis)
define('isSecureContext', true)
