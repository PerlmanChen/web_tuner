import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import type { UpdateApi } from '../pwa/updates'
import { createSettingsStore } from '../data/storage'
import { fakeTunerDeps } from '../test/audioDoubles'

/** 假的 service worker 更新來源：測試可自行觸發「有新版本」。 */
function fakeUpdateApi() {
  const apply = vi.fn(async (reloadPage?: boolean) => void reloadPage)
  let notify: (() => void) | null = null
  const api: UpdateApi = {
    subscribe(onNeedRefresh) {
      notify = onNeedRefresh
      return apply
    },
  }
  return { api, apply, newVersionInstalled: () => act(() => notify?.()) }
}

function renderApp(update = fakeUpdateApi(), languages: readonly string[] = ['en']) {
  const user = userEvent.setup()
  const fake = fakeTunerDeps()
  render(
    <App
      store={createSettingsStore(null)}
      languages={languages}
      tunerDeps={fake.deps}
      toneDeps={fake.deps}
      updateApi={update.api}
    />,
  )
  return { user, fake, update }
}

describe('更新提示', () => {
  it('沒有新版本時不顯示提示', () => {
    renderApp()
    expect(screen.queryByText('A new version is available.')).not.toBeInTheDocument()
  })

  it('安裝新版 service worker 時顯示提示，且不中斷聆聽', async () => {
    const { user, fake, update } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Start' }))
    fake.emit(fake.sine(440), 0)
    expect(await screen.findByText('A4')).toBeInTheDocument()

    update.newVersionInstalled()

    expect(screen.getByRole('status')).toHaveTextContent('A new version is available.')
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument()
    expect(screen.getByTestId('note')).toHaveTextContent('A4')
    expect(fake.loop.stop).not.toHaveBeenCalled()
    expect(update.apply).not.toHaveBeenCalled()
  })

  it('按下更新才套用並重新載入', async () => {
    const { user, update } = renderApp()
    update.newVersionInstalled()
    await user.click(screen.getByRole('button', { name: 'Update' }))

    expect(update.apply).toHaveBeenCalledWith(true)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('按下稍後會關閉提示且不套用更新', async () => {
    const { user, update } = renderApp()
    update.newVersionInstalled()
    await user.click(screen.getByRole('button', { name: 'Later' }))

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(update.apply).not.toHaveBeenCalled()
  })

  it('以繁體中文顯示提示', () => {
    const { update } = renderApp(fakeUpdateApi(), ['zh-TW'])
    update.newVersionInstalled()
    expect(screen.getByRole('status')).toHaveTextContent('有新版本可用。')
    expect(screen.getByRole('button', { name: '更新' })).toBeInTheDocument()
  })
})
