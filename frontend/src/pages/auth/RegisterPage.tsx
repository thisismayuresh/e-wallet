import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { AuthLayout } from '@/pages/auth/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useExchangeRates } from '@/hooks/useExchangeRates';
import { getErrorMessage } from '@/lib/errors';

export function RegisterPage() {
  useDocumentTitle('Create account');
  const navigate = useNavigate();
  const { register } = useAuth();
  const { data: exchangeRates } = useExchangeRates();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [defaultCurrency, setDefaultCurrency] = useState('USD');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currencyOptions =
    exchangeRates && exchangeRates.length > 0
      ? exchangeRates.map((rate) => ({
          value: rate.currencyCode,
          label: `${rate.currencyCode} — ${rate.name}`,
        }))
      : [{ value: 'USD', label: 'USD — US Dollar' }];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');

    if (!firstName.trim()) {
      setErrorMessage('Enter your first name.');
      return;
    }

    if (!email.trim()) {
      setErrorMessage('Enter your email address.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    setIsSubmitting(true);

    try {
      await register({
        firstName: firstName.trim(),
        lastName: lastName.trim() || undefined,
        email: email.trim(),
        password,
        defaultCurrency,
      });
      toast.success('Your wallet is ready.');
      navigate('/', { replace: true });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth-main__switch">
        <span>Already have an account?</span>
        <Link to="/login">Sign in</Link>
      </div>

      <div className="auth-form auth-form--register">
        <div className="auth-form__heading">
          <h2>Create account</h2>
          <p>Set up a wallet with the currency you use most.</p>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-grid">
            <Input
              label="First name"
              name="firstName"
              autoComplete="given-name"
              placeholder="Maya"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
            />
            <Input
              label="Last name"
              name="lastName"
              autoComplete="family-name"
              placeholder="Chen"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
            />
          </div>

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
            autoComplete="new-password"
            placeholder="At least 8 characters"
            hint="Include at least one letter and one number."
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

          <Select
            label="Wallet currency"
            value={defaultCurrency}
            options={currencyOptions}
            hint="This becomes your wallet's primary currency. You can still send and receive other currencies."
            onChange={(event) => setDefaultCurrency(event.target.value)}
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
            Create wallet
          </Button>
        </form>

        <p className="auth-form__footnote">
          A unique wallet and ledger are created atomically for every new
          account.
        </p>
      </div>
    </AuthLayout>
  );
}
