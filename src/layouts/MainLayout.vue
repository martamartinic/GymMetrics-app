<template>
  <q-layout view="hHh Lpr lFf">

    <!-- HEADER KOMPONENTA -->
    <AppHeader />    

    <!-- SADRŽAJ EKRANA CHILDREN IZ ROUTES KOJI SE PRIKAZUJE IZMEĐU HEADERA I FOOTERA OVISNO O ODABIRU KLIJENTA (PR. DETALJI KLIJENTA, TERMINI ITD.)-->
    <q-page-container>
      <router-view />
    </q-page-container>

    <!-- FOOTER KOMPONENTA -->
    <AppBottomNavigation />
    
  </q-layout>
</template>

<script setup>

import AppHeader from '@/components/AppHeader.vue'
import AppBottomNavigation from '@/components/AppBottomNavigation.vue'

</script>
