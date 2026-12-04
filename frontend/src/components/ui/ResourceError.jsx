import { Link } from 'react-router-dom';
import StateMessage from './StateMessage';

export default function ResourceError({ error, resource, onRetry, backTo, backLabel }) {
  const resourceName = resource.charAt(0).toUpperCase() + resource.slice(1);
  const notFound = error?.status === 404;
  const title = notFound ? `${resourceName} not found` : `Couldn't load ${resource}`;
  const text =
    error?.message ||
    (notFound
      ? `This ${resource} may have been deleted or you may not have access.`
      : `There was a problem loading this ${resource}.`);

  return (
    <StateMessage tone="error" title={title} text={text}>
      {onRetry && (
        <button type="button" className="btn btn--primary btn--inline" onClick={onRetry}>
          Try again
        </button>
      )}
      {backTo && backLabel && (
        <Link to={backTo} className="btn btn--secondary btn--inline">
          {backLabel}
        </Link>
      )}
    </StateMessage>
  );
}
