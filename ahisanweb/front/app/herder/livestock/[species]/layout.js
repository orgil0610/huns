// Static export: one page file for each of the five animals.
import { CODES } from '@/lib/species';

export const dynamicParams = false;
export const generateStaticParams = () => CODES.map((species) => ({ species }));
export default function Layout({ children }) { return children; }
