import { ssr } from '@/lib/server';
import View from './view';

export default ssr(
  ({ id }, teacher) => [`lessons/${id}`, ...(teacher ? ['recordings'] : [])],
  View,
);
