import { Suspense, useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useNavigate } from 'react-router'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { ROUTE } from '@/routes/route'
import { googleLogin } from '@/store/thunks/auth'
import { toast } from '@/components/AppToaster'
import { GoogleSignIn } from '@/components/GoogleSignIn/GoogleSignIn'
import { useAppDispatch } from '@/hooks/redux'
import { useComponentLifetime } from '@/hooks/useComponentLifetime'
import { getErrorMessage } from '@/helpers/errors'
import { googleClientId } from '@/constants/envConfig'
import {
  FormChangeLinks,
  StyledAuthorizationMenu,
} from './AuthorizationMenu.style'
import type { AuthSubmission } from './AuthorizationMenu.types'

export function AuthorizationMenu() {
  const { t, i18n } = useTranslation()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [submission, setSubmission] =
    useState<AuthSubmission['submission']>(null)
  const submitDisabled = submission !== null
  const submissionLockRef = useRef(false)
  const lifetimeRef = useComponentLifetime()

  const hasActiveSubmission = useCallback(() => submissionLockRef.current, [])

  const runSubmission: AuthSubmission['runSubmission'] = async (
    source,
    submit,
  ) => {
    if (!lifetimeRef.current?.active || submissionLockRef.current) {
      return
    }

    submissionLockRef.current = true
    setSubmission(source)

    try {
      await submit()
    } finally {
      submissionLockRef.current = false

      if (lifetimeRef.current?.active) {
        setSubmission(null)
      }
    }
  }

  const handleGoogleSignIn = async (credential: string) => {
    const lifetime = lifetimeRef.current

    await runSubmission('google', async () => {
      try {
        const { firstName } = await dispatch(googleLogin(credential)).unwrap()

        if (lifetime?.active) {
          toast.success(i18n.t('auth.welcome', { name: firstName }))
          void navigate(ROUTE.HOME, { replace: true })
        }
      } catch (error) {
        if (lifetime?.active) {
          toast.error(getErrorMessage(error, i18n.t('auth.loginError')))
        }
      }
    })
  }

  const authSubmission: AuthSubmission = {
    submission,
    submitDisabled,
    hasActiveSubmission,
    runSubmission,
  }

  return (
    <StyledAuthorizationMenu>
      <FormChangeLinks>
        <NavLink to={`/${ROUTE.LOGIN}`}>{t('auth.login')}</NavLink>
        <NavLink to={`/${ROUTE.REGISTER}`}>{t('auth.register')}</NavLink>
      </FormChangeLinks>
      <Suspense fallback={null}>
        <Outlet context={authSubmission} />
      </Suspense>
      {googleClientId && (
        <GoogleOAuthProvider clientId={googleClientId}>
          <GoogleSignIn
            disabled={submitDisabled}
            onCredential={handleGoogleSignIn}
          />
        </GoogleOAuthProvider>
      )}
    </StyledAuthorizationMenu>
  )
}
