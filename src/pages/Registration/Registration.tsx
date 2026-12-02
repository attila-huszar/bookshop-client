import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useOutletContext } from 'react-router'
import { Form, Formik, type FormikProps } from 'formik'
import { getUserCountry } from '@/api/users'
import { ROUTE } from '@/routes/route'
import { useRegisterMutation } from '@/store/api/usersApi'
import { toast } from '@/components/AppToaster'
import { AuthFormActions } from '@/components/AuthorizationMenu/AuthorizationMenu.style'
import type { AuthSubmission } from '@/components/AuthorizationMenu/AuthorizationMenu.types'
import { Button, IconButton } from '@/components/Button'
import { CountrySelect } from '@/components/CountrySelect'
import { FormikField } from '@/components/FormikField'
import { useComponentLifetime } from '@/hooks/useComponentLifetime'
import { getErrorMessage } from '@/helpers/errors'
import { registrationSchema } from '@/validation/userSchemas'
import { registrationInitialValues } from '@/constants/defaultValues'
import { RegisterRequest } from '@/types'
import { BackIcon } from '@/assets/svg'

type RegistrationValues = RegisterRequest & { passwordConfirmation: string }

export function Registration() {
  const { t, i18n } = useTranslation()

  const [register] = useRegisterMutation()
  const { submission, submitDisabled, hasActiveSubmission, runSubmission } =
    useOutletContext<AuthSubmission>()
  const formikRef = useRef<FormikProps<RegistrationValues>>(null)
  const lifetimeRef = useComponentLifetime()
  const [showPassword, setShowPassword] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const lifetime = lifetimeRef.current

    void getUserCountry().then(({ country }) => {
      const form = formikRef.current

      if (
        lifetime?.active &&
        form &&
        !form.touched.country &&
        !hasActiveSubmission() &&
        !form.isSubmitting
      ) {
        void form.setFieldValue('country', country, false)
      }
    })
  }, [hasActiveSubmission, lifetimeRef])

  const handleSubmit = async (values: RegistrationValues) => {
    const lifetime = lifetimeRef.current

    if (!lifetime?.active) {
      return
    }

    await runSubmission('register', async () => {
      try {
        const { email } = await register(values).unwrap()

        if (!lifetime.active) {
          return
        }

        toast.success(i18n.t('auth.registered', { email }))
        void navigate(ROUTE.HOME, { replace: true })
      } catch (error) {
        if (lifetime.active) {
          toast.error(getErrorMessage(error, i18n.t('auth.registerError')))
        }
      }
    })
  }

  return (
    <Formik<RegistrationValues>
      innerRef={formikRef}
      initialValues={registrationInitialValues}
      validationSchema={registrationSchema}
      validateOnBlur={false}
      onSubmit={handleSubmit}>
      {({ isSubmitting: isFormSubmitting }) => {
        const isSubmitting = isFormSubmitting || submission !== null

        return (
          <Form noValidate>
            <FormikField
              id="register-first-name"
              name="firstName"
              label={t('common.fields.firstName')}
              placeholder={t('common.fields.firstName')}
              autoComplete="given-name"
              disabled={isSubmitting}
              autoFocus
            />
            <FormikField
              id="register-last-name"
              name="lastName"
              label={t('common.fields.lastName')}
              placeholder={t('common.fields.lastName')}
              autoComplete="family-name"
              disabled={isSubmitting}
            />
            <FormikField
              id="register-email"
              name="email"
              label={t('common.fields.email')}
              placeholder={t('common.fields.email')}
              type="email"
              inputMode="email"
              autoComplete="email"
              disabled={isSubmitting}
            />
            <FormikField
              id="register-password"
              name="password"
              label={t('common.fields.password')}
              placeholder={t('common.fields.password')}
              type={showPassword ? 'text' : 'password'}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
              autoComplete="new-password"
              disabled={isSubmitting}
            />
            <FormikField
              id="register-password-confirmation"
              name="passwordConfirmation"
              label={t('auth.confirmPassword')}
              placeholder={t('auth.confirmPassword')}
              type={showPassword ? 'text' : 'password'}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
              autoComplete="new-password"
              disabled={isSubmitting}
            />
            <CountrySelect readOnly={isSubmitting} />
            <FormikField
              id="register-avatar"
              name="avatar"
              type="file"
              label={t('auth.uploadAvatar')}
              disabled={isSubmitting}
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
                disabled={submitDisabled || isFormSubmitting}
                loading={isFormSubmitting || submission === 'register'}>
                {t('auth.register')}
              </Button>
              <div style={{ width: '2.5rem', flexShrink: 0 }} />
            </AuthFormActions>
          </Form>
        )
      }}
    </Formik>
  )
}
