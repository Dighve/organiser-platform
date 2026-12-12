import { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { Mail, CheckCircle, X, KeyRound } from 'lucide-react'
import { useGoogleLogin } from '@react-oauth/google'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { authAPI } from '../lib/api'
import { useAuthStore } from '../store/authStore'
import { useFeatureFlags } from '../contexts/FeatureFlagContext'
import {
  trackAuthMethodSelected,
  trackGoogleAuthCompleted,
  trackMagicLinkRequested,
  trackLoginCompleted,
  identifyUser,
} from '../lib/analytics'

export default function LoginModal({ isOpen, onClose, onSuccess }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { setPendingEmail, returnUrl, login, isAuthenticated, clearReturnUrl, inviteToken, clearInviteToken } = useAuthStore()
  const { register, handleSubmit, formState: { errors }, watch, reset } = useForm()
  const { isPasscodeAuthEnabled } = useFeatureFlags()

  const [isLoading, setIsLoading] = useState(false)
  const [isGooglePopupOpen, setIsGooglePopupOpen] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [showEmailAuth, setShowEmailAuth] = useState(false) // Renamed from showMagicLink for clarity
  const googleSignInInProgress = useRef(false)

  // Passcode flow state
  const [passcodeStep, setPasscodeStep] = useState('email') // 'email' | 'code'
  const [passcodeEmail, setPasscodeEmail] = useState('')
  const [passcodeDigits, setPasscodeDigits] = useState(['', '', '', '', '', ''])
  const passcodeInputRefs = useRef([])

  const email = watch('email')

  // Auto-close modal when user logs in (handles both Google OAuth and magic link)
  useEffect(() => {
    if (isAuthenticated && isOpen) {
      // Skip if Google OAuth is in progress (it handles its own toast and close)
      if (googleSignInInProgress.current) {
        googleSignInInProgress.current = false
        return
      }
      // User logged in from another tab via magic link - just close modal
      // (VerifyMagicLinkPage already showed success message)
      setEmailSent(false)
      setShowEmailAuth(false)
      setPasscodeStep('email')
      setPasscodeEmail('')
      setPasscodeDigits(['', '', '', '', '', ''])
      reset()
      onClose()
      if (onSuccess) {
        onSuccess()
      }
    }
  }, [isAuthenticated, isOpen, onClose, onSuccess, reset])

  // Google OAuth login with custom button - using access token
  const googleLogin = useGoogleLogin({
    // Force Google to always show the account picker so users are never silently logged
    // in with a previously cached Google account (critical on Safari iOS shared devices)
    prompt: 'select_account',
    onSuccess: async (tokenResponse) => {
      setIsGooglePopupOpen(false)
      setIsLoading(true)
      try {
        // Send access token to backend (backend will verify and get user info from Google)
        const response = await authAPI.authenticateWithGoogle({
          idToken: tokenResponse.access_token, // Send access token
          redirectUrl: returnUrl,
          inviteToken: inviteToken || undefined,
        })
        
        const { token, refreshToken, userId, email, role, isOrganiser, isNewUser, inviteRedeemed } = response.data
        
        // Set flag BEFORE login() to prevent useEffect from showing duplicate toast
        googleSignInInProgress.current = true
        
        // Clear ALL React Query cache before logging in so no stale data from a previous
        // user's session bleeds into this new session (critical for shared devices / Safari)
        queryClient.clear()
        login({ id: userId, userId, email, role, isOrganiser }, token, refreshToken)
        identifyUser(userId, email, role)
        trackGoogleAuthCompleted()
        trackLoginCompleted('google', !!isNewUser)
        
        // Clear invite token after use
        clearInviteToken()
        
        toast.success('🎉 Signed in with Google!')
        
        // If invite was redeemed, go to onboarding
        if (inviteRedeemed) {
          clearReturnUrl()
          handleClose()
          navigate('/')
          if (onSuccess) onSuccess()
          return
        }
        
        // Navigate to returnUrl if it exists (for auto-join flow)
        if (returnUrl) {
          // Extract pathname from absolute URL if needed (e.g., https://www.joinzo.co.uk/events/6 -> /events/6)
          let pathToNavigate = returnUrl
          try {
            const url = new URL(returnUrl, window.location.origin)
            pathToNavigate = url.pathname + url.search + url.hash
          } catch {
            // If it's already a relative path, use it as-is
            pathToNavigate = returnUrl
          }
          
          clearReturnUrl() // Clear before navigation
          handleClose()
          navigate(pathToNavigate)
        } else {
          handleClose()
        }
        
        if (onSuccess) {
          onSuccess()
        }
      } catch (error) {
        console.error('Google OAuth error:', error)
        toast.error(error.response?.data?.message || 'Google sign-in failed. Please try again.')
      } finally {
        setIsLoading(false)
      }
    },
    onError: () => {
      setIsGooglePopupOpen(false)
      toast.error('Google sign-in was cancelled or failed')
    },
  })

  // Handle passcode email request
  const onPasscodeEmailSubmit = async (data) => {
    setIsLoading(true)
    try {
      await authAPI.requestPasscode({
        email: data.email,
        displayName: data.displayName,
        redirectUrl: returnUrl,
        inviteToken: inviteToken || undefined,
      })
      setPasscodeEmail(data.email)
      setPasscodeStep('code')
      setPasscodeDigits(['', '', '', '', '', ''])
      toast.success('Passcode sent! Check your email.')
      setTimeout(() => passcodeInputRefs.current[0]?.focus(), 100)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send passcode. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Handle individual passcode digit input
  const handlePasscodeDigitChange = (index, value) => {
    const digit = value.replace(/\D/g, '').slice(-1)
    const next = [...passcodeDigits]
    next[index] = digit
    setPasscodeDigits(next)
    if (digit && index < 5) {
      passcodeInputRefs.current[index + 1]?.focus()
    }
    // Auto-submit when all 6 digits filled
    if (digit && index === 5) {
      const fullCode = [...next].join('')
      if (fullCode.length === 6) handlePasscodeVerify([...next].join(''))
    }
  }

  const handlePasscodeKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !passcodeDigits[index] && index > 0) {
      passcodeInputRefs.current[index - 1]?.focus()
    }
  }

  const handlePasscodePaste = (e) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (pasted.length === 6) {
      setPasscodeDigits(pasted.split(''))
      handlePasscodeVerify(pasted)
    }
  }

  // Verify passcode and log in
  const handlePasscodeVerify = async (code) => {
    if (code.length !== 6) return
    setIsLoading(true)
    try {
      const response = await authAPI.verifyPasscode(passcodeEmail, code, inviteToken)
      const { token: jwtToken, userId, email: userEmail, role, hasOrganiserRole, isNewUser, inviteRedeemed } = response.data

      googleSignInInProgress.current = true
      queryClient.clear()
      login({ id: userId, userId, email: userEmail, role, hasOrganiserRole }, jwtToken)
      identifyUser(userId, userEmail, role)
      trackLoginCompleted('passcode', !!isNewUser)
      clearInviteToken()

      toast.success('🎉 Signed in successfully!')

      if (inviteRedeemed) {
        clearReturnUrl()
        handleClose()
        navigate('/')
        if (onSuccess) onSuccess()
        return
      }

      if (returnUrl) {
        let pathToNavigate = returnUrl
        try {
          const url = new URL(returnUrl, window.location.origin)
          pathToNavigate = url.pathname + url.search + url.hash
        } catch {
          pathToNavigate = returnUrl
        }
        clearReturnUrl()
        handleClose()
        navigate(pathToNavigate)
      } else {
        handleClose()
      }

      if (onSuccess) onSuccess()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid or expired passcode. Please try again.')
      setPasscodeDigits(['', '', '', '', '', ''])
      setTimeout(() => passcodeInputRefs.current[0]?.focus(), 50)
    } finally {
      setIsLoading(false)
    }
  }

  // Handle magic link request
  const onSubmit = async (data) => {
    setIsLoading(true)
    try {
      await authAPI.requestMagicLink({
        email: data.email,
        displayName: data.displayName,
        redirectUrl: returnUrl, // Include redirect URL for cross-browser support
        inviteToken: inviteToken || undefined,
      })
      
      const emailDomain = data.email.split('@')[1] || 'unknown'
      trackMagicLinkRequested(emailDomain)
      
      setPendingEmail(data.email)
      setEmailSent(true)
      toast.success('Magic link sent! Check your email.')
      
      // Don't call onSuccess here - keep modal open to show "Check your email" message
      // User will close it manually after seeing the instructions
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send magic link. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Handle modal close
  const handleClose = () => {
    setEmailSent(false)
    setShowEmailAuth(false)
    setPasscodeStep('email')
    setPasscodeEmail('')
    setPasscodeDigits(['', '', '', '', '', ''])
    setIsGooglePopupOpen(false) // Reset Google popup state
    setIsLoading(false) // Reset loading state
    reset()
    onClose()
  }

  // Don't render if not open
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
        onClick={handleClose}
      />
      
      {/* Modal */}
      <div className="flex min-h-full items-end sm:items-center justify-center p-3 sm:p-4">
        <div className="relative bg-white sm:bg-white rounded-t-3xl rounded-b-none sm:rounded-3xl shadow-lg sm:shadow-2xl w-full max-w-xl sm:max-w-md sm:px-8 sm:py-8 px-5 py-6 pb-8 sm:pb-8 animate-slide-up sm:animate-scale-in">
          {/* Close button */}
          <button
            onClick={handleClose}
            className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="h-5 w-5" />
          </button>

          {emailSent ? (
            // Success state
            <div className="text-center">
              <div className="flex justify-center">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-green-400 to-green-600 rounded-full blur-xl opacity-50 animate-pulse" />
                  <CheckCircle className="h-16 w-16 text-green-500 relative" />
                </div>
              </div>
              <h2 className="mt-6 text-3xl font-extrabold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Check your email
              </h2>
              <p className="mt-4 text-gray-700">
                We've sent a magic link to
              </p>
              <p className="mt-2 font-bold text-purple-600 text-lg">
                {email}
              </p>
              <div className="mt-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl border border-purple-100">
                <p className="text-sm text-gray-600">
                  ✨ Click the link in the email to sign in
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  The link will expire in 15 minutes
                </p>
              </div>

              <div className="mt-6 space-y-3">
                <button
                  onClick={() => setEmailSent(false)}
                  className="w-full py-3 px-6 bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 font-semibold rounded-xl hover:shadow-lg transition-all duration-200"
                >
                  Didn't receive it? Try again
                </button>
                <button
                  onClick={handleClose}
                  className="w-full py-3 px-6 text-gray-600 font-semibold rounded-xl hover:bg-gray-100 transition-all duration-200"
                >
                  Close
                </button>
              </div>
              </div>
          ) : (
              // Login form
            <div>
              {/* mobile drag handle */}
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-gray-300 sm:hidden" />

              <h2 className="text-center text-xl sm:text-3xl font-extrabold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                {returnUrl?.startsWith('/groups/create') ? 'Sign in to create your group' : 'Sign in to join'}
              </h2>
              <p className="mt-2 text-center text-xs sm:text-sm text-gray-600 px-2">
                {showEmailAuth ? '🔐 No password needed! We\'ll send you a secure magic link.' : '⚡ Quick and secure sign-in'}
              </p>

              {!showEmailAuth ? (
                // Google OAuth primary option
                <div className="mt-5 sm:mt-6 space-y-3 sm:space-y-4">
                  <button
                    type="button"
                    onClick={() => { trackAuthMethodSelected('google'); setIsGooglePopupOpen(true); googleLogin() }}
                    disabled={isLoading || isGooglePopupOpen}
                    className="w-full py-2.5 sm:py-3 px-5 sm:px-6 bg-white border border-gray-200 shadow-sm text-gray-700 text-sm sm:text-base font-semibold rounded-xl hover:bg-gray-50 hover:border-purple-300 transition-all duration-200 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading || isGooglePopupOpen ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-purple-600" />
                    ) : (
                      <svg className="h-5 w-5" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                      </svg>
                    )}
                    <span>{isGooglePopupOpen ? 'Opening Google...' : isLoading ? 'Signing in...' : 'Continue with Google'}</span>
                  </button>

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-300" />
                    </div>
                    <div className="relative flex justify-center text-sm">
                      <span className="px-4 bg-white text-gray-500 font-medium">or</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => { trackAuthMethodSelected(isPasscodeAuthEnabled() ? 'passcode' : 'magic_link'); setShowEmailAuth(true) }}
                    className="w-full py-2.5 sm:py-3 px-5 sm:px-6 bg-white border border-gray-200 shadow-sm text-gray-700 text-sm sm:text-base font-semibold rounded-xl hover:bg-gray-50 hover:border-purple-300 transition-all duration-200 flex items-center justify-center gap-3"
                  >
                    {isPasscodeAuthEnabled() ? (
                      <KeyRound className="h-5 w-5 text-purple-600" />
                    ) : (
                      <Mail className="h-5 w-5 text-purple-600" />
                    )}
                    <span>Continue with Email</span>
                  </button>

                  <div className="mt-3 sm:mt-4 text-center text-[11px] sm:text-xs text-gray-500 pt-4 border-t border-gray-200">
                    <p>
                      ✨ <strong>Instant sign-in</strong> with Google or secure {isPasscodeAuthEnabled() ? 'passcode' : 'magic link'}
                    </p>
                  </div>
                </div>
              ) : isPasscodeAuthEnabled() ? (
                // Passcode flow
                <div>
                  {passcodeStep === 'email' ? (
                    <form className="mt-5 sm:mt-6 space-y-4" onSubmit={handleSubmit(onPasscodeEmailSubmit)}>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Email Address *
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <Mail className="h-5 w-5 text-gray-400" />
                          </div>
                          <input
                            {...register('email', {
                              required: 'Email is required',
                              pattern: {
                                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                                message: 'Invalid email address',
                              },
                            })}
                            type="email"
                            className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                            placeholder="you@example.com"
                          />
                        </div>
                        {errors.email && (
                          <p className="mt-2 text-sm text-red-600 flex items-center gap-1">
                            <span>⚠️</span> {errors.email.message}
                          </p>
                        )}
                      </div>
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full py-3 px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl hover:shadow-xl transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
                      >
                        {isLoading ? (
                          <><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" /><span>Sending...</span></>
                        ) : (
                          <><KeyRound className="h-5 w-5" /><span>Send Passcode</span></>
                        )}
                      </button>
                    </form>
                  ) : (
                    // Code entry step
                    <div className="mt-5 sm:mt-6 space-y-5">
                      <div className="text-center">
                        <p className="text-sm text-gray-600">We sent a 6-digit code to</p>
                        <p className="font-bold text-purple-600 text-sm mt-1 truncate">{passcodeEmail}</p>
                      </div>
                      <div className="flex justify-center gap-2" onPaste={handlePasscodePaste}>
                        {passcodeDigits.map((digit, i) => (
                          <input
                            key={i}
                            ref={(el) => (passcodeInputRefs.current[i] = el)}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => handlePasscodeDigitChange(i, e.target.value)}
                            onKeyDown={(e) => handlePasscodeKeyDown(i, e)}
                            disabled={isLoading}
                            className="w-10 h-12 sm:w-12 sm:h-14 text-center text-xl font-bold border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all disabled:opacity-50"
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={isLoading || passcodeDigits.join('').length !== 6}
                        onClick={() => handlePasscodeVerify(passcodeDigits.join(''))}
                        className="w-full py-3 px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl hover:shadow-xl transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
                      >
                        {isLoading ? (
                          <><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" /><span>Verifying...</span></>
                        ) : (
                          <><CheckCircle className="h-5 w-5" /><span>Verify Code</span></>
                        )}
                      </button>
                      <div className="text-center space-y-2">
                        <button
                          type="button"
                          onClick={() => { setPasscodeStep('email'); setPasscodeDigits(['', '', '', '', '', '']) }}
                          className="text-sm text-gray-500 hover:text-gray-700 font-medium block w-full"
                        >
                          Didn't receive it? Try again
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="mt-4 text-center">
                    <button
                      type="button"
                      onClick={() => { setShowEmailAuth(false); setPasscodeStep('email') }}
                      className="text-sm text-purple-600 hover:text-purple-700 font-medium"
                    >
                      ← Back to Google sign-in
                    </button>
                  </div>
                </div>
              ) : (
                // Magic link fallback
                <div>
                <form className="mt-5 sm:mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)}>
                <div>
                  <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                    Email Address *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Mail className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      {...register('email', {
                        required: 'Email is required',
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: 'Invalid email address'
                        }
                      })}
                      type="email"
                      className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                      placeholder="you@example.com"
                    />
                  </div>
                  {errors.email && (
                    <p className="mt-2 text-sm text-red-600 flex items-center gap-1">
                      <span>⚠️</span> {errors.email.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl hover:shadow-xl transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Mail className="h-5 w-5" />
                      <span>Send Magic Link</span>
                    </>
                  )}
                </button>
                </form>

                <div className="mt-4 text-center">
                  <button
                    type="button"
                    onClick={() => setShowEmailAuth(false)}
                    className="text-sm text-purple-600 hover:text-purple-700 font-medium"
                  >
                    ← Back to Google sign-in
                  </button>
                </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
