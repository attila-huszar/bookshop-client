import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useOutletContext } from 'react-router'
import { Form, Formik } from 'formik'
import { ROUTE } from '@/routes/route'
import { login } from '@/store/thunks/auth'
import { toast } from '@/components/AppToaster'
import { AuthFormActions } from '@/components/AuthorizationMenu/AuthorizationMenu.style'
import type { AuthSubmission } from '@/components/AuthorizationMenu/AuthorizationMenu.types'
import { Button, IconButton } from '@/components/Button'
import { ForgotPassword } from '@/components/ForgotPassword'
import { FormikField } from '@/components/FormikField'
import { useAppDispatch } from '@/hooks/redux'
import { useComponentLifetime } from '@/hooks/useComponentLifetime'
import { getErrorMessage } from '@/helpers/errors'
import { loginSchema } from '@/validation/userSchemas'
import { loginInitialValues } from '@/constants/defaultValues'
import type { LoginRequest } from '@/types'
import { BackIcon, QuestionIcon } from '@/assets/svg'

export function Login() {
  const { t, i18n } = useTranslation()

  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const { submission, submitDisabled, runSubmission } =
    useOutletContext<AuthSubmission>()
  const forgotPasswordDialog = useRef<HTMLDialogElement>(null)
  const lifetimeRef = useComponentLifetime()
  const isSubmitting = submission !== null

  const handleSubmit = async (values: LoginRequest) => {
    const lifetime = lifetimeRef.current

    if (!lifetime?.active) {
      return
    }

    await runSubmission('login', async () => {
      try {
        const { firstName } = await dispatch(login(values)).unwrap()

        if (!lifetime.active) {
          return
        }

        toast.success(i18n.t('auth.welcome', { name: firstName }))
        void navigate(ROUTE.HOME, { replace: true })
      } catch (error) {
        if (lifetime.active) {
          toast.error(getErrorMessage(error, i18n.t('auth.loginError')))
        }
      }
    })
  }

  const handleDialogOpen = () => {
    forgotPasswordDialog.current?.showModal()
  }

  return (
    <>
      <Formik<LoginRequest>
        initialValues={loginInitialValues}
        validationSchema={loginSchema}
        validateOnBlur={false}
        onSubmit={handleSubmit}>
        <Form noValidate>
          <FormikField
            id="login-email"
            name="email"
            label={t('common.fields.email')}
            placeholder={t('common.fields.email')}
            type="email"
            inputMode="email"
            autoComplete="username"
            disabled={isSubmitting}
            autoFocus
          />
          <FormikField
            id="login-password"
            name="password"
            label={t('common.fields.password')}
            placeholder={t('common.fields.password')}
            type={showPassword ? 'text' : 'password'}
            inputMode="text"
            autoComplete="current-password"
            disabled={isSubmitting}
            showPassword={showPassword}
            setShowPassword={setShowPassword}
          />
          <AuthFormActions>
            <IconButton
              icon={<BackIcon />}
              $size="lg"
              $color="var(--color-outline)"
              type="button"
              title={t('common.actions.back')}
              disabled={isSubmitting}
              onClick={() => void navigate(ROUTE.HOME)}
            />
            <Button
              type="submit"
              disabled={submitDisabled}
              loading={submission === 'login'}>
              {t('auth.login')}
            </Button>
            <IconButton
              icon={<QuestionIcon />}
              $size="lg"
              $color="var(--color-outline)"
              type="button"
              title={t('auth.forgotPassword')}
              disabled={isSubmitting}
              onClick={handleDialogOpen}
            />
          </AuthFormActions>
        </Form>
      </Formik>
      <ForgotPassword ref={forgotPasswordDialog} />
    </>
  )
}
