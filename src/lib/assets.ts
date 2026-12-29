import heroMarketImg from '../assets/images/hero_flower_market_1798466680492.jpg';
import redRosesImg from '../assets/images/flower_red_roses_1798466679952.jpg';
import marigoldImg from '../assets/images/flower_marigold_garland_1798466680651.jpg';
import whiteLiliesImg from '../assets/images/flower_white_lilies_1798466680653.jpg';
import sunflowersImg from '../assets/images/flower_sunflowers_seasonal_1798466680656.jpg';
import sellerStudioImg from '../assets/images/flower_seller_studio_1798466680452.jpg';
import type { PhotoKey } from '../types';

export const PHOTO_ASSETS: Record<PhotoKey, string> = {
  market: heroMarketImg,
  roses: redRosesImg,
  marigolds: marigoldImg,
  lilies: whiteLiliesImg,
  sunflowers: sunflowersImg,
  studio: sellerStudioImg,
};
