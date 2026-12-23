/** Owner-run live check of every adapter from this computer. Sends no mail and uses no key. */
const { create } = require('./gas.cjs'); const e = create();
e.run('setup()'); e.run('diagnose()'); console.log(e.alerts[e.alerts.length - 1].replace(' | ', '\n'));
