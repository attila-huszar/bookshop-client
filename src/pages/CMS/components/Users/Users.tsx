import { useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useOutletContext } from 'react-router'
import { useCmsUsersQuery } from '@/store/api/usersApi'
import { Alert } from '@/components/Alert'
import { IconButton } from '@/components/Button'
import { Loading } from '@/components/Loading'
import { Pagination } from '@/components/Pagination'
import { useCmsPagination } from '@/hooks/useCmsPagination'
import { type CMSOutletContext, CmsTab } from '@/types'
import { EditIcon } from '@/assets/svg'
import {
  LoadingContainer,
  StyledTable,
  TableActions,
} from '../../styles/CMS.style'

export const Users = () => {
  const { t } = useTranslation()
  const captionId = useId()
  const resultsRef = useRef<HTMLDivElement>(null)

  const {
    data: allUsers = [],
    isLoading: usersLoading,
    error: usersError,
  } = useCmsUsersQuery(undefined, { refetchOnMountOrArgChange: true })
  const {
    showDeletedUsers,
    selectedItems,
    setSelectedItems,
    setIsDialogOpen,
    setIsEditing,
    setEditedItem,
  } = useOutletContext<CMSOutletContext>()
  const users = allUsers.filter(
    (user) => Boolean(user.deletedAt) === showDeletedUsers,
  )
  const { currentPage, itemsPerPage, pageStart, onPageChange } =
    useCmsPagination(CmsTab.Users, users.length)

  if (usersLoading) {
    return (
      <LoadingContainer>
        <Loading message={t('cms.usersLoading')} />
      </LoadingContainer>
    )
  }

  if (usersError) {
    return <Alert message={t('cms.usersError')} error={usersError} />
  }

  if (users.length === 0) {
    return (
      <Alert
        message={
          showDeletedUsers ? t('cms.usersRemovedEmpty') : t('cms.usersEmpty')
        }
      />
    )
  }

  const sortedUsers = [...users].sort((a, b) => {
    if (a.id === undefined || b.id === undefined) {
      return 0
    }

    return a.id - b.id
  })
  const visibleUsers = sortedUsers.slice(pageStart, pageStart + itemsPerPage)
  const allSelected = visibleUsers.every((user) =>
    selectedItems.users.includes(user.id),
  )

  return (
    <>
      <StyledTable ref={resultsRef} aria-labelledby={captionId}>
        <table>
          <caption id={captionId}>
            {t('cms.entities.user', { count: 2 })}
          </caption>
          <thead>
            <tr>
              <th scope="col">
                <input
                  type="checkbox"
                  aria-label={t('common.selectAll')}
                  checked={allSelected}
                  onChange={() =>
                    allSelected
                      ? setSelectedItems({
                          ...selectedItems,
                          users: [],
                        })
                      : setSelectedItems({
                          ...selectedItems,
                          users: visibleUsers.map((user) => user.id),
                        })
                  }
                />
              </th>
              <th scope="col">{t('common.fields.id')}</th>
              <th scope="col">{t('common.fields.firstName')}</th>
              <th scope="col">{t('common.fields.lastName')}</th>
              <th scope="col">{t('common.fields.email')}</th>
              <th scope="col">{t('common.fields.role')}</th>
              <th scope="col">{t('common.fields.address')}</th>
              <th scope="col">{t('common.fields.avatar')}</th>
              <th scope="col">{t('common.fields.verified')}</th>
              <th scope="col">{t('common.fields.createdAt')}</th>
              <th scope="col">{t('common.fields.updatedAt')}</th>
              <th scope="col" className="actions">
                {t('common.fields.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {visibleUsers.map((user) => {
              return (
                <tr
                  key={user.id}
                  onClick={() => {
                    setIsEditing(false)
                    setEditedItem(user)
                    setIsDialogOpen(true)
                  }}
                  className={
                    selectedItems.users.includes(user.id) ? 'selected' : ''
                  }>
                  <td
                    style={{ textAlign: 'center' }}
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedItems((prev) => ({
                        ...prev,
                        users: prev.users.includes(user.id)
                          ? prev.users.filter((id) => id !== user.id)
                          : [...prev.users, user.id],
                      }))
                    }}>
                    <input
                      type="checkbox"
                      checked={selectedItems.users.includes(user.id)}
                      aria-label={t('cms.selectRecord', {
                        entity: t('cms.user').toLocaleLowerCase(),
                        id: user.id,
                      })}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => {
                        setSelectedItems((prev) => ({
                          ...prev,
                          users: prev.users.includes(user.id)
                            ? prev.users.filter((id) => id !== user.id)
                            : [...prev.users, user.id],
                        }))
                      }}
                    />
                  </td>
                  <td>{user.id}</td>
                  <td>{user.firstName}</td>
                  <td>{user.lastName}</td>
                  <td>{user.email}</td>
                  <td>{t(`cms.roles.${user.role}`)}</td>
                  <td>
                    {user.address &&
                      Object.values(user.address).filter(Boolean).join(', ')}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {user.avatar && (
                      <img
                        src={user.avatar}
                        alt={t('cms.userAvatar')}
                        height={32}
                      />
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {user.verified ? '✔️' : '❌'}
                  </td>
                  <td>
                    {new Date(user.createdAt).toLocaleString('hu-HU', {
                      year: '2-digit',
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td>
                    {new Date(user.updatedAt).toLocaleString('hu-HU', {
                      year: '2-digit',
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="actions">
                    <TableActions>
                      <IconButton
                        type="button"
                        title={t('cms.edit', {
                          entity: t('cms.user').toLocaleLowerCase(),
                        })}
                        aria-label={t('cms.editRecord', {
                          entity: t('cms.user').toLocaleLowerCase(),
                          id: user.id,
                        })}
                        disabled={showDeletedUsers}
                        onClick={(e) => {
                          e.stopPropagation()
                          setIsEditing(true)
                          setIsDialogOpen(true)
                          setEditedItem(user)
                        }}
                        icon={<EditIcon aria-hidden="true" />}
                        $size="sm"
                      />
                    </TableActions>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </StyledTable>
      <Pagination
        total={users.length}
        currentPage={currentPage}
        itemsPerPage={itemsPerPage}
        resultsRef={resultsRef}
        onPageChange={onPageChange}
      />
    </>
  )
}
