import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Form, Formik } from 'formik'
import { useUpdateUserProfileMutation } from '@/store/api/usersApi'
import { toast } from '@/components/AppToaster'
import { Button } from '@/components/Button'
import { FormikField } from '@/components/FormikField'
import { useClickOutside } from '@/hooks/useClickOutside'
import { getErrorMessage } from '@/helpers/errors'
import { accountPasswordSchema } from '@/validation/userSchemas'
import { passwordChangeInitialValues } from '@/constants/defaultValues'
import { XIcon } from '@/assets/svg'
import {
  DialogBody,
  DialogCloseButton,
  DialogHeader,
} from '@/styles/dialog.styles'
import { ButtonWrapper } from '@/styles/form.styles'
import { StyledPasswordDialog } from './PasswordDialog.style'

type Props = {
  email: string
  ref: React.RefObject<HTMLDialogElement | null>
}

export function PasswordDialog({ email, ref }: Props) {
  const { t, i18n } = useTranslation()
  const titleId = useId()
  const [showPassword, setShowPassword] = useState(false)
  const [updateUserProfile, passwordUpdate] = useUpdateUserProfileMutation()

  const handleClose = () => {
    ref.current?.close()
  }

  useClickOutside(ref, handleClose)

  const handleSubmit = async (
    values: typeof passwordChangeInitialValues,
    actions: { resetForm: () => void },
  ) => {
    if (values.currentPassword === values.newPassword) {
      toast.error(t('auth.passwordDifferent'), {
        id: 'password-change-fail',
      })

      return
    }

    try {
      await updateUserProfile({
        password: values.newPassword,
        currentPassword: values.currentPassword,
      }).unwrap()
      handleClose()
      actions.resetForm()
      toast.success(i18n.t('auth.passwordChanged'))
    } catch (error) {
      toast.error(getErrorMessage(error, i18n.t('auth.passwordChangeError')), {
        id: 'password-change-fail',
      })
    }
  }

  return (
    <StyledPasswordDialog
      ref={ref}
      onCancel={handleClose}
      aria-labelledby={titleId}>
      <DialogHeader>
        <h2 id={titleId}>{t('auth.changePassword')}</h2>
        <DialogCloseButton
          type="button"
          aria-label={t('common.actions.close')}
          title={t('common.actions.close')}
          icon={<XIcon aria-hidden="true" />}
          disabled={passwordUpdate.isLoading}
          onClick={handleClose}
        />
      </DialogHeader>
      <DialogBody>
        <Formik
          initialValues={passwordChangeInitialValues}
          validationSchema={accountPasswordSchema}
          onSubmit={handleSubmit}>
          {({ isSubmitting }) => (
            <Form noValidate>
              <input
                type="hidden"
                name="email"
                value={email}
                autoComplete="username"
              />
              <FormikField
                name="currentPassword"
                label={t('auth.currentPassword')}
                placeholder={t('auth.currentPassword')}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                showPassword={showPassword}
                setShowPassword={setShowPassword}
              />
              <FormikField
                name="newPassword"
                label={t('auth.newPassword')}
                placeholder={t('auth.newPassword')}
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                showPassword={showPassword}
                setShowPassword={setShowPassword}
              />
              <FormikField
                name="newPasswordConfirmation"
                label={t('auth.confirmNewPassword')}
                placeholder={t('auth.confirmNewPassword')}
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                showPassword={showPassword}
                setShowPassword={setShowPassword}
              />
              <ButtonWrapper>
                <Button type="submit" loading={isSubmitting}>
                  {t('common.actions.submit')}
                </Button>
              </ButtonWrapper>
            </Form>
          )}
        </Formik>
      </DialogBody>
    </StyledPasswordDialog>
  )
}
