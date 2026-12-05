import { Link } from 'react-router-dom';
import StateMessage from '../components/ui/StateMessage';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <StateMessage tone="error" title="Page not found" text="This address doesn’t lead anywhere. It may have been mistyped, or the page may have been removed.">
      <Link to="/" className="btn btn--primary btn--inline">
        Back to workspaces
      </Link>
    </StateMessage>
  );
}