import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-12">
      <EmptyState title="Page not found" action={<Link className="btn-primary" to="/">Go to dashboard</Link>}>
        That page does not exist.
      </EmptyState>
    </div>
  );
}
