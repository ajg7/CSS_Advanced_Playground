export const labs = [
  { num: '01', slug: '01-type-themes', title: 'Type Themes', topic: 'Custom properties and cascade layers', status: 'open' },
  { num: '02', slug: '02-stat-wheel', title: 'Stat Wheel', topic: 'CSS functions and math', status: 'soon' },
  { num: '03', slug: '03-party-picker', title: 'Party Picker', topic: 'Advanced selectors', status: 'soon' },
  { num: '04', slug: '04-one-div-art', title: 'One-Div Art', topic: 'Drawing with CSS', status: 'soon' },
  { num: '05', slug: '05-evolution-card', title: 'Evolution Card', topic: 'Transitions', status: 'soon' },
  { num: '06', slug: '06-sprite-walk', title: 'Sprite Walk', topic: 'Keyframes', status: 'soon' },
  { num: '07', slug: '07-pokedex-entry', title: 'Pokédex Entry', topic: 'Modern CSS for real projects', status: 'soon' },
  { num: '08', slug: '08-capstone', title: 'Capstone', topic: 'A full animated scene', status: 'soon' },
];

export const findLab = (num) => labs.find((l) => l.num === String(num ?? '').padStart(2, '0'));
