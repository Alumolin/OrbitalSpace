const files = import.meta.glob(['./*.js', '!./index.js', '!./catalog.js'], { eager: true, import: 'default' });
const order = ['solar','earth','jupiter','saturn','uranus','neptune','trappist','alpha','kepler','black','pulsar'];
const entries = Object.assign({}, ...Object.values(files));
export const systems = Object.fromEntries([
  ...order.filter(key => entries[key]),
  ...Object.keys(entries).filter(key => !order.includes(key)),
].map(key => [key,entries[key]]));
