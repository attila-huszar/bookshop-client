type Submission = 'login' | 'register' | 'google'

export type AuthSubmission = {
  submission: Submission | null
  submitDisabled: boolean
  hasActiveSubmission: () => boolean
  runSubmission: (
    source: Submission,
    submit: () => Promise<void>,
  ) => Promise<void>
}
