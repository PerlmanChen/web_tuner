import '@testing-library/jest-dom/vitest'
import { installMatchMedia, resetViewport } from './viewport'

// jsdom 沒有 ResizeObserver；Radix 的 Tooltip 定位會用到。只需要能建構，不需要實際量測。
if (!('ResizeObserver' in globalThis)) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

// 版面斷點由測試控制，預設為手機寬度
installMatchMedia()
afterEach(() => resetViewport())
