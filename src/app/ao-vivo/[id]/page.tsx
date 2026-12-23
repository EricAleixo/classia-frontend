import { ssr } from '@/lib/server';
import View from './view';

export default ssr(({ id }, teacher) => [`live/${id}`, ...(teacher ? ['recordings'] : [])], View);
