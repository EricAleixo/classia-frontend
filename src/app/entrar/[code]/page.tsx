import { ssr } from '@/lib/server';
import View from './view';

export default ssr(
  ({ code }, teacher) => (teacher ? [] : [`classrooms/invite/${encodeURIComponent(code)}`]),
  View,
);
