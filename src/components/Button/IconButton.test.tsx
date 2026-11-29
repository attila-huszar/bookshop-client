import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { vi } from 'vitest'
import { IconButton } from './IconButton'

describe('IconButton', () => {
  it('renders its icon and title and handles clicks', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <IconButton
        onClick={onClick}
        icon={<span aria-hidden="true">Custom icon</span>}
        title="Icon action"
      />,
    )

    const button = screen.getByRole('button', { name: 'Icon action' })
    expect(button).toContainElement(screen.getByText('Custom icon'))
    await user.click(button)

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('replaces its loading icon and keeps the accessible name', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <IconButton
        onClick={onClick}
        icon={<span aria-hidden="true">Delete icon</span>}
        aria-label="Delete"
        loading
      />,
    )
    const button = screen.getByRole('button', { name: 'Delete' })

    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('Delete icon')).not.toBeInTheDocument()
    await user.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })
})
