import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Form, Formik } from 'formik'
import { postPasswordReset } from '@/api/users'
import { toast } from '@/components/AppToaster'
import { Button } from '@/components/Button'
import { FormikField } from '@/components/FormikField'
import { useClickOutside } from '@/hooks/useClickOutside'
import { getErrorMessage } from '@/helpers/errors'
import { forgotPasswordSchema } from '@/validation/userSchemas'
import { XIcon } from '@/assets/svg'
import {
  DialogBody,
  DialogCloseButton,
  DialogHeader,
} from '@/styles/dialog.styles'
import { ButtonWrapper } from '@/styles/form.styles'
import { StyledForgotPassword } from './ForgotPassword.style'

type Props = { ref: React.RefObject<HTMLDialogElement | null> }

export function ForgotPassword({ ref }: Props) {
  const { t, i18n } = useTranslation()
  const titleId = useId()

  const handleClose = () => {
    ref.current?.close()
  }

  useClickOutside(ref, handleClose)

  const handleSubmit = async (
    values: { email: string },
    actions: { resetForm: () => void },
  ) => {
    try {
      await postPasswordReset(values.email)

      toast.success(i18n.t('auth.resetSent'), {
        id: 'passwordReset',
      })

      handleClose()
      actions.resetForm()
    } catch (error) {
      toast.error(getErrorMessage(error, i18n.t('auth.resetError')), {
        id: 'passwordReset',
      })
    }
  }

  return (
    <StyledForgotPassword
      ref={ref}
      aria-labelledby={titleId}
      onCancel={handleClose}>
      <Formik
        initialValues={{ email: '' }}
        validationSchema={forgotPasswordSchema}
        onSubmit={handleSubmit}>
        {({ isSubmitting }) => (
          <>
            <DialogHeader>
              <h2 id={titleId}>{t('auth.forgotPasswordTitle')}</h2>
              <DialogCloseButton
                type="button"
                aria-label={t('common.actions.close')}
                title={t('common.actions.close')}
                icon={<XIcon aria-hidden="true" />}
                disabled={isSubmitting}
                onClick={handleClose}
              />
            </DialogHeader>
            <DialogBody>
              <p>{t('auth.resetHelp')}</p>
              <Form noValidate>
                <FormikField
                  name="email"
                  label={t('common.fields.email')}
                  placeholder={t('common.fields.email')}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                />
                <ButtonWrapper>
                  <Button type="submit" loading={isSubmitting}>
                    {t('auth.sendEmail')}
                  </Button>
                </ButtonWrapper>
              </Form>
            </DialogBody>
          </>
        )}
      </Formik>
    </StyledForgotPassword>
  )
}
