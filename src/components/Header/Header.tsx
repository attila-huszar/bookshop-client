import { useMatch } from 'react-router'
import { ROUTE } from '@/routes/route'
import { AccountMenu, BasketButton, Menu, Search } from './components'
import { StyledHeader } from './Header.style'

export function Header() {
  const isHome = useMatch(ROUTE.HOME) !== null

  return (
    <StyledHeader $fadeBottom={isHome}>
      <Menu />
      <Search />
      <AccountMenu />
      <BasketButton />
    </StyledHeader>
  )
}
