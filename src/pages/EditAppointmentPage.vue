<!-- EKRAN ZA UREĐIVANJE TERMINA --> <!-- EKRAN ZA UREĐIVANJE POSTOJEĆEG TERMINA -->

<template>
  <q-page class="edit-appointment-page">

    <div class="edit-appointment-content">

      <!-- ZAGLAVLJE EKRANA -->
      <div class="page-header">
        <div class="page-title">UREĐIVANJE TERMINA</div>

        <q-btn
          flat
          round
          dense
          icon="close"
          class="close-button"
          aria-label="Zatvori"
          @click="closePage"
        />
      </div>

      <!-- LOADING -->
      <div v-if="loadingAppointment" class="loading-message">
        Učitavanje podataka termina...
      </div>

      <!-- FORMA ZA UREĐIVANJE -->
      <q-form
        v-else-if="appointment"
        class="edit-form"
        @submit.prevent="saveAppointment"
      >

        <!-- OKVIR S PODACIMA TERMINA -->
        <div class="appointment-details-box">

          <!-- DATUM TERMINA -->
          <div class="detail-field">
            <div class="detail-label">Datum termina:</div>

            <q-input
              v-model="appointmentDate"
              outlined
              rounded
              dark
              color="primary"
              label="Datum"
              placeholder="2026-01-31"
              inputmode="numeric"
              autocomplete="off"
              :rules="[validateAppointmentDate]"
            />
          </div>

          <!-- VRIJEME POČETKA TERMINA -->
          <div class="detail-field">
            <div class="detail-label">Vrijeme početka termina:</div>

            <q-input
              v-model="appointmentTime"
              outlined
              rounded
              dark
              color="primary"
              type="text"
              label="Vrijeme"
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
            <!-- POPUP ZA ODABIR VREMENA -->
            <q-dialog v-model="timeDialog">
              <q-card class="time-picker-card">
                <div class="time-picker-title">
                  ODABERITE VRIJEME POČETKA
                </div>

                <q-time
                  v-model="draftAppointmentTime"
                  format24h
                  color="primary"
                  dark
                />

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
          </div>

        </div>

        <!-- POPIS KLIJENATA -->
        <div class="clients-section">

          <div class="section-title">KLIJENTI NA TERMINU:</div>

          <div class="clients-list-box">

            <div
              v-if="loadingClients"
              class="loading-message"
            >
              Učitavanje klijenata...
            </div>

            <template v-else>

              <q-checkbox
                v-for="client in clients"
                :key="client.id"
                v-model="selectedClientIds"
                :val="client.id"
                :label="client.name"
                color="primary"
                dark
                class="client-checkbox"
              />

              <div
                v-if="clients.length === 0"
                class="empty-clients-message"
              >
                Nema dostupnih klijenata
              </div>

            </template>

          </div>

        </div>

        <!-- GUMB ZA SPREMANJE PROMJENA -->
        <div class="buttons-container">
          <q-btn
            unelevated
            rounded
            color="primary"
            type="submit"
            label="SPREMI"
            class="save-button"
            :loading="saving"
            :disable="loadingClients"
          />
        </div>

      </q-form>

      <!-- TERMIN NIJE PRONAĐEN -->
      <div
        v-else
        class="loading-message"
      >
        Termin nije pronađen
      </div>

    </div>

  </q-page>
</template>

<script setup>

// UVOZ VUE FUNKCIJA
import { computed, onMounted, ref } from 'vue'

// UVOZ ROUTERA
import { useRouter, useRoute } from 'vue-router'
const router = useRouter()
const route = useRoute()

import { Notify } from 'quasar'

// UVOZ AUTH STORE-A
import { useAuthStore } from '@/stores/auth.store'
const authStore = useAuthStore()

// UVOZ SERVISA ZA TERMINE
import appointmentService from '@/services/appointment.service.js'

//REAKTINE VARIJABLE
const trainerId = computed(() => authStore.trainerId) // ID PRIJAVLJENOG TRENERA
const appointment = ref(null) // POSTOJEĆI PODACI TERMINA
// PODACI FORME
const appointmentDate = ref('')
const appointmentTime = ref('')
const clients = ref([]) // POPIS SVIH KLIJENATA TRENERA
const selectedClientIds = ref([]) // ID-EVI ODABRANIH KLIJENATA
// STANJA UČITAVANJA I SPREMANJA
const loadingAppointment = ref(false)
const loadingClients = ref(false)
const saving = ref(false)

// FUNKCIJA ZA DOHVAT ID-A TERMINA IZ URL-A
function getAppointmentId() {
  const appointmentId = Number(route.params.id)

  if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
    return null
  } //if zagrada

  return appointmentId
} // getAppointmentId zagrada

// FUNKCIJA ZA PROVJERU DATUMA TERMINA
function validateAppointmentDate(value) {
  if (!value || !value.trim()) {
    return 'Datum termina je obavezan'
  } //if zagrada

  const date = value.trim()

  // PROVJERA FORMATA GGGG-MM-DD
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return 'Datum mora biti u formatu GGGG-MM-DD'
  } //if zagrada

  // PROVJERA POSTOJI LI STVARNI KALENDARSKI DATUM
  const [year, month, day] = date.split('-').map(Number)
  const parsedDate = new Date(Date.UTC(year, month - 1, day))

  if (
    parsedDate.getUTCFullYear() !== year ||
    parsedDate.getUTCMonth() !== month - 1 ||
    parsedDate.getUTCDate() !== day
  ) {
    return 'Unesite ispravan datum'
  } //zagrada

  return true
} // validateAppointmentDate zagrada

// STANJE POPUP PROZORA ZA ODABIR VREMENA
const timeDialog = ref(false)
const draftAppointmentTime = ref('12:00')

// OTVARANJE POPUP PROZORA
function openTimePicker() {
  draftAppointmentTime.value = appointmentTime.value || '12:00'
  timeDialog.value = true
}

// POTVRDA ODABRANOG VREMENA
function confirmTime() {
  appointmentTime.value = draftAppointmentTime.value
  timeDialog.value = false
}

// FUNKCIJA ZA POVRATAK NA DETALJE TERMINA
function closePage() {
  const appointmentId = getAppointmentId()

  if (!appointmentId) {
    router.replace({
      path: '/dashboard/calendar',
      query: {
        date: route.query.date,
        view: 'day'
      }
    })
    return
  } //if zagrada

  router.replace({
    path: `/dashboard/calendar/appointment/${appointmentId}`,
    query: {
      date: route.query.date,
      view: 'day'
    }
  })
} // closePage zagrada

// FUNKCIJA ZA DOHVAT POSTOJEĆEG TERMINA
async function loadAppointment() {
  const appointmentId = getAppointmentId()

  if (!appointmentId || !trainerId.value) {
    Notify.create({
      type: 'negative',
      message: 'Podaci termina nisu valjani',
      position: 'top'
    })
    return
  } //if zagrada

  loadingAppointment.value = true

  try {
    // DOHVAT POSTOJEĆEG TERMINA
    appointment.value = await appointmentService.getAppointmentById(
      appointmentId,
      trainerId.value
    )

    if (!appointment.value) {
      Notify.create({
        type: 'negative',
        message: 'Termin nije pronađen',
        position: 'top'
      })
      return
    } // if zagrada

    // POPUNJAVANJE POLJA POSTOJEĆIM PODACIMA
    appointmentDate.value = appointment.value.date || ''
    appointmentTime.value = appointment.value.time || ''

    // OZNAČAVANJE KLIJENATA KOJI SU VEĆ NA TERMINU
    selectedClientIds.value = appointment.value.clients.map(
      client => Number(client.id)
    )
  } catch (error) {
    console.error('Greška pri učitavanju termina:', error)

    Notify.create({
      type: 'negative',
      message: error.message || 'Greška pri učitavanju termina',
      position: 'top'
    })
  } finally {
    loadingAppointment.value = false
  } //finally zagrada
} // loadAppointment zagrada

// FUNKCIJA ZA DOHVAT SVIH KLIJENATA TRENERA
async function loadClients() {
  if (!trainerId.value) { return }

  loadingClients.value = true

  try {
    clients.value = await appointmentService.getClientsForTrainer(
      trainerId.value
    )

    // OSIGURAVANJE NUMERIČKOG FORMATA ID-EVA
    clients.value = clients.value.map(client => ({
      ...client,
      id: Number(client.id)
    }))
  } catch (error) {
    console.error('Greška pri učitavanju klijenata:', error)

    Notify.create({
      type: 'negative',
      message: error.message || 'Greška pri učitavanju klijenata',
      position: 'top'
    })
  } finally {
    loadingClients.value = false
  } //finally zagrada
} // loadClients zagrada

// FUNKCIJA ZA SPREMANJE IZMJENA TERMINA
async function saveAppointment() {
  const appointmentId = getAppointmentId()

  if (!appointmentId || !appointment.value) {
    return
  } //if zagrada

  // PROVJERA DATUMA
  const dateValidation = validateAppointmentDate(appointmentDate.value)

  if (dateValidation !== true) {
    Notify.create({
      type: 'warning',
      message: dateValidation,
      position: 'top'
    })
    return
  } //if zagrada

  // PROVJERA VREMENA
  if (!appointmentTime.value) {
    Notify.create({
      type: 'warning',
      message: 'Vrijeme početka termina je obavezno',
      position: 'top'
    })
    return
  } //if zagrada

  // PROVJERA POSTOJI LI BAREM JEDAN ODABRANI KLIJENT
  if (selectedClientIds.value.length === 0) {
    Notify.create({
      type: 'warning',
      message: 'Odaberite barem jednog klijenta',
      position: 'top'
    })
    return
  } //if zagrada

  saving.value = true

  try {
    // POZIV SERVISA ZA AŽURIRANJE TERMINA
    await appointmentService.updateAppointment({
      appointmentId,
      trainerId: trainerId.value,
      date: appointmentDate.value.trim(),
      time: appointmentTime.value,
      clientIds: selectedClientIds.value
    })

    Notify.create({
      type: 'positive',
      message: 'Termin je uspješno ažuriran',
      position: 'top'
    })

    // POVRATAK NA DETALJE ISTOG TERMINA
    await router.replace({
      path: `/dashboard/calendar/appointment/${appointmentId}`,
      query: {
        date: appointmentDate.value.trim(),
        view: 'day'
      }
    }) //router.replace zagrada
  } catch (error) {
    console.error('Greška pri ažuriranju termina:', error)

    Notify.create({
      type: 'negative',
      message: error.message || 'Greška pri ažuriranju termina',
      position: 'top',
      timeout: 5000
    })
  } finally {
    saving.value = false
  } //finally zagrada
} // saveAppointment zagrada

// POČETNO UČITAVANJE PODATAKA
onMounted(async () => {
  // PRVO SE DOHVATI POSTOJEĆI TERMIN
  await loadAppointment()

  // ZATIM SE DOHVATE SVI KLIJENTI TRENERA
  if (appointment.value) {
    await loadClients()
  } //if zagrada
}) //onMounted zagrada

</script>

<style scoped>

/* CIJELI EKRAN */
.edit-appointment-page {
  height: 100%;
  background: var(--q-dark-page);
  overflow-y: auto;
}

/* GLAVNI KONTEJNER */
.edit-appointment-content {
  width: 100%;
  box-sizing: border-box;
  padding: 0 16px 24px;
}

/* ZAGLAVLJE */
.page-header {
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  padding: 20px 0 26px;
}

/* NASLOV */
.page-title {
  color: #BDC4D4;
  font-size: 20px;
  font-weight: 600;
  text-align: center;
}

/* X GUMB */
.close-button {
  position: absolute;
  right: 0;
  color: #BDC4D4;
  width: 38px;
  height: 38px;
}

/* FORMA */
.edit-form {
  width: 100%;
}

/* OKVIR S PODACIMA TERMINA */
.appointment-details-box {
  width: 100%;
  box-sizing: border-box;
  padding: 12px 16px 18px;
  border: 1px solid rgba(189, 196, 212, 0.45);
  border-radius: 16px;
}

/* POLJE ZA UNOS DATUMA I VREMENA */
.appointment-input {
  margin-top: 6px;
  margin-bottom: 10px;
}

/* POPUP ZA ODABIR VREMENA */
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
/* NASLOV POPUPA */
.time-picker-title {
  color: #BDC4D4;
  font-size: 16px;
  font-weight: 700;
  margin-bottom: 12px;
}
/* GUMBI */
.time-picker-buttons {
  display: flex;
  flex-direction: column;
  width: 100%;
  gap: 8px;
  margin-top: 16px;
}
.time-picker-button {
  width: 100%;
  min-height: 42px;
}

/* POJEDINO POLJE */
.detail-field {
  display: flex;
  flex-direction: column;
  margin-top: 12px;
}

/* NAZIV POLJA */
.detail-label {
  color: #BDC4D4;
  font-size: 14px;
  font-weight: 800;
  margin-bottom: 8px;
}

/* PODRUČJE KLIJENATA */
.clients-section {
  margin-top: 28px;
}

/* NASLOV KLIJENATA */
.section-title {
  color: #BDC4D4;
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 12px;
}

/* OKVIR POPISA KLIJENATA */
.clients-list-box {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 14px;
  border: 1px solid rgba(189, 196, 212, 0.45);
  border-radius: 16px;
}

/* POJEDINAČNI KLIJENT */
.client-checkbox {
  display: flex;
  min-height: 48px;
  color: #FFFFFF;
  border-bottom: 1px solid rgba(189, 196, 212, 0.18);
}

/* UKLANJANJE OBRUBA POSLJEDNJEG KLIJENTA */
.client-checkbox:last-child {
  border-bottom: none;
}

/* PORUKE UČITAVANJA I PRAZNOG POPISA */
.loading-message,
.empty-clients-message {
  color: #A8B9CC;
  font-size: 14px;
  text-align: center;
  padding: 20px 8px;
}

/* DONJI DIO EKRANA */
.buttons-container {
  padding: 24px 0 12px;
}

/* GUMB SPREMI */
.save-button {
  width: 100%;
    min-height: 46px;
    background: #BDC4D4;
    font-weight: 700;
}

</style>
