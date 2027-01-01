import '@testing-library/jest-dom/vitest'

// jsdom 沒有 ResizeObserver；Radix 的 Tooltip 定位會用到。只需要能建構，不需要實際量測。
if (!('ResizeObserver' in globalThis)) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
