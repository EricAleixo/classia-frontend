import { ssr } from '@/lib/server';
import View from './view';

export default ssr(({ id }) => [`activities/${id}`], View);
