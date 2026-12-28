export const DAILY = 'jour';

// « moyen:4 » → « rect/moyen » ; « anneau/expert:4 » → « anneau/expert ».
export const categoryOf = (levelKey) => {
  if (levelKey.startsWith(`${DAILY}:`)) return DAILY;
  const prefix = levelKey.split(':')[0];
  return prefix.includes('/') ? prefix : `rect/${prefix}`;
};
