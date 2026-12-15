const { defineCapacitorConfig } = require('@quasar/app-vite/capacitor')

module.exports = defineCapacitorConfig({
  appId: 'hr.martamartinic.gymmetrics',
  appName: 'GymMetrics',

  plugins: {
    SystemBars: {
      insetsHandling: 'css', //css kako bi capacitor 8 System Bars mogao proslijediti vrijednosti sigurnosnih zona kroz CSS varijable --safe-area-inset-*, koje Quasar koristi za prilagodbu svojih komponenti
    }, //systembars zagrada
  }, //plugins zagrada

})
