import { toast } from 'react-hot-toast'
import { useNavigate } from 'react-router'
import { i18n } from '@/i18n'
import { Providers } from '@/testUtils'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { vi } from 'vitest'
import { useAppDispatch, useAppSelector } from '@/hooks/redux'
import { uiTiming } from '@/constants/time'
import { AccountMenu } from './AccountMenu'

vi.unmock('react-hot-toast')

vi.mock('react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router')>()),
  useNavigate: vi.fn(),
}))

vi.mock('@/hooks/redux', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/hooks/redux')>()),
  useAppDispatch: vi.fn(),
  useAppSelector: vi.fn(),
}))

describe('AccountMenu component', () => {
  const mockNavigate = vi.fn()
  const mockDispatch = vi.fn(() => ({
    unwrap: () => Promise.resolve(),
  }))

  beforeEach(() => {
    vi.mocked(useNavigate).mockReturnValue(mockNavigate)
    vi.mocked(useAppDispatch).mockReturnValue(
      mockDispatch as unknown as ReturnType<typeof useAppDispatch>,
    )
    vi.mocked(useAppSelector).mockReturnValue({
      accessToken: 'mock-token',
      userData: {
        firstName: 'July',
        email: 'july@test.com',
        avatar: 'avatar_url',
      },
    })
    vi.spyOn(toast, 'loading').mockImplementation(() => '')
    vi.spyOn(toast, 'success').mockImplementation(() => '')
    vi.spyOn(toast, 'error').mockImplementation(() => '')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('should render the user avatar when logged in and open the menu on click', async () => {
    render(<AccountMenu />, { wrapper: Providers })

    const avatar = screen.getByTitle('July')
    expect(avatar).toBeInTheDocument()

    await userEvent.click(avatar)
    expect(screen.getByText('Orders')).toBeInTheDocument()
    expect(screen.getByText('Logout')).toBeInTheDocument()
  })

  it('closes the desktop dropdown on Escape and returns focus to the avatar', async () => {
    vi.stubGlobal('innerWidth', 1280)
    render(<AccountMenu />, { wrapper: Providers })
    const user = userEvent.setup()
    const avatar = screen.getByRole('button', { name: 'July' })

    await user.tab()
    await user.keyboard('{Enter}')
    await user.tab()
    expect(screen.getByRole('link', { name: 'July' })).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(avatar).toHaveAttribute('aria-expanded', 'false')
    expect(avatar).toHaveFocus()
  })

  it.each([390, 1280])(
    'switches language and flag from the account menu at %ipx and remembers the choice',
    async (width) => {
      vi.stubGlobal('innerWidth', width)
      localStorage.removeItem('language')
      render(<AccountMenu />, { wrapper: Providers })
      await userEvent.click(screen.getByTitle('July'))
      const english = screen.getByRole('button', { name: 'Switch to Magyar' })
      expect(english).toHaveTextContent('English')
      const englishFlag = within(english).getByAltText('')
      expect(englishFlag).toHaveAttribute('src', 'https://flagcdn.com/gb.svg')
      expect(englishFlag).not.toBeVisible()
      fireEvent.load(englishFlag)
      expect(englishFlag).toBeVisible()
      await userEvent.click(english)

      const hungarian = screen.getByRole('button', { name: 'Váltás: English' })
      expect(hungarian).toHaveTextContent('Magyar')
      const hungarianFlag = within(hungarian).getByAltText('')
      expect(hungarianFlag).toHaveAttribute('src', 'https://flagcdn.com/hu.svg')
      expect(hungarianFlag).not.toBeVisible()
      expect(localStorage.getItem('language')).toBe('hu')
      expect(document.documentElement.lang).toBe('hu')
      await userEvent.click(hungarian)

      expect(document.documentElement.lang).toBe('en')
      expect(localStorage.getItem('language')).toBe('en')
      const englishAgain = screen.getByRole('button', {
        name: 'Switch to Magyar',
      })
      expect(englishAgain).toHaveTextContent('English')
      expect(within(englishAgain).getByAltText('')).not.toBeVisible()
      expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument()
    },
  )

  it.each([390, 767, 768, 1280])(
    'adapts the login button and retains navigation during session restoration at %ipx',
    async (width) => {
      vi.stubGlobal('innerWidth', width)
      localStorage.removeItem('language')
      vi.mocked(useAppSelector).mockReturnValue({
        accessToken: null,
        userData: null,
        userIsLoading: true,
      })
      render(<AccountMenu />, { wrapper: Providers })

      const loginButton = screen.getByTitle('Login/Register')
      expect(loginButton).toHaveAccessibleName(
        width < 768 ? 'Login/Register' : 'Login',
      )
      expect(loginButton.textContent).toBe(width < 768 ? '' : 'Login')
      const languageButton = screen.getByRole('button', {
        name: 'Switch to Magyar',
      })
      expect(
        screen.queryByRole('button', { name: 'English' }),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Magyar' }),
      ).not.toBeInTheDocument()
      const englishFlag = within(languageButton).getByAltText('')
      expect(englishFlag).toHaveAttribute('src', 'https://flagcdn.com/gb.svg')
      expect(englishFlag).not.toBeVisible()
      fireEvent.load(englishFlag)
      expect(englishFlag).toBeVisible()
      await userEvent.click(languageButton)

      const hungarian = screen.getByRole('button', { name: 'Váltás: English' })
      const hungarianFlag = within(hungarian).getByAltText('')
      expect(hungarianFlag).toHaveAttribute('src', 'https://flagcdn.com/hu.svg')
      expect(hungarianFlag).not.toBeVisible()
      expect(localStorage.getItem('language')).toBe('hu')
      await userEvent.click(hungarian)
      expect(localStorage.getItem('language')).toBe('en')
      await userEvent.click(loginButton)

      expect(mockNavigate).toHaveBeenCalledWith('/login')
    },
  )

  it('should handle logout when clicking logout', async () => {
    render(<AccountMenu />, { wrapper: Providers })

    await userEvent.click(screen.getByTitle('July'))
    await userEvent.click(screen.getByText('Logout'))

    expect(mockDispatch).toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith(
      'july@test.com successfully logged out',
      expect.objectContaining({ id: 'logout' }),
    )
  })

  it.each(['success', 'failure'] as const)(
    'uses the current language when a pending logout ends in %s',
    async (outcome) => {
      let finish!: () => void
      const pending = new Promise<void>((resolve, reject) => {
        finish = () => {
          if (outcome === 'success') {
            resolve()
          } else {
            reject(new TypeError('Network request failed'))
          }
        }
      })
      mockDispatch.mockReturnValueOnce({ unwrap: () => pending })
      render(<AccountMenu />, { wrapper: Providers })
      await userEvent.click(screen.getByTitle('July'))
      const logoutButton = screen.getByRole('button', { name: 'Logout' })
      await userEvent.click(logoutButton)
      expect(logoutButton).toBeDisabled()
      expect(toast.loading).toHaveBeenCalledExactlyOnceWith(
        i18n.t('auth.loggingOut'),
        expect.objectContaining({ id: 'logout', duration: Infinity }),
      )

      await act(() => i18n.changeLanguage('hu'))
      await act(async () => {
        finish()
        await pending.catch(() => undefined)
      })

      const notification = outcome === 'success' ? toast.success : toast.error
      const message =
        outcome === 'success'
          ? i18n.t('auth.loggedOut', { email: 'july@test.com' })
          : i18n.t('auth.logoutError')
      expect(notification).toHaveBeenCalledWith(
        message,
        expect.objectContaining({
          id: 'logout',
          duration: uiTiming.toastDurationMs,
        }),
      )

      expect(mockDispatch).toHaveBeenCalledOnce()
    },
  )

  it('keeps the menu open and translates logout failures without navigating away', async () => {
    mockDispatch.mockReturnValueOnce({
      unwrap: () =>
        Promise.reject(
          Object.assign(new Error('Untranslated server message'), {
            code: 'REQUEST_TIMEOUT',
          }),
        ),
    })
    render(<AccountMenu />, { wrapper: Providers })

    await userEvent.click(screen.getByTitle('July'))
    await userEvent.click(screen.getByRole('button', { name: 'Logout' }))

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'The request timed out. Please try again.',
        expect.objectContaining({ id: 'logout' }),
      )
    })
    expect(mockNavigate).not.toHaveBeenCalled()
    expect(screen.getByText('Orders')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Logout' })).toBeEnabled()
  })
})
