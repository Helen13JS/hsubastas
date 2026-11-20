import technology from '../../assets/illustrations/technology.svg';
import construction from '../../assets/illustrations/construction.svg';
import services from '../../assets/illustrations/services.svg';
import supplies from '../../assets/illustrations/supplies.svg';

export { normalizeImageUrl } from './imageUrl.js';
export function fallbackImage(category) {
  return ({ 'Tecnología': technology, 'Construcción': construction, 'Servicios': services, 'Insumos': supplies })[category] || supplies;
}
