<!-- EKRAN ZA IZMJENI LOZINKE TRENERA ZA PRIJAVU U APP -->

<template>
  <q-page class="edit-password-page">

    <!-- Naslov i gumb za povratak -->
      <div class="page-header">

        <div class="page-title">
          IZMJENA LOZINKE
        </div>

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

    <!-- Okvir za izmjenu lozinke -->
    <div class="password-card">

      <!-- Obrazac za promjenu lozinke -->
      <q-form
        @submit.prevent="savePassword"
        class="password-form"
      >

            <!-- Stara lozinka -->
            <q-input
            v-model="oldPassword"
            outlined
            rounded
            dark
            type="password"
            label="Stara lozinka"
            class="password-input"
            :rules="[val => !!val || 'Unesite staru lozinku']"
            />

            <!-- Nova lozinka -->
            <q-input
            v-model="newPassword"
            outlined
            rounded
            dark
            type="password"
            label="Nova lozinka"
            class="password-input"
            :rules="[val => !!val || 'Unesite novu lozinku']"
            />

            <!-- Potvrda nove lozinke -->
            <q-input
            v-model="confirmPassword"
            outlined
            rounded
            dark
            type="password"
            label="Potvrda nove lozinke"
            class="password-input"
            :rules="[
                val => !!val || 'Potvrdite novu lozinku',
                val => val === newPassword || 'Lozinke se ne podudaraju'
            ]"
            />
      </q-form>

    </div>
    
    <!-- Gumb za spremanje nove lozinke -->
     <div class="buttons-container">
        <q-btn
            unelevated
            rounded
            color="primary"
            class="save-button"
            label="SPREMI"
            :loading="saving"
            :disable="saving"
            @click="savePassword"
        />
    </div>

  </q-page>
</template>

<script setup>

// Uvoz potrebnih funkcija i servisa
import { ref } from 'vue'

import { useRouter } from 'vue-router'
const router = useRouter()

import { Notify } from 'quasar'

import { useAuthStore } from '@/stores/auth.store'
const authStore = useAuthStore() // Dohvaća router i podatke prijavljenog trenera
import authService from '@/services/auth.service'

//REAKTIVNE VARIJABLE ZA POHRANU UNESENIH PODATAKA
// Podaci uneseni u obrazac
const oldPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
// Stanje spremanja lozinke
const saving = ref(false)

// FUNKCIJA ZA POVRATAK NA EKRAN PROFILA
function closePage() {
  router.replace('/dashboard/profile')
}

// FUNKCIJA ZA SPREMANJE NOVE LOZINKE
async function savePassword() {
  // Dodatna provjera obaveznih polja
  if (
    !oldPassword.value ||
    !newPassword.value ||
    !confirmPassword.value
  ) {
    Notify.create({
      type: 'negative',
      message: 'Sva polja su obavezna',
      position: 'top'
    })
    return
  } //if zagrada

  // Provjera podudaraju li se nova lozinka i potvrda
  if (newPassword.value !== confirmPassword.value) {

    Notify.create({
      type: 'negative',
      message: 'Nova lozinka i potvrda lozinke se ne podudaraju',
      position: 'top'
    })
    return
  } //if zagrada

  // Nije dopušteno postaviti istu lozinku
  if (oldPassword.value === newPassword.value) {
    Notify.create({
      type: 'negative',
      message: 'Nova lozinka mora biti različita od stare',
      position: 'top'
    })
    return
  } //if zagrada

  saving.value = true

  try {
    // Poziva AuthService koji provjerava staru i sprema novu lozinku
    const rezultat = await authService.changePassword(
      authStore.trainerId,
      oldPassword.value,
      newPassword.value
    )

    // Ako promjena nije uspjela, prikazuje poruku o pogrešci
    if (!rezultat.success) {
      Notify.create({
        type: 'negative',
        message: rezultat.message,
        position: 'top'
      })
      return
    } //if zagrada

    // Prikazuje poruku o uspješnoj promjeni lozinke
    Notify.create({
      type: 'positive',
      message: 'Lozinka je uspješno promijenjena',
      position: 'top'
    })

    // Vraća korisnika na ekran profila
    router.replace('/dashboard/profile')
  } catch (error) {
    console.error('Greška kod spremanja nove lozinke:', error)

    Notify.create({
      type: 'negative',
      message: 'Greška kod promjene lozinke',
      position: 'top'
    })
  } finally {
    saving.value = false
  } //finally zagrada
} //savePassword zagrada

</script>

<style scoped>

/* Glavni kontejner ekrana */
.edit-password-page {
  background: var(--q-dark-page);
  padding: 24px 20px;
  color: #FFFFFF;
}

/* Zaglavlje ekrana */
.page-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  flex-shrink: 0;
  padding: 12px 0 0px;
}
/* Naslov ekrana */
.page-title {
  color: #BDC4D4;
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 20px;
  text-align: center;
}
/* Gumb za zatvaranje */
.close-button {
  position: absolute;
  right: 10px;
  color: #BDC4D4;
  padding-bottom: 20px;
}

/* Okvir za izmjenu lozinke */
.password-card {
  width: 100%;
  padding: 20px 16px;
  border: 1px solid rgba(189, 196, 212, 0.45);
  border-radius: 16px;
}

/* Obrazac za izmjenu lozinke */
.password-form {
  display: flex;
  flex-direction: column;
}

/* Input polja */
.password-input {
  width: 100%;
}

/*GUMB SPREMI KOMPLETAN TRENING */
.buttons-container{
  flex-shrink: 0;
  padding: 12px 16px 20px;
}
.save-button{
  width: 100%;
  min-height: 46px;
  background: #BDC4D4;
  font-weight: 700;
  margin-top: 24px;
}

</style>