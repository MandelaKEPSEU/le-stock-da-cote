export const normalize = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
const aliases = {
  metaux: 'metal',
  metals: 'metal',
  alu: 'aluminium',
  tubes: 'tube',
  panneaux: 'panneau',
  aciers: 'acier',
  chenes: 'chene',
};
const categories = ['bois', 'metal', 'autres'];
const materials = [
  'acier',
  'inox',
  'aluminium',
  'cuivre',
  'fer',
  'laiton',
  'zinc',
  'bronze',
  'fonte',
  'chene',
  'hetre',
  'pin',
  'sapin',
  'noyer',
  'frene',
  'contreplaque',
  'mdf',
  'osb',
  'pvc',
];
const tokens = (value) =>
  normalize(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((word) => aliases[word] || word);
export function matchesPreferences(row, interests = []) {
  return (
    !interests?.length ||
    interests.some((interest) => normalize(interest) === normalize(row.categories?.name))
  );
}
export function matchesSearch(row, query) {
  const category = normalize(row.categories?.name);
  const material = tokens(row.material);
  const text = tokens(
    [row.title, row.material, row.description, row.city, row.postal_code].join(' ')
  );
  return tokens(query).every((word) => {
    if (categories.includes(word)) return category === word;
    if (materials.includes(word)) return material.includes(word);
    return text.some((token) => token.includes(word));
  });
}
