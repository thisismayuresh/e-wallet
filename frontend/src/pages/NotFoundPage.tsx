import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page not found');

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="404"
        title="This page moved on."
        description="The link may be outdated, or the page never existed."
      />
      <div className="not-found-card">
        <span className="not-found-card__icon">
          <Compass aria-hidden="true" />
        </span>
        <h2>Let us get you back to your money.</h2>
        <p>
          Your balances and transaction history are exactly where you left
          them.
        </p>
        <Link to="/" className="button button--primary button--large">
          <ArrowLeft aria-hidden="true" size={18} />
          <span>Back to overview</span>
        </Link>
      </div>
    </div>
  );
}
