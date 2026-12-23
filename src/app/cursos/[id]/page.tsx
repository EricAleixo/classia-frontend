import { ssr } from '@/lib/server';
import View from './view';

export default ssr(
  ({ id }, teacher) => [`courses/${id}`, 'activities', ...(teacher ? ['classrooms'] : [])],
  View,
);
