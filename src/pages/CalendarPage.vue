<!-- EKRAN ZA PRIKAZ KALENDARA TERMINA TRENERA  -->

<template>
  <q-page class="calendar-page">
    <div class="calendar-content">

      <!-- Zaglavlje ekrana s naslovom i gumbom za dodavanje termina -->
      <div class="page-header">
        <div class="page-title">KALENDAR TERMINA</div>

        <q-btn
          label="DODAJ TERMIN"
          icon="add"
          no-caps
          unelevated
          rounded
          class="add-appointment-button"
          @click="addAppointment"
        />
      </div>

      <!-- Gumbi za odabir mjesečnog ili dnevnog prikaza -->
      <div class="calendar-view-buttons">
        <q-btn
          label="Mjesec"
          no-caps
          rounded
          unelevated
          class="view-button"
          :class="{ 'active-view-button': selectedView === 'month' }"
          @click="selectMonthView"
        />

        <q-btn
          label="Dan"
          no-caps
          rounded
          unelevated
          class="view-button"
          :class="{ 'active-view-button': selectedView === 'day' }"
          @click="selectDayView"
        />
      </div>

      <!-- MJESEČNI PRIKAZ KALENDARA -->
      <div
        v-if="selectedView === 'month'"
        class="calendar-container"
        @touchstart.passive="handleTouchStart"
        @touchend="handleTouchEnd"
      >
        <q-date
          v-model="selectedDate"
          mask="YYYY-MM-DD"
          minimal
          :default-year-month="defaultYearMonth"
          :locale="croatianCalendarLocale"
          :events="appointmentDates"
          event-color="#BDC4D4"  
          color="primary"
          text-color="white"
          today-btn
          first-day-of-week="1"
          dark
          class="appointment-calendar"
          @navigation="onMonthNavigation"
          @update:model-value="onDateSelected"
        />
      </div>

      <!-- DNEVNI PRIKAZ TERMINA -->
      <div
        v-else
        class="day-view-container"
        @touchstart.passive="handleTouchStart"
        @touchend="handleTouchEnd"
      >
        <!-- Odabrani dan i datum -->
        <div class="selected-day-header">

            <div class="day-navigation">
            <!-- Gumb za prethodni dan -->
            <q-btn
                flat
                round
                dense
                icon="chevron_left"
                class="day-navigation-button"
                @click="changeDay(-1)"
            />

             <!-- Naziv dana i datum -->
            <div class="selected-day-information">
                <div class="selected-day-name">
                    {{ selectedDayName }}
                </div>

                <div class="selected-day-date">
                    {{ formattedSelectedDate }}
                </div>
            </div>

             <!-- Gumb za sljedeći dan -->
            <q-btn
                flat
                round
                dense
                icon="chevron_right"
                class="day-navigation-button"
                @click="changeDay(1)"
            />

            <!-- Gumb za povratak na današnji dan -->
            <q-btn
                flat
                round
                dense
                icon="today"
                class="today-navigation-button"
                @click="goToToday"
            />

        </div>
        </div>

        <!-- Vremenska crta koja se pomiče kroz 24 sata -->
        <div
          ref="dayTimelineScroll"
          class="day-timeline-scroll"
        >
          <div class="day-timeline">

            <!-- Prikaz svih 24 sata -->
            <div
              v-for="hour in hours"
              :key="hour"
              class="hour-row"
            >
              <div class="hour-label">
                {{ `${hour}h` }}
              </div>

              <div class="hour-line"></div>

              <!-- Prikaz termina koji počinju unutar ovog sata -->
              <div
                v-for="appointment in getAppointmentsForHour(hour)"
                :key="appointment.id"
                class="day-appointment"
                :style="getAppointmentStyle(appointment)"
                @click="openAppointment(appointment)"
              >
                <div class="appointment-time">
                  {{ formatAppointmentTime(appointment.time) }}
                </div>

                <div class="appointment-clients">
                  {{ getClientNames(appointment.clients) }}
                </div>
              </div>
            </div>

          </div>
        </div>

        <!-- Poruka ako odabrani dan nema termina -->
        <div
          v-if="dayAppointments.length === 0 && !loading"
          class="empty-calendar-message"
        >
          Za odabrani dan nema kreiranih termina
        </div>
      </div>

      <!-- Poruka ako u mjesečnom prikazu nema termina -->
      <div
        v-if="selectedView === 'month' && appointments.length === 0 && !loading"
        class="empty-calendar-message"
      >
        U ovom mjesecu nema kreiranih termina
      </div>

    </div>
  </q-page>
</template>

<script setup>

// Uvoz Vue funkcija za upravljanje podacima i prikazom
import { computed, nextTick, onMounted, ref } from 'vue'

// Uvoz routera za navigaciju između ekrana
import { useRouter, useRoute } from 'vue-router' // Uvoz routera za navigaciju i dohvat parametara trenutačne rute
const router = useRouter() // Stvaranje router instance
const route = useRoute() // Dohvat parametara trenutačne rute

// Uvoz Quasar Notify funkcije za prikaz poruka
import { Notify } from 'quasar'

// Uvoz Pinia storea za dohvat trenutno prijavljenog trenera
import { useAuthStore } from '@/stores/auth.store'
const authStore = useAuthStore() // Dohvat podataka o trenutno prijavljenom treneru

// Uvoz servisa za dohvat termina iz SQLite baze
import appointmentService from '@/services/appointment.service.js'

// Hrvatski nazivi dana i mjeseci koji se prikazuju u kalendaru
const croatianCalendarLocale = {
  days: [
    'Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda',
    'Četvrtak', 'Petak', 'Subota'
  ],
  daysShort: [
    'Ned', 'Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub'
  ],
  months: [
    'Siječanj', 'Veljača', 'Ožujak', 'Travanj',
    'Svibanj', 'Lipanj', 'Srpanj', 'Kolovoz',
    'Rujan', 'Listopad', 'Studeni', 'Prosinac'
  ],
  monthsShort: [
    'Sij', 'Velj', 'Ožu', 'Tra', 'Svi', 'Lip',
    'Srp', 'Kol', 'Ruj', 'Lis', 'Stu', 'Pro'
  ],
  firstDayOfWeek: 1
}

//REAKTIVNE VARIJABLE I FUNKCIJE
// Spremanje ID-a trenutno prijavljenog trenera
const trainerId = computed(() => authStore.trainerId)
// Spremanje odabranog datuma u formatu YYYY-MM-DD
const selectedDate = ref(getTodayDate())
// Spremanje trenutno odabranog prikaza kalendara
const selectedView = ref('month')
// Spremanje termina dohvaćenih za trenutno prikazani mjesec
const appointments = ref([])

// Spremanje datuma koji imaju barem jedan termin
const appointmentDates = computed(() => {
  return [...new Set(appointments.value.map(termin => termin.date.replaceAll('-', '/')))]
})

// Spremanje godine i mjeseca koji su trenutno prikazani
const currentYear = ref(new Date().getFullYear())
const currentMonth = ref(new Date().getMonth() + 1)

// Priprema godine i mjeseca za QDate
const defaultYearMonth = computed(() => {
  return `${currentYear.value}-${String(currentMonth.value).padStart(2, '0')}`
})

// Spremanje svih sati u danu od 00 do 23
const hours = Array.from({ length: 24 }, (_, index) => index)
// Referenca na područje dnevnog rasporeda radi automatskog pomicanja
const dayTimelineScroll = ref(null)
 
const loading = ref(false) // Praćenje učitavanja termina

// Spremanje početne pozicije dodira za prepoznavanje povlačenja
const touchStartX = ref(0)
const touchStartY = ref(0)

// Spremanje hrvatskih naziva dana za prikaz odabranog datuma
const croatianDayNames = [
  'Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda',
  'Četvrtak', 'Petak', 'Subota'
]

// Prikaz naziva dana odabranog datuma
const selectedDayName = computed(() => {
  const date = parseSelectedDate()
  return croatianDayNames[date.getDay()]
})

// Prikaz odabranog datuma u formatu DD.MM.YYYY.
const formattedSelectedDate = computed(() => {
  const [year, month, day] = selectedDate.value.split('-')
  return `${day}.${month}.${year}.`
})

// Dohvat termina samo za odabrani dan
const dayAppointments = computed(() => {
  return appointments.value.filter(
    termin => termin.date === selectedDate.value
  )
})

// FUNKCIJA ZA DOHVAT TRENUTNOG DATUMA
function getTodayDate() {
  const today = new Date() // Dohvat trenutnog datuma
  const year = today.getFullYear() // Dohvat godine
  const month = String(today.getMonth() + 1).padStart(2, '0') // Dohvat mjeseca
  const day = String(today.getDate()).padStart(2, '0') // Dohvat dana

  return `${year}-${month}-${day}` // Vraćanje datuma u formatu YYYY-MM-DD
}  //function getTodayDate zagrada

// FUNKCIJA ZA PRETVARANJE ODABRANOG DATUMA U DATE OBJEKT
function parseSelectedDate() {
  const [year, month, day] = selectedDate.value.split('-').map(Number) // Razdvajanje dijelova datuma
  return new Date(year, month - 1, day) // Kreiranje lokalnog datuma bez UTC pomaka
} //function parseSelectedDate zagrada

// FUNKCIJA ZA DOHVAT TERMINA ZA TRENUTNO PRIKAZANI MJESEC
async function loadAppointments() {
  if (!trainerId.value) { // Provjera postoji li ID prijavljenog trenera
    Notify.create({
      type: 'negative',
      message: 'Podaci o prijavljenom treneru nisu dostupni.'
    })
    return
  } //if zagrada

  loading.value = true // Pokretanje prikaza učitavanja

  try {
    appointments.value = await appointmentService.getAppointmentsForMonth(
      trainerId.value,
      currentYear.value,
      currentMonth.value
    ) // Dohvat termina za odabrani mjesec
  } catch (error) {
    console.error('Greška kod dohvata termina:', error) // Ispis greške u konzolu

    Notify.create({
      type: 'negative',
      message: 'Greška kod dohvate termina'
    })
  } finally {
    loading.value = false // Završetak prikaza učitavanja
  } //finally zagrada
} //async function loadAppointments zagrada

// FUNKCIJA ZA PROMJENU MJESECA U KALENDARU
async function onMonthNavigation(navigation) {
  currentYear.value = navigation.year // Spremanje odabrane godine
  currentMonth.value = navigation.month // Spremanje odabranog mjeseca

  await loadAppointments() // Ponovni dohvat termina za novi mjesec
} //async function onMonthNavigation zagrada

// FUNKCIJA ZA ODABIR DATUMA U MJESEČNOM KALENDARU
async function onDateSelected(dateValue) {
  selectedDate.value = dateValue // Spremanje odabranog datuma

  const [year, month] = dateValue.split('-').map(Number) // Dohvat godine i mjeseca

  if (year !== currentYear.value || month !== currentMonth.value) {
    currentYear.value = year // Ažuriranje godine ako se promijenila
    currentMonth.value = month // Ažuriranje mjeseca ako se promijenio

    await loadAppointments() // Dohvat termina za novi mjesec
  } // if zagrada

  selectedView.value = 'day' // Automatsko otvaranje dnevnog prikaza
  await nextTick() // Čekanje da se dnevni prikaz iscrta
  scrollToSelectedDate() // Pomicanje dnevnog rasporeda na odgovarajuću poziciju

} //async function onDateSelected

// FUNKCIJA ZA OTVARANJE MJESEČNOG PRIKAZA
function selectMonthView() {
  selectedView.value = 'month' // Aktiviranje mjesečnog prikaza
}

// FUNKCIJA ZA OTVARANJE DNEVNOG PRIKAZA
async function selectDayView() {
  selectedView.value = 'day' // Aktiviranje dnevnog prikaza

  const [year, month] = selectedDate.value.split('-').map(Number) // Dohvat godine i mjeseca odabranog datuma

  if (currentYear.value !== year || currentMonth.value !== month) {
    currentYear.value = year // Ažuriranje godine
    currentMonth.value = month // Ažuriranje mjeseca

    await loadAppointments() // Dohvat termina za odabrani mjesec
  } // if zagrada

  await nextTick() // Čekanje da se dnevni prikaz iscrta

  scrollToSelectedDate() // Pomicanje rasporeda ovisno o odabranom datumu

} //async function selectDayView zagrada

// FUNKCIJA ZA PROMJENU DANA POMOĆU NAVIGACIJSKIH STRELICA
async function changeDay(direction) {
  await changeDayBySwipe(direction) // Korištenje postojeće logike za promjenu dana
}

// FUNKCIJA ZA POVRATAK NA DANAŠNJI DAN
async function goToToday() {
  selectedDate.value = getTodayDate() // Postavljanje današnjeg datuma

  const today = new Date() // Dohvat današnjeg datuma
  currentYear.value = today.getFullYear() // Ažuriranje godine
  currentMonth.value = today.getMonth() + 1 // Ažuriranje mjeseca

  await loadAppointments() // Osvježavanje termina za današnji mjesec

  await nextTick() // Čekanje ažuriranja prikaza
  scrollToCurrentHour() // Pomicanje na trenutni sat
} //async function goToToday zagrada

// FUNKCIJA ZA AUTOMATSKO POMICANJE DNEVNOG RASPOREDA NA TRENUTNI SAT
function scrollToCurrentHour() {
  if (!dayTimelineScroll.value) return // Provjera postoji li područje za pomicanje

  const currentHour = new Date().getHours() // Dohvat trenutnog sata
  const currentMinute = new Date().getMinutes() // Dohvat trenutne minute
  
  //dayTimelineScroll.value.scrollTop = currentHour * 72 // Pomicanje na trenutni sat

   dayTimelineScroll.value.scrollTop =
    (currentHour * 72) + (currentMinute / 60 * 72) - 100 // Postavljanje trenutnog sata malo ispod vrha
} //function scrollToCurrentHour() zagrada

// FUNKCIJA ZA AUTOMATSKO POMICANJE RASPOREDA OVISNO O ODABRANOM DATUMU
function scrollToSelectedDate() {
  if (!dayTimelineScroll.value) return // Provjera postoji li područje za pomicanje

  if (selectedDate.value === getTodayDate()) {
    scrollToCurrentHour() // Za današnji datum prikaz trenutačnog sata
  } else {
    dayTimelineScroll.value.scrollTop = 0 // Za ostale datume prikaz početka dana
  } //else zagrada
} //function scrollToSelectedDate() zagrada

// FUNKCIJA ZA DOHVAT TERMINA KOJI POČINJU U ODABRANOM SATU
function getAppointmentsForHour(hour) {
  return dayAppointments.value.filter(termin => {
    const appointmentHour = Number(termin.time.substring(0, 2)) // Dohvat sata početka termina
    return appointmentHour === hour // Vraćanje termina koji počinju u tom satu
  })
} //function getAppointmentsForHour zagrada

// FUNKCIJA ZA PRIKAZ VREMENA POČETKA TERMINA
function formatAppointmentTime(time) {
  return time.substring(0, 5) // Prikaz vremena u formatu HH:MM
}

// FUNKCIJA ZA PRIKAZ IMENA I PREZIMENA KLIJENATA
function getClientNames(clients) {
  if (!clients || clients.length === 0) return 'Nema odabranih klijenata' // Provjera klijenata

  return clients.map(client => client.name).join(', ') // Spajanje imena klijenata
} //function getClientNames zagrada

// FUNKCIJA ZA ODREĐIVANJE POZICIJE TERMINA UNUTAR VREMENSKE CRTE
function getAppointmentStyle(appointment) {
  
   // Pretvaranje početka termina u minute od početka dana
  const sortedAppointments = [...dayAppointments.value]
    .map(termin => ({
      ...termin,
      startMinutes:
        Number(termin.time.substring(0, 2)) * 60 +
        Number(termin.time.substring(3, 5))
    }))
    .sort((a, b) => a.startMinutes - b.startMinutes)

  // Grupiranje termina koji se vremenski preklapaju
  const appointmentGroups = []

  sortedAppointments.forEach(termin => {
    const appointmentEnd = termin.startMinutes + 60
    const lastGroup = appointmentGroups[appointmentGroups.length - 1]

    if (lastGroup && termin.startMinutes < lastGroup.endMinutes) {
      // Dodavanje termina u postojeću grupu preklapajućih termina
      lastGroup.appointments.push(termin)
      lastGroup.endMinutes = Math.max(lastGroup.endMinutes, appointmentEnd)
    } else {
      // Stvaranje nove grupe termina koji se ne preklapaju s prethodnima
      appointmentGroups.push({
        appointments: [termin],
        endMinutes: appointmentEnd
      })
    } //else zagrada
  }) //sortedAppointments.forEach zagrada

  // Dohvat grupe kojoj pripada trenutačni termin
  const appointmentGroup = appointmentGroups.find(group =>
    group.appointments.some(termin => termin.id === appointment.id)
  )

  // Sigurnosna provjera postoji li grupa termina
  if (!appointmentGroup) {
    return {
      top: '0px',
      height: '68px'
    }
  } //if zagrada

  // Određivanje stupca za svaki termin unutar grupe
  const laneEnds = []
  const appointmentLanes = new Map()

  appointmentGroup.appointments.forEach(termin => {
    // Traženje prvog slobodnog stupca
    let laneIndex = laneEnds.findIndex(
      laneEnd => laneEnd <= termin.startMinutes
    )

    // Stvaranje novog stupca ako su svi postojeći zauzeti
    if (laneIndex === -1) {
      laneIndex = laneEnds.length
      laneEnds.push(termin.startMinutes + 60)
    } else {
      laneEnds[laneIndex] = termin.startMinutes + 60
    } //else zagrada

    // Spremanje dodijeljenog stupca termina
    appointmentLanes.set(termin.id, laneIndex)
  }) //appointmentGroup.appointments.forEach zagrada

  // Dohvat broja stupaca i položaja trenutačnog termina
  const laneCount = laneEnds.length
  const laneIndex = appointmentLanes.get(appointment.id)

  // Izračun pozicije termina unutar sata
  const minute = Number(appointment.time.split(':')[1])
  const top = (minute / 60) * 72

  // Izračun horizontalnog položaja i širine termina
  const lanePercentage = (laneIndex / laneCount) * 100
  const laneOffset = 66 - (laneIndex / laneCount) * 74

  return {
    top: `${top}px`,
    height: '68px',
    left: `calc(${lanePercentage}% + ${laneOffset}px)`,
    width: `calc((100% - 74px) / ${laneCount})`,
    right: 'auto'
  } //return zagrada
} //function getAppointmentStyle zagrada

// FUNKCIJA ZA PROMJENU MJESECA POVLAČENJEM PRSTA
async function changeMonthBySwipe(direction) {
  const newDate = new Date(
    currentYear.value,
    currentMonth.value - 1 + direction,
    1
  ) // Izračun novog mjeseca

  currentYear.value = newDate.getFullYear() // Spremanje nove godine
  currentMonth.value = newDate.getMonth() + 1 // Spremanje novog mjeseca

  selectedDate.value = getFormattedDate(newDate) // Odabir prvog dana novog mjeseca

  await loadAppointments() // Dohvat termina za novi mjesec
} //async function changeMonthBySwipe zagrada

// FUNKCIJA ZA PROMJENU DANA POVLAČENJEM PRSTA
async function changeDayBySwipe(direction) {
  const selected = parseSelectedDate() // Dohvat trenutno odabranog datuma
  selected.setDate(selected.getDate() + direction) // Pomicanje za jedan dan

  const previousYear = currentYear.value // Spremanje prethodne godine
  const previousMonth = currentMonth.value // Spremanje prethodnog mjeseca

  currentYear.value = selected.getFullYear() // Ažuriranje godine
  currentMonth.value = selected.getMonth() + 1 // Ažuriranje mjeseca
  selectedDate.value = getFormattedDate(selected) // Spremanje novog datuma

  if (
    previousYear !== currentYear.value ||
    previousMonth !== currentMonth.value
  ) {
    await loadAppointments() // Dohvat termina ako se promijenio mjesec ili godina
  } //if zagrada

  await nextTick() // Čekanje ažuriranja prikaza
  scrollToCurrentHour() // Pomicanje na trenutni sat
} //async function changeDayBySwipe zagrada

// FUNKCIJA ZA FORMATIRANJE DATE OBJEKTA U GGGG-MM-DD
function getFormattedDate(date) {
  const year = date.getFullYear() // Dohvat godine
  const month = String(date.getMonth() + 1).padStart(2, '0') // Dohvat mjeseca
  const day = String(date.getDate()).padStart(2, '0') // Dohvat dana

  return `${year}-${month}-${day}` // Vraćanje formatiranog datuma
} //function getFormattedDate zagrada

// FUNKCIJA ZA BILJEŽENJE POČETKA DODIRA
function handleTouchStart(event) {
  if (event.touches.length !== 1) return // Praćenje samo jednog prsta

  touchStartX.value = event.touches[0].clientX // Spremanje početne horizontalne pozicije
  touchStartY.value = event.touches[0].clientY // Spremanje početne vertikalne pozicije
} //function handleTouchStart zagrada

// FUNKCIJA ZA PREPOZNAVANJE POVLAČENJA PRSTA
async function handleTouchEnd(event) {
  if (!event.changedTouches.length) return // Provjera postoji li završni dodir

  const endX = event.changedTouches[0].clientX // Dohvat završne horizontalne pozicije
  const endY = event.changedTouches[0].clientY // Dohvat završne vertikalne pozicije
  const differenceX = endX - touchStartX.value // Izračun horizontalnog pomaka
  const differenceY = endY - touchStartY.value // Izračun vertikalnog pomaka

  if (Math.abs(differenceX) < 60) return // Zanemarivanje kratkog horizontalnog pomaka
  if (Math.abs(differenceX) < Math.abs(differenceY) * 1.3) return // Zanemarivanje vertikalnog pomicanja

  if (selectedView.value === 'month') {
    await changeMonthBySwipe(differenceX < 0 ? 1 : -1) // Promjena mjeseca prema smjeru povlačenja
  } else {
    await changeDayBySwipe(differenceX < 0 ? 1 : -1) // Promjena dana prema smjeru povlačenja
  } //else zagrada
} //async function handleTouchEnd zagrada

// FUNKCIJA ZA OTVARANJE DETALJA TERMINA
function openAppointment(appointment) {
  router.push({
      path: `/dashboard/calendar/appointment/${appointment.id}`,
      query: {
        date: selectedDate.value,
        view: 'day'
      }
    }) // Otvaranje detalja uz pamćenje odabranog datuma
} //function openAppointment zagrada

// FUNKCIJA ZA OTVARANJE EKRANA DODAVANJA TERMINA
function addAppointment() {
  // Otvaranje ekrana za unos novog termina
  router.push('/dashboard/calendar/new-appointment')
}

// DOHVAT TERMINA NAKON OTVARANJA EKRANA
onMounted(async () => { 
  // Provjera je li proslijeđen datum upravo spremljenog termina
  const dateFromRoute = route.query.date

  if (
    typeof dateFromRoute === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(dateFromRoute)
  ) {
    // Postavljanje datuma i mjeseca na datum novog termina
    selectedDate.value = dateFromRoute

    const [year, month] = dateFromRoute.split('-').map(Number)

    currentYear.value = year
    currentMonth.value = month
  } //if zagrada

  // POSTAVLJANJE PRIKAZA KALENDARA PREMA QUERY PARAMETRU
    if (route.query.view === 'day') {
    selectedView.value = 'day'
    } else {
    selectedView.value = 'month'
    } //else zagrada

  // Učitavanje termina za odgovarajući mjesec
  await loadAppointments()
}) //onMounted zagrada

</script>

<style scoped>

/* Glavna pozadina ekrana kalendara */
.calendar-page {
  height: 100%;
  background: var(--q-dark-page);
  overflow: hidden;
}

/* Glavni sadržaj ekrana */
.calendar-content {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 0 16px;
  overflow-y: auto;
  overflow-x: hidden;

  scrollbar-width: none;
  -ms-overflow-style: none;
}
/* Uklanjanje vidljivog scrollbar prikaza */
.calendar-content::-webkit-scrollbar {
  display: none;
}

/* Zaglavlje ekrana */
.page-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  flex-shrink: 0;
  padding: 20px 0 26px;
}

/* Naslov ekrana */
.page-title {
  color: #BDC4D4;
  font-size: 20px;
  font-weight: 600;
  text-align: center;
}

/* Gumb za dodavanje termina */
.add-appointment-button {
  background: #A8B9CC;
  color: #0F1A2B;
  font-size: 14px;
  font-weight: 600;
  min-height: 40px;
  padding: 0 22px;
}

/* Područje s gumbima za promjenu prikaza */
.calendar-view-buttons {
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-shrink: 0;
  padding: 8px 0 20px;
}

/* Osnovni izgled gumba za promjenu prikaza */
.view-button {
  flex: 1;
  max-width: 150px;
  min-height: 38px;
  background: #A8B9CC;
  color: #0F1A2B;
  font-size: 14px;
  font-weight: 600;
}

/* Izgled trenutno odabranog prikaza */
.active-view-button {
  background: #52677D;
  color: #FFFFFF;
}

/* Okvir mjesečnog kalendara */
.calendar-container {
  width: 100%;
  display: flex;
  justify-content: center;
  box-sizing: border-box;
  padding: 12px 0;
  border: 1px solid rgba(189, 196, 212, 0.45);
  border-radius: 16px;
  background: #1C2E4A;
  touch-action: pan-y;
}

/* Quasar kalendar */
.appointment-calendar {
  width: 100%;
  max-width: 420px;
  background: transparent;
  color: #BDC4D4;
}

/* Naglašeniji nazivi dana u tjednu */
.appointment-calendar :deep(.q-date__calendar-weekdays) {
  color: #FFFFFF;
  font-weight: 700;
  opacity: 1;
}

/* Podebljanje naziva dana i datuma */
.appointment-calendar :deep(.q-date__calendar-item) {
  font-weight: 700;
}

/* Navigacijsko područje kalendara */
.appointment-calendar :deep(.q-date__navigation) {
  justify-content: center;
  gap: 14px;
}

/* Smanjivanje razmaka navigacijskih gumba */
.appointment-calendar :deep(.q-date__navigation .q-btn) {
  margin: 0;
}

/* Glavni okvir dnevnog prikaza */
.day-view-container {
  width: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
  border: 1px solid rgba(189, 196, 212, 0.45);
  border-radius: 16px;
  background: #1C2E4A;
  overflow: hidden;
  touch-action: pan-y;
}

/* Zaglavlje odabranog dana */
.selected-day-header {
  width: 100%;
  box-sizing: border-box;
  padding: 12px 8px;
  border-radius: 15px 15px 0 0;
  background: #52677D;
  flex-shrink: 0;
}

/* Područje navigacije između dana */
.day-navigation {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
/* Područje naziva dana i datuma */
.selected-day-information {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  flex: 1;
  gap: 3px;
  padding-left: 6px;
}
/* Naziv dana u tjednu */
.selected-day-name {
  color: #FFFFFF;
  font-size: 17px;
  font-weight: 700;
  text-align: left;
}
/* Datum odabranog dana */
.selected-day-date {
  color: #BDC4D4;
  font-size: 15px;
  font-weight: 600;
  text-align: left;
}
/* Gumbi za prethodni i sljedeći dan */
.day-navigation-button {
  color: #FFFFFF;
  width: 36px;
  height: 36px;
}
/* Gumb za povratak na današnji dan */
.today-navigation-button {
  color: #FFFFFF;
  width: 36px;
  height: 36px;
  margin-left: 4px;
}

/* Područje vertikalnog pomicanja kroz dan */
.day-timeline-scroll {
  height: 50vh;
  min-height: 260px;
  max-height: 620px;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior-y: auto;

  touch-action: pan-y;
  scrollbar-width: none;
  -ms-overflow-style: none;
  margin-top: 12px;
  padding-bottom: 12px;
}

/* Uklanjanje vidljivog scrollbar prikaza s vremenske crte */
.day-timeline-scroll::-webkit-scrollbar {
  display: none;
}

/* Vremenska crta koja sadrži 24 sata */
.day-timeline {
  position: relative;
  min-height: 1728px;
  padding-top: 12px;
}

/* Red pojedinog sata */
.hour-row {
  position: relative;
  height: 72px;
  box-sizing: border-box;
}

/* Oznaka sata s lijeve strane */
.hour-label {
  position: absolute;
  top: -9px;
  left: 8px;
  z-index: 1;
  width: 44px;
  padding: 0 2px;
  background: #1C2E4A;
  color: #FFFFFF;
  font-size: 13px;
  font-weight: 700;
  text-align: center;
}

/* Vodoravna linija koja označava sat */
.hour-line {
  position: absolute;
  top: 0;
  left: 58px;
  right: 8px;
  border-top: 1px solid rgba(189, 196, 212, 0.25);
}
/* Donja crta vremenskog razdjelnika */
.hour-row::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 58px;
  right: 8px;
  border-bottom: 1px solid rgba(189, 196, 212, 0.18);
}

/* Blok termina unutar vremenske crte */
.day-appointment {
  position: absolute;
  left: 66px;
  right: 8px;
  z-index: 2;
  box-sizing: border-box;
  padding: 7px 9px;
  border-left: 4px solid #A8B9CC;
  border-radius: 7px;
  background: #52677D;
  color: #FFFFFF;
  overflow: hidden;
  cursor: pointer;
}

/* Vrijeme početka termina */
.appointment-time {
  font-size: 13px;
  font-weight: 700;
  margin-bottom: 4px;
}

/* Imena i prezimena klijenata */
.appointment-clients {
  font-size: 12px;
  font-weight: 500;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

/* Poruka kada nema termina */
.empty-calendar-message {
  color: #A8B9CC;
  font-size: 14px;
  text-align: center;
  padding: 20px 8px;
}

</style>

