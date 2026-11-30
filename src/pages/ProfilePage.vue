<!-- EKRAN KORISNIČKOG PROFILA TRENERA -->

<template>
  <q-page class="profile-page">

    <!-- Naslov ekrana -->
     <div class="page-header">
        <div class="page-title">
        KORISNIČKI PROFIL
        </div>
    </div>

    <!-- Okvir s podacima prijavljenog trenera -->
    <div class="profile-card">

      <!-- Ikona korisničkog profila -->
      <div class="profile-icon">
        <q-icon name="account_circle" size="76px" />
      </div>

      <!-- Podaci o prijavljenom treneru -->
      <div class="profile-information">

        <div class="profile-field">
          <div class="field-label">{{ authStore.trainerName }} {{ authStore.trainerSurname }} </div>
        </div>

        <div class="profile-field">
          <div class="field-label">Email</div>
          <div class="field-value">{{ authStore.trainerEmail }}</div>
        </div>

        <!-- Lozinka je skrivena, a olovka otvara ekran za promjenu -->
        <div class="password-field">

          <div class="profile-field">
            <div class="field-label">Lozinka</div>
            <div class="field-value password-value">••••••••</div>
          </div>

          <q-btn
            flat
            round
            icon="edit"
            class="edit-password-button"
            @click="openPasswordPage"
          />

        </div>

      </div>

    </div>

    <!-- Gumb za odjavu nalazi se izvan okvira profila -->
    <q-btn
      unelevated
      rounded
      color="primary"
      type="submit"
      label="ODJAVI SE"
      class="logout-button"
      @click="logout"
    />

  </q-page>
</template>

<script setup>

// Uvoz potrebnih funkcija i servisa
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

// Dohvaća router i podatke prijavljenog trenera
const router = useRouter()
const authStore = useAuthStore()


// FUNKCIJA ZA OTVARANJE EKRANA ZA PROMJENU LOZINKE
function openPasswordPage() {

  router.push('/dashboard/profile/change-password')

}


// FUNKCIJA ZA ODJAVU TRENERA
function logout() {

  // Briše podatke prijavljenog trenera iz Pinia Storea i LocalStoragea
  authStore.logout()

  // Vraća korisnika na početni ekran aplikacije
  router.replace('/')

}

</script>

<style scoped>

/* Glavni kontejner ekrana */
.profile-page {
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

/* Okvir s podacima profila */
.profile-card {
  display: flex;
  align-items: flex-start;
  gap: 18px;
  padding: 22px 16px;
  border: 1px solid rgba(189, 196, 212, 0.45);
  border-radius: 16px;
}

/* Ikona korisničkog profila */
.profile-icon {
  color: #BDC4D4;
  margin-top: 22px;
}

/* Podaci o treneru */
.profile-information {
  flex: 1;
  min-width: 0;
}
/* Pojedinačni podatak */
.profile-field {
  margin-bottom: 17px;
}
/* Naziv podatka */
.field-label {
  color: #BDC4D4;
  font-size: 14px;
  font-weight: 800;
}
/* Vrijednost podatka */
.field-value {
  color: #BDC4D4;
  font-size: 14px;
  line-height: 1.45;   /* Razmak između redova teksta.*/
  overflow-wrap: anywhere;  /* Dugi tekst može se prelomiti. */
}

/* Redak s lozinkom i olovkom */
.password-field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
/* Uklanja donji razmak kod lozinke */
.password-field .profile-field {
  margin-bottom: 0;
}
/* Prikaz skrivene lozinke */
.password-value {
  letter-spacing: 2px;
}
/* Gumb za uređivanje lozinke */
.edit-password-button {
  color: #BDC4D4;
  margin-top: 4px;
}

/* Gumb za odjavu */
.logout-button {
  width: 100%;
  min-height: 46px;
  margin-top: 30px;
  border-radius: 12px;
  font-weight: 700;
}

</style>
