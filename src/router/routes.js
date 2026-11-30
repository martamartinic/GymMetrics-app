const routes = [

  //EKRANI BEZ MAIN LAYOUT (LOGIN, SIGNUP I INDEXPAGE):

  {
      path: '/', component: () => import('@/pages/IndexPage.vue'),
      //{ path: 'second', component: () => import('@/pages/SecondPage.vue') },
  },
  
  {
      //ruta za registraciju:
      path: '/signup', component: () => import('@/pages/SignupPage.vue'),
  },
  {
      //ruta za prijavu:
      path: '/login', component: () => import('@/pages/LoginPage.vue'),
  },

    //EKRANI NAKON PRIJAVE/SIGNUP 
    //SVI UNUTAR MAINLAYOUT-A 
  
  {
      path: '/dashboard', component: () => import('@/layouts/MainLayout.vue'),
      meta: { requiresAuth: true }, //radi zaštite rute
      children: [
        //ruta za dashboard
        { 
          path: '', component: () => import('@/pages/DashboardPage.vue'), 
              //  meta: { requiresAuth: true }
        },
    
         // OVE RUTE ĆE SE POPUNITI KADA SE NAPRAVE EKRANI

         {
          path: 'add-client',
          component: () => import('@/pages/AddClientPage.vue'),
          //meta: {requiresAuth: true}  //radi zaštite rute
        }, //zagrada path: 'add-client'

        {
         path: 'clients/:id',
         component: () => import('@/pages/ClientDetailsPage.vue'),
         //meta: {requiresAuth: true} //radi zaštite rute
        },

        //ekran za uređivanje osobnih podataka klijenta
        {
         path: 'clients/:id/edit',
         component: () => import('@/pages/EditClientPage.vue')
        },

        //ekran za dodavanje novog treninga
        {
         path: 'clients/:id/training/new',
         component: () => import('@/pages/AddTrainingPage.vue')
        },

        //ruta za unos mjerenja odabranog klijenta
        {
          path: 'clients/:id/measurement/new',
          component: () => import('@/pages/AddMeasurementPage.vue')
        },
        //ruta za unos testova odabranog klijenta
        {
          path: 'clients/:id/test/new',
          component: () => import('@/pages/AddTestsPage.vue')
        },
        //ruta za unos zdravstvenog stanja odabranog klijenta
        {
          path: 'clients/:id/health/new',
          component: () => import('@/pages/AddClientHealthPage.vue')
        },
        //ruta za unos k slike odabranog klijenta
        {
          path: 'clients/:id/bloodTest/new',
          component: () => import('@/pages/AddClientBloodTestPage.vue')
        },
        //ruta za unos prehrane odabranog klijenta
        {
          path: 'clients/:id/nutrition/new',
          component: () => import('@/pages/AddClientNutritionPage.vue')
        },

        //ruta za prikaz popisa vrsta treninga i pripadajućih vježbi
        {
          path: 'vrste-treninga', //'trainingTypes', 
          component: () => import('@/pages/TrainingTypesExercisesPage.vue'),
        },
        //ruta za unos nove vrste treninga - podekran popisa vrsta treninga i pripadajućih vježbi
        {
          path: 'vrste-treninga/newTrainingType',
          component: () => import('@/pages/AddNewTrainingTypePage.vue'),
        },
        //ruta za unos nove vježbe za vrstu(e) treninga - podekran popisa vrsta treninga i pripadajućih vježbi
        {
          path: 'vrste-treninga/newExercise',
          component: () => import('@/pages/AddNewExercisePage.vue'),
        },

        //ruta za kalendar termina prijavljenog trenera
       {
         path: 'calendar',
         component: () => import('@/pages/CalendarPage.vue'),
       },
       // Ruta za dodavanje novog termina
       {
         path: 'calendar/new-appointment',
         component: () => import('@/pages/AddAppointmentPage.vue'),
       },
       // Ruta za prikaz detalja odabranog termina
       {
         path: 'calendar/appointment/:id',
         component: () => import('@/pages/AppointmentDetailsPage.vue'),
       },
      // Ruta za uređivanje odabranog termina
       {
         path: 'calendar/appointment/:id/edit',
         component: () => import('@/pages/EditAppointmentPage.vue'),
       },

       //ruta za korisnički profil
       {
         path: 'profile',
         component: () => import('@/pages/ProfilePage.vue'),
       },
       // Ruta za promjenu lozinke prijavljenog trenera
       {
         path: 'profile/change-password',
         component: () => import('@/pages/EditPasswordPage.vue'),
       },

     ], //Children zagrada

  },

    // Always leave this as last one,
  // but you can also remove it
  {
    path: '/:catchAll(.*)*',
    component: () => import('@/pages/ErrorNotFound.vue'),
  },
] //const routes zagrada

export default routes
