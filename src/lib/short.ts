import shortMap from '../data/short.json';

export const shortNum = (a: any): number | undefined => {
  const key = String(a.filePath ?? a.id).split('/').pop()!.replace(/\.md$/, '');
  return (shortMap as Record<string, number>)[key];
};
