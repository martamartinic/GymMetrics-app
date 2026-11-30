<!-- EKRAN ZA PREGLED DETALJA TERMINA -->

<template>
  <q-page class="appointment-details-page">
    <div class="details-content">

      <!-- Zaglavlje ekrana s naslovom i gumbom za zatvaranje -->
      <div class="page-header">
        <div class="page-title">DETALJI TERMINA</div>

        <q-btn
          flat
          round
          dense
          icon="close"
          class="close-button"
          @click="closePage"
        />
      </div>

      <!-- Gumbi za uređivanje i brisanje termina -->
        <div class="appointment-actions">
          <q-btn
            flat
            round
            dense
            icon="edit"
            class="action-button"
            @click="editAppointment"
          />

          <q-btn
            flat
            round
            dense
            icon="delete"
            class="delete-button"
            @click="showDeleteDialog = true"
          />
        </div>

      <!-- Okvir s podacima o terminu i akcijama -->
      <div v-if="appointment" class="appointment-details-box">

        <!-- Podatak o datumu termina -->
        <div class="detail-field">
          <div class="detail-label">Datum termina: </div>
          <div class="detail-value">{{ formattedAppointmentDate }}</div>
        </div>

        <!-- Podatak o vremenu početka termina -->
        <div class="detail-field">
          <div class="detail-label">Vrijeme početka termina:</div>
          <div class="detail-value">{{ appointment.time }}</div>
        </div>

      </div>

      <!-- Naslov popisa klijenata -->
      <div class="clients-section">
        <div class="section-title">KLIJENTI NA TERMINU:</div>

        <!-- Okvir s popisom klijenata -->
        <div v-if="appointment" class="clients-list-box">

          <div
            v-for="client in appointment.clients"
            :key="client.id"
            class="client-item"
          >
            <q-icon
              name="person"
              size="20px"
              class="client-icon"
            />

            <div class="client-name">
              {{ client.firstName }} {{ client.lastName }}
            </div>
          </div>

          <!-- Poruka ako termin nema povezanih klijenata -->
          <div
            v-if="appointment.clients.length === 0"
            class="empty-clients-message"
          >
            Termin nema dodanih klijenata
          </div>

        </div>
      </div>

      <!-- Poruka tijekom učitavanja ili ako termin nije pronađen -->
      <div v-if="loading" class="loading-message">
        Učitavanje podataka termina...
      </div>

      <div
        v-if="!loading && !appointment"
        class="loading-message"
      >
        Termin nije pronađen
      </div>

    </div>

    <!-- Dijalog za potvrdu brisanja termina -->
    <q-dialog v-model="showDeleteDialog">
      <q-card class="delete-dialog">

        <q-card-section class="dialog-message">
          Jeste li sigurni da želite obrisati termin?
        </q-card-section>

        <q-card-actions align="right" class="dialog-actions">
          <q-btn
            flat
            label="ODUSTANI"
            no-caps
            class="cancel-button"
            @click="showDeleteDialog = false"
          />

          <q-btn
            unelevated
            rounded
            label="OBRIŠI"
            no-caps
            class="confirm-delete-button"
            :loading="deleting"
            @click="confirmDelete"
          />
        </q-card-actions>

      </q-card>
    </q-dialog>

  </q-page>
</template>

<script setup>

// Uvoz Vue funkcija za upravljanje podacima
import { computed, onMounted, ref } from 'vue'
// Uvoz routera za navigaciju između ekrana
import { useRouter, useRoute } from 'vue-router'
const router = useRouter()
const route = useRoute()

// Uvoz Quasar Notify funkcije za prikaz poruka
import { Notify } from 'quasar'

// Uvoz Pinia storea za dohvat prijavljenog trenera
import { useAuthStore } from '@/stores/auth.store'
const authStore = useAuthStore()

// Uvoz servisa za rad s terminima
import appointmentService from '@/services/appointment.service.js'

// Spremanje ID-a prijavljenog trenera
const trainerId = computed(() => authStore.trainerId)
// Spremanje podataka o odabranom terminu
const appointment = ref(null)
// Praćenje učitavanja podataka
const loading = ref(false)
// Kontrola prikaza dijaloga za brisanje
const showDeleteDialog = ref(false)
// Praćenje postupka brisanja
const deleting = ref(false)

// Prikaz datuma u formatu DD.MM.GGGG.
const formattedAppointmentDate = computed(() => {
  if (!appointment.value) return ''

  const [year, month, day] = appointment.value.date.split('-')

  return `${day}.${month}.${year}.`
}) //const formattedAppointmentDate zagrada

// FUNKCIJA ZA DOHVAT PODATAKA ODABRANOG TERMINA
async function loadAppointment() {
  loading.value = true

  try {
    appointment.value = await appointmentService.getAppointmentById(
      Number(route.params.id),
      trainerId.value
    )

    // Provjera je li termin pronađen
    if (!appointment.value) {
      Notify.create({
        type: 'negative',
        message: 'Termin nije pronađen'
      })
    } //if zagrada

  } catch (error) {
    console.error('Greška kod dohvata termina:', error)

    Notify.create({
      type: 'negative',
      message: error.message || 'Greška kod dohvata termina'
    })

  } finally {
    loading.value = false
  } //finally zagrada
} // loadAppointment zagrada

// FUNKCIJA ZA POVRATAK NA PRETHODNI EKRAN
function closePage() {
  // Povratak u kalendar na datum obrisanog termina
  /*  router.push({
      path: '/dashboard/calendar',
      query: {
        date: appointment.value.date
      }
    }) */

    router.replace({
    path: '/dashboard/calendar',
    query: {
      date: appointment.value?.date || route.query.date,
      view: 'day'
    }
  })
} // cclosePage zagrada

// FUNKCIJA ZA OTVARANJE EKRANA UREĐIVANJA TERMINA
function editAppointment() {
 /* router.push({
    path: `/dashboard/calendar/appointment/${appointment.value.id}/edit`,
    query: {
      date: appointment.value.date
    }
  })*/

    router.push({
        path: `/dashboard/calendar/appointment/${appointment.value.id}/edit`,
        query: {
        date: appointment.value.date,
        view: 'day'
        }
    })

} // editAppointment zagrada

// FUNKCIJA ZA POTVRDU I BRISANJE TERMINA
async function confirmDelete() {
  if (!appointment.value || deleting.value) return

  deleting.value = true

  try {
    await appointmentService.deleteAppointment(
      appointment.value.id,
      trainerId.value
    )

    showDeleteDialog.value = false

    Notify.create({
      type: 'positive',
      message: 'Termin je uspješno obrisan',
      position: 'top'
    })

    // Povratak u kalendar na datum obrisanog termina
    await router.push({
      path: '/dashboard/calendar',
      query: {
        date: appointment.value.date,
        view: 'day'
      }
    })

  } catch (error) {
    console.error('Greška kod brisanja termina:', error)

    Notify.create({
      type: 'negative',
      message: error.message || 'Greška kod brisanja termina'
    })

  } finally {
    deleting.value = false
  } //finally zagrada
} // confirmDelete zagrada

// DOHVAT PODATAKA PRILIKOM OTVARANJA EKRANA
onMounted(() => {
  loadAppointment()
})

</script>

<style scoped>

/* Glavna pozadina ekrana */
.appointment-details-page {
  height: 100%;
  background: var(--q-dark-page);
  overflow-y: auto;
}

/* Glavni sadržaj ekrana */
.details-content {
  width: 100%;
  box-sizing: border-box;
  padding: 0 16px 24px;
}

/* Zaglavlje ekrana */
.page-header {
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  padding: 20px 0 26px;
}

/* Naslov ekrana */
.page-title {
  color: #BDC4D4;
  font-size: 20px;
  font-weight: 600;
  text-align: center;
}

/* Gumb za zatvaranje ekrana */
.close-button {
  position: absolute;
  right: 0;
  color: #BDC4D4;
  width: 38px;
  height: 38px;
}

/* Okvir s detaljima termina */
.appointment-details-box {
  width: 100%;
  box-sizing: border-box;
  padding: 12px 16px 18px;
  border: 1px solid rgba(189, 196, 212, 0.45);
  border-radius: 16px;
}

/* Područje akcijskih gumba */
.appointment-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-bottom: 14px;
}

/* Gumbi za uređivanje */
.action-button {
  color: #BDC4D4;
  width: 38px;
  height: 38px;
}
/* gumb za brisanje */
.delete-button{
  color: #52677D; 
  width: 38px;
  height: 38px;
}

/* Pojedino polje s podatkom o terminu */
.detail-field {
  display: flex;
  flex-direction: column;
  margin-top: 12px;
}
/* Naziv podatka */
.detail-label {
  color: #BDC4D4;
  font-size: 14px;
  font-weight: 800;
}

/* Vrijednost podatka */
.detail-value {
  color: #FFFFFF;
  font-size: 14px;
  font-weight: 500;
}

/* Područje popisa klijenata */
.clients-section {
  margin-top: 28px;
}
/* Naslov popisa klijenata */
.section-title {
  color: #BDC4D4;
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 12px;
}
/* Okvir popisa klijenata */
.clients-list-box {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 14px;
  border: 1px solid rgba(189, 196, 212, 0.45);
  border-radius: 16px;
}

/* Redak pojedinog klijenta */
.client-item {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  border-bottom: 1px solid rgba(189, 196, 212, 0.18);
}
/* Uklanjanje donjeg obruba posljednjeg klijenta */
.client-item:last-child {
  border-bottom: none;
}
/* Ikona klijenta */
.client-icon {
  color: #A8B9CC;
}
/* Ime i prezime klijenta */
.client-name {
  color: #FFFFFF;
  font-size: 15px;
  font-weight: 500;
}

/* Poruka ako nema klijenata */
.empty-clients-message, .loading-message {
  color: #A8B9CC;
  font-size: 14px;
  text-align: center;
  padding: 20px 8px;
}

/* Okvir dijaloga za potvrdu brisanja */
.delete-dialog {
  width: 100%;
  max-width: 360px;
  border: 1px solid rgba(189, 196, 212, 0.45);
  border-radius: 16px;
  background: #1C2E4A;
  color: #FFFFFF;
}
/* Tekst potvrde */
.dialog-message {
  color: #FFFFFF;
  font-size: 14px;
  line-height: 1.5;
}
/* Područje gumba dijaloga */
.dialog-actions {
  padding: 8px 16px 16px;
}
/* Gumb za odustajanje */
.cancel-button {
  color: #BDC4D4;
  font-weight: 600;
}
/* Gumb za potvrdu brisanja */
.confirm-delete-button {
  background: #BDC4D4;
  color: #0F1A2B;
  font-weight: 700;
  padding: 0 18px;
}

</style>
