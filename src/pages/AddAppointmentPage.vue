<!-- EKRAN ZA DODAVANJE NOVOG TERMINA  -->

<template>
  <!-- Glavna stranica za dodavanje termina -->
  <q-page class="add-appointment-page">

    <!-- Glavni sadržaj ekrana -->
    <div class="page-content">

      <!-- Zaglavlje ekrana -->
      <div class="page-header">

        <!-- Naslov u dva retka -->
        <div class="page-title">
          <span>DODAVANJE NOVOG</span>
          <span>TERMINA</span>
        </div>

        <!-- Gumb za zatvaranje ekrana -->
        <q-btn
          flat
          round
          dense
          icon="close"
          aria-label="Zatvori"
          class="close-button"
          @click="closePage"
        />

      </div>

      <!-- Područje za pomicanje sadržaja -->
      <div class="page-scroll-area">

        <!-- Obrazac za unos novog termina -->
        <q-form
          ref="appointmentForm"
          @submit.prevent="saveAppointment"
        >

          <!-- Kontejner s podacima termina i klijentima -->
          <div class="appointment-container">

            <!-- Polje za unos datuma termina -->
            <q-input
              v-model="appointmentDate"
              outlined
              rounded
              dark
              color="primary"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              label="Datum termina (GGGG-MM-DD)"
              placeholder="pr. 2026-01-31"
              aria-label="Datum termina"
              class="appointment-input"
              :rules="[validateAppointmentDate]"
              lazy-rules
            />

            <!-- Razmak između polja -->
            <q-space class="q-my-sm" />

            <!-- Polje za unos vremena početka termina -->
            <q-input
              v-model="appointmentTime"
              outlined
              rounded
              dark
              color="primary"
              type="time"
              label="Vrijeme početka termina"
              placeholder="pr. 15:00"
              aria-label="Vrijeme početka termina"
              class="appointment-input"
              :rules="[
                  value => !!String(value ?? '').trim() || 'Vrijeme početka termina je obavezno'
              ]"
              lazy-rules
              @click="openTimePicker"
              readonly 
            />

            <!-- Popup za odabir vremena -->
            <q-dialog v-model="timeDialog">
              <q-card class="time-picker-card">

                <!-- Naslov popup prozora -->
                <div class="time-picker-title">
                  ODABERITE VRIJEME POČETKA
                </div>

                <!-- Quasarov odabir vremena -->
                <q-time
                  v-model="draftAppointmentTime"
                  format24h
                  color="primary"
                  dark
                />
                <!-- Gumbi za odustajanje i potvrdu u dva reda -->
                <div class="time-picker-buttons">
                  <q-btn
                    flat
                    rounded
                    label="ODUSTANI"
                    class="time-picker-button"
                    @click="timeDialog = false"
                  />

                  <q-btn
                    unelevated
                    rounded
                    color="primary"
                    label="POSTAVI"
                    class="time-picker-button"
                    @click="confirmTime"
                  />
                </div>
              </q-card>
            </q-dialog>

            <!-- Razmak prije popisa klijenata -->
            <q-space class="q-my-md" />

            <!-- Naslov popisa klijenata -->
            <div class="clients-label">
              KLIJENTI NA TERMINU:
            </div>

            <!-- Prikaz učitavanja klijenata -->
            <div
              v-if="loadingClients"
              class="loading-container"
            >
              <q-spinner
                color="primary"
                size="32px"
              />
              <div>Učitavanje klijenata...</div>
            </div>

            <!-- Poruka ako trener nema evidentiranih klijenata -->
            <div
              v-else-if="clients.length === 0"
              class="empty-message"
            >
              Trenutno nemate evidentiranih klijenata
            </div>

            <!-- Popis checkboxova klijenata -->
            <div
              v-else
              class="clients-checkboxes"
            >

              <!-- Pojedinačni checkbox za svakog klijenta -->
              <q-checkbox
                v-for="client in clients"
                :key="client.id"
                v-model="selectedClientIds"
                :val="client.id"
                :label="client.name"
                color="primary"
                keep-color
                dark
                class="client-checkbox"
              />

            </div>

          </div>

          <!-- Gumb za spremanje termina izvan kontejnera -->
          <q-btn
            unelevated
            rounded
            color="primary"
            type="submit"
            label="SPREMI"
            class="save-button"
            :loading="saving"
            :disable="saving || loadingClients"
          />

        </q-form>

      </div>

    </div>

  </q-page>
</template>


<script setup>

// Uvoz Vue funkcija za upravljanje podacima i životnim ciklusom komponente
import { onMounted, ref } from 'vue'

// Uvoz Quasar Notify funkcije za prikaz poruka
import { Notify } from 'quasar'

// Uvoz routera za povratak na kalendar
import { useRouter } from 'vue-router'
const router = useRouter() // Stvaranje router instance

// Uvoz Pinia storea za dohvat prijavljenog trenera
import { useAuthStore } from '@/stores/auth.store'
const authStore = useAuthStore() // Dohvat podataka prijavljenog trenera

// Uvoz servisa za dohvat klijenata i spremanje termina
import appointmentService from '@/services/appointment.service.js'

// PODACI O NOVOM TERMINU
const appointmentDate = ref('') // Datum termina koji unosi trener
const appointmentTime = ref('') // Vrijeme početka termina koje unosi trener 
const clients = ref([])         // Popis klijenata prijavljenog trenera
const selectedClientIds = ref([]) // ID-evi klijenata označenih checkboxovima

// STANJA UČITAVANJA I SPREMANJA
const appointmentForm = ref(null)  // Referenca na obrazac radi ručnog pokretanja validacije
const loadingClients = ref(false) // Praćenje učitavanja klijenata
const saving = ref(false) // Praćenje spremanja termina

// FUNKCIJA ZA VALIDACIJU DATUMA TERMINA
function validateAppointmentDate(value) {
  // Provjera je li datum unesen
  if (!value || !String(value).trim()) {
    return 'Datum termina je obavezan'
  } // if zagrada

  // Uklanjanje suvišnih razmaka iz datuma
  const dateValue = String(value).trim()

  // Provjera formata godine, mjeseca i dana
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    return 'Datum termina mora biti u formatu godina-mjesec-dan (GGGG-MM-DD)'
  } // if zagrada

  // Razdvajanje datuma na godinu, mjesec i dan
  const [year, month, day] = dateValue.split('-').map(Number)

  // Stvaranje UTC datuma radi provjere kalendarskog datuma
  const date = new Date(Date.UTC(year, month - 1, day))

  // Provjera je li uneseni datum stvarno valjan
  const isRealDate =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day

  // Prikaz poruke ako datum ne postoji u kalendaru
  if (!isRealDate) {
    return 'Datum termina ne postoji u kalendaru'
  } // if zagrada

  return true // Potvrda ispravnog datuma
} // validateAppointmentDate zagrada

// STANJE POPUP PROZORA ZA ODABIR VREMENA
const timeDialog = ref(false)
const draftAppointmentTime = ref('12:00')

// OTVARANJE POPUP PROZORA ZA ODABIR VREMENA
function openTimePicker() {
  // Privremeno preuzimanje trenutačno odabranog vremena
  draftAppointmentTime.value = appointmentTime.value || '12:00'

  // Otvaranje popup prozora
  timeDialog.value = true
}

// POTVRDA ODABRANOG VREMENA
function confirmTime() {
  // Spremanje odabranog vremena u glavni podatak termina
  appointmentTime.value = draftAppointmentTime.value

  // Zatvaranje popup prozora
  timeDialog.value = false
}

// FUNKCIJA ZA DOHVAT KLIJENATA PRIJAVLJENOG TRENERA
async function loadClients() {
  // Uključivanje pokazatelja učitavanja
  loadingClients.value = true

  try {
    // Dohvat klijenata iz baze prema ID-u prijavljenog trenera
    clients.value = await appointmentService.getClientsForTrainer(
      authStore.trainerId
    )

  } catch (error) {
    // Zapis greške u razvojnu konzolu
    console.error('Greška pri dohvaćanju klijenata:', error)

    // Obavijest o neuspješnom dohvaćanju klijenata
    Notify.create({
      message: 'Greška pri dohvaćanju klijenata',
      type: 'negative',
      position: 'top'
    })

  } finally {
    // Isključivanje pokazatelja učitavanja
    loadingClients.value = false
  } // finally zagrada
} // loadClients zagrada

// FUNKCIJA ZA ZATVARANJE EKRANA BEZ SPREMANJA
function closePage() {
  // Povratak na kalendar bez spremanja unesenih podataka
  router.push('/dashboard/calendar')
} // closePage zagrada

// FUNKCIJA ZA SPREMANJE NOVOG TERMINA
async function saveAppointment() {
  // Sprječavanje višestrukog pokretanja spremanja
  if (saving.value) return

  // Pokretanje validacije svih polja obrasca
  const isFormValid = await appointmentForm.value.validate()

  // Prekid spremanja ako neko polje nije ispravno
  if (!isFormValid) return

  // Provjera je li odabran barem jedan klijent
    if (selectedClientIds.value.length === 0) {
    Notify.create({
        message: 'Odaberite barem jednog klijenta',
        type: 'warning',
        position: 'top'
    })

    return // Prekid spremanja ako nije odabran nijedan klijent
    } //if zagrada

  // Uključivanje pokazatelja spremanja
  saving.value = true

  try {
    // Spremanje termina i poveznica s odabranim klijentima
    await appointmentService.createAppointment({
      trainerId: authStore.trainerId, // ID prijavljenog trenera
      date: appointmentDate.value.trim(), // Datum termina
      time: appointmentTime.value, // Vrijeme početka termina
      clientIds: selectedClientIds.value // ID-evi odabranih klijenata
    })

    // Obavijest o uspješnom spremanju termina
    Notify.create({
      message: 'Termin je uspješno spremljen',
      type: 'positive',
      position: 'top'
    })

    // Povratak na kalendar nakon uspješnog spremanja
    // Povratak na kalendar uz prosljeđivanje datuma spremljenog termina
    await router.push({
      path: '/dashboard/calendar',
      query: { date: appointmentDate.value.trim() }
    })

  } catch (error) {
    // Zapis greške u razvojnu konzolu
    console.error('Greška pri spremanju termina:', error)

    // Prikaz obavijesti o neuspješnom spremanju
    Notify.create({
      message: error?.message || 'Greška pri spremanju termina',
      type: 'negative',
      position: 'top',
      timeout: 5000
    })

  } finally {
    // Isključivanje pokazatelja spremanja
    saving.value = false
  } // finally zagrada
} // saveAppointment zagrada

// POČETNO UČITAVANJE KLIJENATA PRI OTVARANJU EKRANA
onMounted(async () => {
  await loadClients() // Dohvat klijenata prijavljenog trenera
}) // onMounted zagrada

</script>

<style scoped>

/* Glavna pozadina ekrana */
.add-appointment-page {
  background: var(--q-dark-page);
  height: 100%;
  overflow: hidden;
}

/* Glavni raspored sadržaja */
.page-content {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  box-sizing: border-box;
}

/* Zaglavlje ekrana */
.page-header {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 80px;
  flex-shrink: 0;
  padding-top: 8px;
}

/* Naslov ekrana u dva retka */
.page-title {
  display: flex;
  flex-direction: column;
  justify-content: center;
  color: #BDC4D4;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.25;
  text-align: center;
  padding: 0 42px;
}

/* Gumb za zatvaranje ekrana */
.close-button {
  position: absolute;
  right: 8px;
  color: #BDC4D4;
}

/* Područje za pomicanje sadržaja */
.page-scroll-area {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 18px 16px 28px;
  box-sizing: border-box;
}

/* Kontejner s podacima termina i popisom klijenata */
.appointment-container {
  border: 1px solid rgba(189, 196, 212, 0.45);
  border-radius: 12px;
  padding: 16px 12px;
  box-sizing: border-box;
}

/* Polja za unos datuma i vremena */
.appointment-input {
  margin-top: 6px;
  margin-bottom: 10px;
}

/* Popup prozor za odabir vremena */
.time-picker-card {
  width: 100%;
  max-width: 340px;
  padding: 16px;
  border-radius: 16px;
  background: #0F1A2B;
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* Naslov popup prozora */
.time-picker-title {
  color: #BDC4D4;
  font-size: 16px;
  font-weight: 700;
  margin-bottom: 12px;
}

/* Gumbi za odabir vremena */
.time-picker-buttons {
  display: flex;
  flex-direction: column;
  width: 100%;
  gap: 8px;
  margin-top: 16px;
}

/* Pojedinačni gumbi */
.time-picker-button {
  width: 100%;
  min-height: 42px;
}

/* Oznaka popisa klijenata */
.clients-label {
  color: #BDC4D4;
  font-size: 14px;
  font-weight: 800;
  margin: 8px 0 12px;
}

/* Popis checkboxova klijenata */
.clients-checkboxes {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

/* Pojedinačni checkbox klijenta */
.client-checkbox {
  color: #BDC4D4;
  min-width: 0;
}

/* Omogućavanje prijeloma dugih imena klijenata */
:deep(.client-checkbox .q-checkbox__label) {
  white-space: normal;
  line-height: 1.3;
}

/* Prikaz učitavanja klijenata */
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: #BDC4D4;
  padding: 24px 0;
}

/* Poruka kada trener nema klijenata */
.empty-message {
  color: #A8B9CC;
  text-align: center;
  padding: 20px 8px;
  font-size: 14px;
}

/* Gumb za spremanje termina */
.save-button {
  width: 100%;
  min-height: 46px;
  background: #BDC4D4;
  color: #0F1A2B;
  font-weight: 700;
  margin-top: 22px;
}

</style>
