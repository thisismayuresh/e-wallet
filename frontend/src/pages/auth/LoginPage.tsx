import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/pages/auth/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage } from '@/lib/errors';

const DEMO_EMAIL = 'demo@e-wallet.dev';
const DEMO_PASSWORD = 'Password123!';

export function LoginPage() {
  useDocumentTitle('Sign in');
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitCredentials(
    credentialsEmail: string,
    credentialsPassword: string,
  ): Promise<void> {
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await login({
        email: credentialsEmail,
        password: credentialsPassword,
      });
      toast.success('Welcome back to e-wallet.');
      navigate('/', { replace: true });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!email.trim() || !password) {
      setErrorMessage('Enter your email and password to continue.');
      return;
    }

    await submitCredentials(email, password);
  }

  async function handleDemoLogin(): Promise<void> {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    await submitCredentials(DEMO_EMAIL, DEMO_PASSWORD);
  }

  return (
    <AuthLayout>
      <div className="auth-main__switch">
        <span>New to e-wallet?</span>
        <Link to="/register">Create an account</Link>
      </div>

      <div className="auth-form">
        <div className="auth-form__heading">
          <h2>Sign in</h2>
          <p>Access your e-wallet wallet and recent activity.</p>
        </div>

        <button
          type="button"
          className="demo-account"
          onClick={handleDemoLogin}
          disabled={isSubmitting}
        >
          <span>
            <strong>Explore the demo account</strong>
            <small>{DEMO_EMAIL} · {DEMO_PASSWORD}</small>
          </span>
          <ArrowRight aria-hidden="true" />
        </button>

        <div className="auth-divider">
          <span>or sign in manually</span>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <Input
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            suffix={
              <button
                type="button"
                className="input-icon-button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={
                  showPassword ? 'Hide password' : 'Show password'
                }
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" size={18} />
                ) : (
                  <Eye aria-hidden="true" size={18} />
                )}
              </button>
            }
          />

          {errorMessage && (
            <p className="form-error" role="alert">
              {errorMessage}
            </p>
          )}

          <Button
            type="submit"
            size="large"
            isFullWidth
            isLoading={isSubmitting}
            rightIcon={<ArrowRight aria-hidden="true" size={18} />}
          >
            Sign in
          </Button>
        </form>

        <p className="auth-form__footnote">
          Your session is secured with a signed JWT and automatically
          expires after 24 hours.
        </p>
      </div>
    </AuthLayout>
  );
}
